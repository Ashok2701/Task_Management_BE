'use strict';

/**
 * Daily work logs. tema_nexus.task_updates is the ONLY place hours are stored; daily
 * submissions, dashboards and reports all read from it, so an hour is counted once.
 *
 *  - Any number of entries per employee, task and work_date.
 *  - work_date is the day the work was done; created_at is when it was typed in.
 *  - client_entry_id makes a create safe to retry.
 *  - Corrections change the entry and keep before/after in audit_logs; voided entries stay
 *    in the table with deleted_at and count for nothing.
 *  - An employee's entries for one day can never add up to more than 24 hours.
 */
const { Prisma } = require('@prisma/client');
const prisma = require('../../config/prisma');
const ApiError = require('../../utils/ApiError');
const audit = require('../../services/audit.service');
const settings = require('../../services/settings.service');
const notifications = require('../../services/notifications/notification.service');
const { withActor } = require('../../utils/db');
const { toPrisma, envelope } = require('../../utils/pagination');
const { employeeMini, teamMini, clientMini, projectMini } = require('../../utils/sanitize');
const { hasFullVisibility, employeeScopeWhere, managesEmployee, reportingEmployees } = require('../../utils/scope');
const { businessDate, asDate, ymd, daysBetween } = require('../../utils/dates');
const tasks = require('../tasks/tasks.service');
const f = require('../reports/reports.filters');

const { EVENTS } = notifications;
const LIVE = { entry_type: 'WorkLog', deleted_at: null };
const include = {
  employee: { select: employeeMini },
  corrector: { select: employeeMini },
  task: { select: { task_id: true, task_number: true, task_title: true, status: true, client: { select: clientMini }, project: { select: projectMini }, team: { select: teamMini } } },
};
const ENTRY_FIELDS = ['update_text', 'hours_spent', 'progress_percentage', 'blockers', 'next_action'];

const plain = (v) => (v == null ? null : Prisma.Decimal.isDecimal(v) ? Number(v) : v instanceof Date ? ymd(v) : v);
const same = (a, b) => plain(a) === plain(b);

/** One writer at a time per employee and day, so totals and retries are checked against settled data. */
async function lockDays(tx, employeeId, ...dates) {
  for (const d of [...new Set(dates)].sort()) {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${`worklog:${employeeId}:${d}`}, 0))`;
  }
}

async function assertDate(user, employee, date) {
  const today = businessDate();
  if (date > today) throw ApiError.badRequest('Work cannot be logged for a future date');
  if (managesEmployee(user, employee)) return;
  const window = await settings.get('worklog.correctionWindowDays');
  if (daysBetween(date, today) > window) {
    throw ApiError.badRequest(`Work older than ${window} days can only be added or corrected by a Team Lead or Management`);
  }
}

async function assertDayTotal(tx, employeeId, date) {
  const { _sum } = await tx.task_updates.aggregate({ where: { ...LIVE, employee_id: employeeId, work_date: asDate(date) }, _sum: { hours_spent: true } });
  const total = Number(_sum.hours_spent || 0);
  if (total > 24) {
    throw ApiError.conflict(`This would make ${total} hours on ${date}. A day cannot exceed 24 hours.`, { work_date: date, total_hours: total }, 'DAILY_HOURS_EXCEEDED');
  }
}

/** Is this the task's most recent progress report? A late entry for an older day must not turn progress back. */
async function isLatestProgress(tx, entry) {
  const newer = await tx.task_updates.count({
    where: { ...LIVE, task_id: entry.task_id, task_update_id: { not: entry.task_update_id }, progress_percentage: { not: null }, work_date: { gt: entry.work_date } },
  });
  return newer === 0;
}

/** After a correction, the task shows the progress of its latest remaining entry. */
async function recalcProgress(tx, taskId) {
  const task = await tx.tasks.findUnique({ where: { task_id: taskId }, select: { status: true, percentage_completed: true } });
  if (tasks.CLOSED.includes(task.status)) return;
  const latest = await tx.task_updates.findFirst({
    where: { ...LIVE, task_id: taskId, progress_percentage: { not: null } },
    orderBy: [{ work_date: 'desc' }, { created_at: 'desc' }],
    select: { progress_percentage: true },
  });
  if (latest && !same(latest.progress_percentage, task.percentage_completed)) {
    await tx.tasks.update({ where: { task_id: taskId }, data: { percentage_completed: latest.progress_percentage } });
  }
}

// ───────────────────────── create ─────────────────────────

/** Writes one entry inside tx. The caller holds the day lock and checks the day total. */
async function insert(tx, user, taskId, body, ctx, { date, source = 'Manual', entryType = 'WorkLog', submissionId = null, notify = true }) {
  const task = await tasks.getVisibleTask(user, taskId, tx);
  const progress = body.progress_percentage ?? undefined;
  if (tasks.CLOSED.includes(task.status) && progress !== undefined) throw ApiError.conflict('Task is closed');
  const u = await tx.task_updates.create({
    data: {
      task_id: taskId,
      employee_id: user.id,
      update_text: body.update_text,
      progress_percentage: progress,
      hours_spent: body.hours_spent ?? undefined,
      blockers: body.blockers ?? undefined,
      next_action: body.next_action ?? undefined,
      client_entry_id: body.client_entry_id ?? undefined,
      work_date: asDate(date),
      entry_type: entryType,
      submission_id: submissionId,
      update_source: source,
    },
    include,
  });
  const planning = await tasks.savePlanning(tx, user, taskId, body);
  if (planning) u.planning = planning;
  if (progress !== undefined && (await isLatestProgress(tx, u))) {
    const patch = { percentage_completed: progress };
    if (['New', 'Assigned', 'Reopened'].includes(task.status) && progress > 0) patch.status = 'In_Progress';
    await tx.tasks.update({ where: { task_id: taskId }, data: patch });
    if (patch.status) await tasks.annotateLatestHistory(tx, taskId, 'Progress update');
  }
  if (notify) {
    await notifications.notify(
      {
        userIds: [task.created_by, task.assigned_to, ...task.task_assignments.map((a) => a.employee_id)],
        event: EVENTS.TASK_UPDATED,
        title: `New update on ${task.task_number}`,
        message: `${user.name}: ${body.update_text.slice(0, 300)}`,
        entityType: 'task',
        entityId: taskId,
        exclude: [user.id],
      },
      tx
    );
  }
  await audit.record(ctx, { action: 'TASK_UPDATE_ADD', entityType: 'task', entityId: taskId, after: { task_update_id: u.task_update_id, source, work_date: date } }, tx);
  return u;
}

/** An entry already saved under this idempotency key, if any. */
async function findByClientId(tx, user, clientEntryId) {
  if (!clientEntryId) return null;
  const u = await tx.task_updates.findUnique({ where: { employee_id_client_entry_id: { employee_id: user.id, client_entry_id: clientEntryId } }, include });
  if (u?.deleted_at) throw ApiError.conflict('This entry was already saved and later voided. Use a new client_entry_id.', { task_update_id: u.task_update_id }, 'ENTRY_VOIDED');
  return u;
}

/** POST /tasks/:id/updates */
async function add(user, taskId, body, ctx, { source = 'Manual', entryType = 'WorkLog', tx: outerTx } = {}) {
  const date = body.work_date || businessDate();
  await assertDate(user, { employee_id: user.id, team_id: user.teamId }, date);
  const run = async (tx) => {
    await lockDays(tx, user.id, date);
    const existing = await findByClientId(tx, user, body.client_entry_id);
    if (existing) {
      if (existing.task_id !== taskId) throw ApiError.conflict('This client_entry_id was used for another task', undefined, 'IDEMPOTENCY_KEY_REUSED');
      return existing;
    }
    const u = await insert(tx, user, taskId, body, ctx, { date, source, entryType });
    if (body.hours_spent) await assertDayTotal(tx, user.id, date);
    return u;
  };
  return outerTx ? run(outerTx) : withActor(user, run);
}

// ───────────────────────── correct / void ─────────────────────────

async function loadEntry(user, taskId, updateId, tx = prisma) {
  await tasks.getVisibleTask(user, taskId, tx);
  const u = await tx.task_updates.findFirst({
    where: { task_update_id: updateId, task_id: taskId, entry_type: 'WorkLog' },
    include: { ...include, employee: { select: employeeMini } },
  });
  if (!u) throw ApiError.notFound('Work entry');
  return u;
}

async function assertCanCorrect(user, entry) {
  if (entry.employee_id !== user.id && !managesEmployee(user, entry.employee)) {
    throw ApiError.forbidden('Only the author, their Team Lead or Management can correct a work entry');
  }
  await assertDate(user, entry.employee, ymd(entry.work_date));
}

/** Applies changed fields to an entry inside tx; returns it unchanged when nothing differs (safe to retry). */
async function applyCorrection(tx, user, entry, patch, reason, ctx) {
  const changes = Object.keys(patch).filter((f) => patch[f] !== undefined && !same(patch[f], entry[f]));
  if (!changes.length) return entry;
  const data = Object.fromEntries(changes.map((f) => [f, patch[f]]));
  const u = await tx.task_updates.update({
    where: { task_update_id: entry.task_update_id },
    data: { ...data, updated_at: new Date(), updated_by: user.id },
    include,
  });
  if (changes.includes('progress_percentage') || changes.includes('work_date')) await recalcProgress(tx, entry.task_id);
  await audit.record(
    ctx,
    {
      action: 'WORK_LOG_CORRECT',
      entityType: 'task_update',
      entityId: entry.task_update_id,
      before: { task_id: entry.task_id, ...Object.fromEntries(changes.map((f) => [f, plain(entry[f])])) },
      after: { task_id: entry.task_id, ...Object.fromEntries(changes.map((f) => [f, plain(data[f])])), ...(reason ? { reason } : {}) },
    },
    tx
  );
  return u;
}

async function applyVoid(tx, user, entry, reason, ctx) {
  await tx.task_updates.update({ where: { task_update_id: entry.task_update_id }, data: { deleted_at: new Date(), deleted_by: user.id } });
  if (entry.progress_percentage != null) await recalcProgress(tx, entry.task_id);
  await audit.record(
    ctx,
    {
      action: 'WORK_LOG_VOID',
      entityType: 'task_update',
      entityId: entry.task_update_id,
      before: { task_id: entry.task_id, work_date: plain(entry.work_date), ...Object.fromEntries(ENTRY_FIELDS.map((f) => [f, plain(entry[f])])) },
      after: { task_id: entry.task_id, voided: true, ...(reason ? { reason } : {}) },
    },
    tx
  );
}

async function tellAuthor(tx, user, entry, what) {
  await notifications.notify(
    {
      userIds: [entry.employee_id],
      event: EVENTS.TASK_UPDATED,
      title: `Your work entry on ${entry.task.task_number} was ${what}`,
      message: `${user.name} ${what} your entry of ${ymd(entry.work_date)}`,
      entityType: 'task',
      entityId: entry.task_id,
      exclude: [user.id],
    },
    tx
  );
}

/** PATCH /tasks/:id/updates/:updateId */
async function correct(user, taskId, updateId, { correction_reason: reason, work_date: workDate, ...body }, ctx) {
  const first = await loadEntry(user, taskId, updateId);
  await assertCanCorrect(user, first);
  if (workDate) await assertDate(user, first.employee, workDate);
  return withActor(user, async (tx) => {
    await lockDays(tx, first.employee_id, ymd(first.work_date), workDate || ymd(first.work_date));
    const entry = await loadEntry(user, taskId, updateId, tx);
    if (entry.deleted_at) throw ApiError.conflict('This entry was voided and cannot be changed', undefined, 'ENTRY_VOIDED');
    const u = await applyCorrection(tx, user, entry, { ...body, ...(workDate ? { work_date: asDate(workDate) } : {}) }, reason, ctx);
    if (body.hours_spent || workDate) await assertDayTotal(tx, entry.employee_id, ymd(u.work_date));
    if (u !== entry) await tellAuthor(tx, user, entry, 'corrected');
    return u;
  });
}

/** DELETE /tasks/:id/updates/:updateId – the row is kept, marked void. */
async function voidEntry(user, taskId, updateId, reason, ctx) {
  const first = await loadEntry(user, taskId, updateId);
  await assertCanCorrect(user, first);
  return withActor(user, async (tx) => {
    await lockDays(tx, first.employee_id, ymd(first.work_date));
    const entry = await loadEntry(user, taskId, updateId, tx);
    if (entry.deleted_at) return;
    await applyVoid(tx, user, entry, reason, ctx);
    await tellAuthor(tx, user, entry, 'voided');
  });
}

/** GET /tasks/:id/updates/:updateId/history */
async function corrections(user, taskId, updateId) {
  const entry = await loadEntry(user, taskId, updateId);
  const rows = await prisma.audit_logs.findMany({
    where: { entity_type: 'task_update', entity_id: updateId },
    select: { audit_log_id: true, action: true, old_values: true, new_values: true, occurred_at: true, actor: { select: employeeMini } },
    orderBy: { occurred_at: 'asc' },
  });
  return { entry, corrections: rows };
}

// ───────────────────────── read ─────────────────────────

async function listForTask(user, id, q) {
  await tasks.getVisibleTask(user, id);
  const where = { task_id: id, deleted_at: null, ...(q.work_logs_only ? { entry_type: 'WorkLog' } : {}) };
  const [items, total] = await prisma.$transaction([
    prisma.task_updates.findMany({ where, include: { employee: { select: employeeMini }, corrector: { select: employeeMini } }, orderBy: { created_at: 'desc' }, ...toPrisma(q) }),
    prisma.task_updates.count({ where }),
  ]);
  return envelope(items, total, q);
}

/** GET /work-logs?sort= */
const LIST_SORTS = {
  work_date: (order) => ({ work_date: order }),
  hours_spent: (order) => ({ hours_spent: { sort: order, nulls: 'last' } }),
  created_at: (order) => ({ created_at: order }),
  employee: (order) => ({ employee: { employee_name: order } }),
  task_number: (order) => ({ task: { task_number: order } }),
  client: (order) => ({ task: { client: { client_name: order } } }),
  project: (order) => ({ task: { project: { project_name: order } } }),
};
/** Ids of the daily submissions of days with work on the client, project or priority. */
async function daysWithWork(q) {
  const range = [...(q.from ? [Prisma.sql`s.submission_date >= ${q.from}::date`] : []), ...(q.to ? [Prisma.sql`s.submission_date <= ${q.to}::date`] : [])];
  const rows = await prisma.$queryRaw`
    SELECT DISTINCT s.submission_id FROM tema_nexus.daily_submissions s
      JOIN tema_nexus.task_updates u ON u.employee_id = s.employee_id AND u.work_date = s.submission_date AND u.entry_type = 'WorkLog' AND u.deleted_at IS NULL
      JOIN tema_nexus.tasks t ON t.task_id = u.task_id AND t.deleted_at IS NULL
     WHERE ${f.and([...range, ...f.taskAttributes({ client_id: q.client_id, project_id: q.project_id, priority: q.priority })])}`;
  return rows.map((r) => r.submission_id);
}

/** Work entries across tasks: own, plus the teams the user manages or is Scrum Master of. */
async function list(user, q) {
  if (q.format === 'csv') return { data: await entriesForCsv(user, q) };
  const and = [LIVE, { employee: employeeScopeWhere(user) }, { task: { deleted_at: null } }];
  if (q.view === 'reporting') and.push({ employee: reportingEmployees(user) });
  and.push(...f.employeeFilters({ team_id: q.team_id, department_id: q.department_id, employee_id: q.employee_id }).map((employee) => ({ employee })));
  if (q.status) and.push({ task: { status: { in: q.status } } });
  if (q.priority) and.push({ task: { priority: { in: q.priority } } });
  if (q.no_client) and.push({ task: { client_id: null } });
  if (q.no_project) and.push({ task: { project_id: null } });
  if (q.no_team) and.push({ employee: { team_id: null } });
  if (q.task_id) and.push({ task_id: q.task_id });
  if (q.client_id) and.push({ task: { client_id: q.client_id } });
  if (q.project_id) and.push({ task: { project_id: q.project_id } });
  if (q.from || q.to) and.push({ work_date: { ...(q.from && { gte: asDate(q.from) }), ...(q.to && { lte: asDate(q.to) }) } });
  if (q.has_blockers) and.push({ blockers: { not: null } });
  const where = { AND: and };
  const orderBy = [LIST_SORTS[q.sort](q.order), { created_at: 'desc' }, { task_update_id: 'asc' }];
  const [items, total, sum] = await prisma.$transaction([
    prisma.task_updates.findMany({ where, include, orderBy, ...toPrisma(q) }),
    prisma.task_updates.count({ where }),
    prisma.task_updates.aggregate({ where, _sum: { hours_spent: true } }),
  ]);
  const res = envelope(items, total, q);
  res.meta.total_hours = Number(sum._sum.hours_spent || 0);
  return res;
}

const GROUPS = {
  employee: { key: Prisma.sql`u.employee_id::text`, label: Prisma.sql`e.employee_name` },
  team: { key: Prisma.sql`e.team_id::text`, label: Prisma.sql`COALESCE(tm.team_name, 'No team')` },
  task: { key: Prisma.sql`u.task_id::text`, label: Prisma.sql`t.task_number || ' ' || t.task_title` },
  client: { key: Prisma.sql`t.client_id::text`, label: Prisma.sql`COALESCE(c.client_name, 'No client')` },
  project: { key: Prisma.sql`t.project_id::text`, label: Prisma.sql`COALESCE(p.project_name, 'No project')` },
  date: { key: Prisma.sql`to_char(u.work_date, 'YYYY-MM-DD')`, label: Prisma.sql`to_char(u.work_date, 'YYYY-MM-DD')` },
};

const ENTRY_FROM = Prisma.sql`
    FROM tema_nexus.task_updates u
    JOIN tema_nexus.tasks t ON t.task_id = u.task_id
    JOIN tema_nexus.employees e ON e.employee_id = u.employee_id
    LEFT JOIN tema_nexus.teams tm ON tm.team_id = e.team_id
    LEFT JOIN tema_nexus.clients c ON c.client_id = t.client_id
    LEFT JOIN tema_nexus.projects p ON p.project_id = t.project_id`;

/** The filters of GET /work-logs and /work-logs/summary in SQL, with the same scope as list(). */
function entryConds(user, q) {
  const conds = [Prisma.sql`u.entry_type = 'WorkLog' AND u.deleted_at IS NULL AND t.deleted_at IS NULL`];
  if (q.from) conds.push(Prisma.sql`u.work_date >= ${q.from}::date`);
  if (q.to) conds.push(Prisma.sql`u.work_date <= ${q.to}::date`);
  if (!hasFullVisibility(user)) {
    const teams = user.viewTeamIds || [];
    if (q.view === 'reporting') conds.push(teams.length ? Prisma.sql`e.team_id IN (${Prisma.join(teams.map((id) => Prisma.sql`${id}::uuid`))})` : Prisma.sql`FALSE`);
    else conds.push(
      teams.length
        ? Prisma.sql`(u.employee_id = ${user.id}::uuid OR e.team_id IN (${Prisma.join(teams.map((id) => Prisma.sql`${id}::uuid`))}))`
        : Prisma.sql`u.employee_id = ${user.id}::uuid`
    );
  }
  for (const [f, col] of [['employee_id', Prisma.sql`u.employee_id`], ['team_id', Prisma.sql`e.team_id`], ['task_id', Prisma.sql`u.task_id`]]) {
    if (q[f]) conds.push(Prisma.sql`${col} = ${q[f]}::uuid`);
  }
  if (q.department_id) conds.push(Prisma.sql`(tm.department_id = ${q.department_id}::uuid OR (e.team_id IS NULL AND e.department_id = ${q.department_id}::uuid))`);
  conds.push(...f.taskAttributes(q));
  if (q.no_client) conds.push(Prisma.sql`t.client_id IS NULL`);
  if (q.no_project) conds.push(Prisma.sql`t.project_id IS NULL`);
  if (q.no_team) conds.push(Prisma.sql`e.team_id IS NULL`);
  if (q.has_blockers) conds.push(Prisma.sql`u.blockers IS NOT NULL`);
  return conds;
}

const CSV_SORTS = {
  work_date: Prisma.sql`u.work_date`, hours_spent: Prisma.sql`u.hours_spent`, created_at: Prisma.sql`u.created_at`, employee: Prisma.sql`e.employee_name`,
  task_number: Prisma.sql`t.task_number`, client: Prisma.sql`c.client_name`, project: Prisma.sql`p.project_name`,
};
/** Every entry of the filtered list as flat rows; a year can hold hundreds of thousands. */
const entriesForCsv = (user, q) => prisma.$queryRaw`
    SELECT to_char(u.work_date, 'YYYY-MM-DD') AS work_date, e.employee_name, t.task_number, t.task_title, c.client_name, p.project_name, tt.team_name,
           u.hours_spent::float AS hours_spent, u.progress_percentage::float AS progress_percentage, u.update_text, u.blockers, u.next_action
      ${ENTRY_FROM} LEFT JOIN tema_nexus.teams tt ON tt.team_id = t.team_id
     WHERE ${f.and(entryConds(user, q))}
     ORDER BY ${CSV_SORTS[q.sort]} ${q.order === 'desc' ? Prisma.sql`DESC` : Prisma.sql`ASC`} NULLS LAST, u.created_at DESC, u.task_update_id`;

/** Hours per employee, team, task, client, project or day. */
async function summary(user, q) {
  const g = GROUPS[q.group_by];
  const conds = entryConds(user, q);
  const found = await prisma.$queryRaw`
    SELECT ${g.key} AS key, ${g.label} AS label,
           COALESCE(SUM(u.hours_spent), 0)::float AS hours, COUNT(*)::int AS entries,
           COUNT(*) FILTER (WHERE u.hours_spent IS NULL)::int AS entries_without_hours,
           COUNT(DISTINCT u.task_id)::int AS tasks, COUNT(DISTINCT u.employee_id)::int AS employees,
           COUNT(DISTINCT u.work_date)::int AS days
      ${ENTRY_FROM}
     WHERE ${Prisma.join(conds, ' AND ')}
     GROUP BY 1, 2 ORDER BY ${q.group_by === 'date' ? Prisma.sql`1` : Prisma.sql`hours DESC, 2, 1`}`;
  const total = Math.round(found.reduce((s, r) => s + r.hours, 0) * 100) / 100;
  const params = {
    view: q.view, employee_id: q.employee_id, team_id: q.team_id, department_id: q.department_id, task_id: q.task_id, client_id: q.client_id, project_id: q.project_id,
    status: q.status, priority: q.priority, from: q.from, to: q.to,
  };
  const groupOf = (key) => {
    if (q.group_by === 'date') return { from: key, to: key };
    return key ? { [`${q.group_by}_id`]: key } : { [`no_${q.group_by}`]: true };
  };
  const rows = f.sortRows(found, q).map((r) => ({ ...r, drilldown: { entries: f.link('/work-logs', { ...params, ...groupOf(r.key) }) } }));
  if (q.format === 'csv') return { data: rows };
  const start = (q.page - 1) * q.pageSize;
  return {
    data: { from: q.from, to: q.to, group_by: q.group_by, total_hours: total, rows: rows.slice(start, start + q.pageSize) },
    meta: { page: q.page, pageSize: q.pageSize, total: rows.length, totalPages: Math.max(1, Math.ceil(rows.length / q.pageSize)) },
  };
}

/** All live entries of one employee and day, oldest first. */
const entriesFor = (tx, employeeId, date) =>
  tx.task_updates.findMany({ where: { ...LIVE, employee_id: employeeId, work_date: asDate(date) }, include, orderBy: { created_at: 'asc' } });

module.exports = {
  LIVE, ENTRY_FIELDS, plain, same, lockDays, assertDate, assertDayTotal, insert, findByClientId, applyCorrection, applyVoid,
  add, daysWithWork, correct, voidEntry, corrections, listForTask, list, summary, entriesFor,
};
