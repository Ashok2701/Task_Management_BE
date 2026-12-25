'use strict';

/**
 * Daily work submissions on tema_nexus.daily_submissions – one row per employee per day.
 *
 * The submission holds the written summary of the day. Hours live only in task_updates
 * (see worklogs.service). POST /submissions can save both in one call, and sending it again –
 * an edit or a network retry – updates the same work entries instead of adding them twice.
 */
const prisma = require('../../config/prisma');
const ApiError = require('../../utils/ApiError');
const audit = require('../../services/audit.service');
const { withActor } = require('../../utils/db');
const { toPrisma, envelope } = require('../../utils/pagination');
const { employeeMini } = require('../../utils/sanitize');
const { hasFullVisibility, employeeScopeWhere, reportingEmployees } = require('../../utils/scope');
const { businessDate, asDate, ymd } = require('../../utils/dates');
const calendar = require('../calendar/calendar.service');
const compliance = require('./compliance.service');
const tasks = require('../tasks/tasks.service');
const worklogs = require('../worklogs/worklogs.service');
const { employeeFilters, sortRows } = require('../reports/reports.filters');

const SECTIONS = ['completed_work', 'work_in_progress', 'new_tasks', 'blockers', 'dependencies', 'plan_for_tomorrow'];
const include = { employee: { select: { ...employeeMini, team: { select: { team_id: true, team_name: true } } } } };
const hoursOf = (entries) => Math.round(entries.reduce((s, e) => s + Number(e.hours_spent || 0), 0) * 100) / 100;

/**
 * Finds the saved entry each item of task_updates refers to:
 *  1. by task_update_id or client_entry_id
 *  2. an entry of that day with the same task, text and hours (a plain retry, or work already
 *     logged from the task page)
 *  3. in replace mode, the next entry this submission created for the same task (an edit)
 * Items left without a match are new.
 */
function matchEntries(items, live, submissionId, replace) {
  const free = new Set(live);
  const matched = new Array(items.length).fill(null);
  const take = (i, find) => {
    const hit = [...free].find(find);
    if (hit) {
      matched[i] = hit;
      free.delete(hit);
    }
  };
  items.forEach((it, i) => {
    if (it.task_update_id) {
      take(i, (e) => e.task_update_id === it.task_update_id);
      if (!matched[i]) throw ApiError.badRequest('task_update_id is not one of your entries for this day', { task_update_id: it.task_update_id });
    } else if (it.client_entry_id) take(i, (e) => e.client_entry_id === it.client_entry_id);
  });
  items.forEach((it, i) => {
    if (matched[i] || it.task_update_id) return;
    take(i, (e) => e.task_id === it.task_id && e.update_text === it.update_text && worklogs.same(e.hours_spent, it.hours_spent ?? null)
      && (!it.client_entry_id || !e.client_entry_id));
  });
  if (replace) {
    items.forEach((it, i) => {
      if (matched[i] || it.task_update_id || it.client_entry_id) return;
      take(i, (e) => e.task_id === it.task_id && e.submission_id === submissionId && !e.client_entry_id);
    });
  }
  return { matched, leftover: [...free].filter((e) => e.submission_id === submissionId) };
}

async function saveEntries(tx, user, submission, date, items, replace, ctx) {
  const live = await worklogs.entriesFor(tx, user.id, date);
  const { matched, leftover } = matchEntries(items, live, submission.submission_id, replace);
  const written = [];
  // Entries the edited submission no longer lists are voided first, so they don't count towards the day
  if (replace) for (const e of leftover) await worklogs.applyVoid(tx, user, e, 'Removed from the daily submission', ctx);
  for (const [i, item] of items.entries()) {
    const { task_id: taskId, task_update_id: _id, client_entry_id: clientId, remaining_hours: r, expected_completion_date: x, ...fields } = item;
    const entry = matched[i];
    if (!entry) {
      if (clientId && (await worklogs.findByClientId(tx, user, clientId))) {
        throw ApiError.conflict('This client_entry_id was already used for another day', undefined, 'IDEMPOTENCY_KEY_REUSED');
      }
      written.push(await worklogs.insert(tx, user, taskId, item, ctx, { date, submissionId: submission.submission_id }));
      continue;
    }
    if (entry.task_id !== taskId) throw ApiError.badRequest('An entry cannot be moved to another task. Remove it and add a new one.', { task_update_id: entry.task_update_id });
    // The submission describes its own entries completely, so a field left out is cleared.
    // An entry logged elsewhere only takes the fields that were sent.
    const full = entry.submission_id === submission.submission_id || item.task_update_id;
    const patch = full ? Object.fromEntries(worklogs.ENTRY_FIELDS.map((f) => [f, fields[f] ?? null])) : fields;
    const saved = await worklogs.applyCorrection(tx, user, entry, patch, 'Daily submission edited', ctx);
    const planning = await tasks.savePlanning(tx, user, taskId, { remaining_hours: r, expected_completion_date: x, next_action: fields.next_action });
    written.push(planning ? { ...saved, planning } : saved);
  }
  await worklogs.assertDayTotal(tx, user.id, date);
  return written;
}

async function upsert(user, body, ctx) {
  const date = body.submission_date || businessDate();
  if (date > businessDate()) throw ApiError.badRequest('Cannot submit for a future date');
  const data = Object.fromEntries(SECTIONS.map((k) => [k, body[k] ?? null]));
  const mode = body.task_updates_mode;
  const items = body.task_updates?.length || mode === 'replace' ? body.task_updates : undefined;
  if (items?.length) await worklogs.assertDate(user, { employee_id: user.id, team_id: user.teamId }, date);
  // validate task access up-front so one bad task doesn't half-write the submission
  for (const u of items || []) await tasks.getVisibleTask(user, u.task_id);

  return withActor(user, async (tx) => {
    await worklogs.lockDays(tx, user.id, date);
    const key = { employee_id_submission_date: { employee_id: user.id, submission_date: asDate(date) } };
    const before = await tx.daily_submissions.findUnique({ where: key });
    const now = new Date();
    const s = await tx.daily_submissions.upsert({
      where: key,
      update: { ...data, submitted_at: now, first_submitted_at: before?.first_submitted_at || before?.submitted_at },
      create: { ...data, employee_id: user.id, submission_date: asDate(date), submitted_at: now, first_submitted_at: now },
      include,
    });
    // no task_updates = summary only, entries untouched
    const written = items ? await saveEntries(tx, user, s, date, items, mode !== 'append', ctx) : [];
    const entries = await worklogs.entriesFor(tx, user.id, date);
    const pick = (row) => Object.fromEntries(SECTIONS.map((k) => [k, row[k]]));
    await audit.record(
      ctx,
      {
        action: before ? 'DAILY_SUBMISSION_EDIT' : 'DAILY_SUBMISSION',
        entityType: 'daily_submission',
        entityId: s.submission_id,
        before: before ? pick(before) : undefined,
        after: { submission_date: date, ...pick(s), task_updates: written.length },
      },
      tx
    );
    return { ...s, task_updates: written, day_entries: entries, total_hours: hoursOf(entries) };
  });
}

const scopeWhere = (user) => (hasFullVisibility(user) ? {} : { employee: employeeScopeWhere(user) });

async function list(user, q) {
  const and = [scopeWhere(user)];
  if (q.view === 'reporting') and.push({ employee: reportingEmployees(user) });
  and.push(...employeeFilters({ team_id: q.team_id, department_id: q.department_id, employee_id: q.employee_id }).map((employee) => ({ employee })));
  if (q.client_id || q.project_id || q.priority) {
    const days = await worklogs.daysWithWork(q);
    and.push({ submission_id: { in: days } });
  }
  if (q.from || q.to) and.push({ submission_date: { ...(q.from && { gte: asDate(q.from) }), ...(q.to && { lte: asDate(q.to) }) } });
  const where = { AND: and };
  const [items, total] = await prisma.$transaction([
    prisma.daily_submissions.findMany({ where, include, orderBy: [{ submission_date: 'desc' }, { submitted_at: 'desc' }, { submission_id: 'asc' }], ...toPrisma(q) }),
    prisma.daily_submissions.count({ where }),
  ]);
  const sums = items.length
    ? await prisma.task_updates.groupBy({
        by: ['employee_id', 'work_date'],
        where: { ...worklogs.LIVE, OR: items.map((s) => ({ employee_id: s.employee_id, work_date: s.submission_date })) },
        _sum: { hours_spent: true },
        _count: { _all: true },
      })
    : [];
  const byDay = new Map(sums.map((x) => [`${x.employee_id}:${ymd(x.work_date)}`, x]));
  const rows = items.map((s) => {
    const x = byDay.get(`${s.employee_id}:${ymd(s.submission_date)}`);
    return { ...s, total_hours: Number(x?._sum.hours_spent || 0), entry_count: x?._count._all || 0 };
  });
  return envelope(rows, total, q);
}

async function get(user, id) {
  const s = await prisma.daily_submissions.findFirst({ where: { AND: [{ submission_id: id }, scopeWhere(user)] }, include });
  if (!s) throw ApiError.notFound('Submission');
  const entries = await worklogs.entriesFor(prisma, s.employee_id, ymd(s.submission_date));
  return { ...s, day_entries: entries, total_hours: hoursOf(entries) };
}

/** Everything the "my day" form needs: the submission if there is one, the day's entries and its status. */
async function day(user, q) {
  const employeeId = q.employee_id || user.id;
  const date = q.date || businessDate();
  const employee = await prisma.employees.findFirst({ where: { AND: [{ employee_id: employeeId, deleted_at: null }, employeeScopeWhere(user)] }, select: employeeMini });
  if (!employee) throw ApiError.notFound('Employee');
  const [submission, entries, status] = await Promise.all([
    prisma.daily_submissions.findUnique({ where: { employee_id_submission_date: { employee_id: employeeId, submission_date: asDate(date) } } }),
    worklogs.entriesFor(prisma, employeeId, date),
    compliance.dailyStatus({ from: date, to: date, employeeIds: [employeeId] }),
  ]);
  return { date, employee, status: status[0]?.status || null, submission, entries, total_hours: hoursOf(entries) };
}

/** Employees the user may review: null = everyone. Throws when there are none. */
function reviewTeams(user, teamId) {
  if (hasFullVisibility(user)) return teamId ? [teamId] : null;
  const teams = user.viewTeamIds || [];
  if (!teams.length) throw ApiError.forbidden(user.role === 'SCRUM_MASTER' ? 'No teams have been given to you yet' : 'You do not manage a team');
  if (teamId && !teams.includes(teamId)) throw ApiError.forbidden('You do not manage this team');
  return teamId ? [teamId] : teams;
}

/**
 * Active employees whose submission for the date is expected and not there: Missing on a past day,
 * Pending or InProgress today. Nobody is expected on
 * weekly days off and holidays; people on leave, exempt, or who do not report daily are listed separately.
 */
async function missing(user, q) {
  const date = q.date || businessDate();
  const teams = reviewTeams(user, q.team_id);
  const people = await prisma.employees.findMany({
    where: { AND: [{ account_status: 'Active', deleted_at: null }, ...(teams ? [{ team_id: { in: teams } }] : []), ...employeeFilters(q)] },
    select: { ...employeeMini, email: true, team: { select: { team_id: true, team_name: true } } },
    orderBy: { employee_name: 'asc' },
  });
  const [rows, dayInfo] = await Promise.all([
    compliance.dailyStatus({ from: date, to: date, employeeIds: people.map((e) => e.employee_id) }),
    calendar.dayInfo(date),
  ]);
  const status = new Map(rows.map((r) => [r.employee_id, r.status]));
  const having = (...s) => people.filter((e) => s.includes(status.get(e.employee_id)));
  const employees = having(...compliance.NOT_SUBMITTED).map((e) => ({ ...e, status: status.get(e.employee_id) }));
  const missingCount = employees.filter((e) => e.status === 'Missing').length;
  return { date, ...dayInfo, count: employees.length, missing_count: missingCount, pending_count: employees.length - missingCount, employees, on_leave: having('OnLeave'), exempt: having('Exempt'), not_required: having('NotRequired') };
}

/**
 * One row per employee and day with its status. Employees see their own; reviewers their teams.
 * People who do not have to report daily are included as NotRequired, whatever filter is used.
 */
async function status(user, q) {
  const from = q.from || q.to || businessDate();
  const to = q.to || businessDate();
  if (to < from) throw ApiError.badRequest('"to" must be on or after "from"');
  const people = await prisma.employees.findMany({
    where: {
      AND: [
        { account_status: 'Active', deleted_at: null },
        employeeScopeWhere(user),
        ...(q.view === 'reporting' ? [reportingEmployees(user)] : []),
        ...employeeFilters(q, { gte: asDate(from), lte: asDate(to) }),
      ],
    },
    select: { employee_id: true },
  });
  let rows = await compliance.dailyStatus({ from, to, employeeIds: people.map((p) => p.employee_id) });
  const counts = {};
  for (const r of rows) counts[r.status] = (counts[r.status] || 0) + 1;
  if (q.status) rows = rows.filter((r) => q.status.includes(r.status));
  rows = sortRows(rows, q);
  if (q.format === 'csv') return { data: rows };
  const start = (q.page - 1) * q.pageSize;
  const res = envelope(rows.slice(start, start + q.pageSize), rows.length, q);
  return { ...res, meta: { ...res.meta, from, to, counts } };
}

module.exports = { upsert, list, get, day, missing, status, reviewTeams };
