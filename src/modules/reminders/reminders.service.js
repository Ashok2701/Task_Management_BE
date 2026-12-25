'use strict';

/**
 * Reminders sent by Team Leads, Scrum Masters, Department Heads, Management and Admin, and the
 * scheduled ones (src/jobs/reminder.job.js). Both go through deliver(), where a unique key per
 * type, recipient, subject and day in tema_nexus.reminder_log guarantees that nobody gets the
 * same reminder twice on a day – not from two people, two servers or a double click.
 * The message itself is a normal notification.
 */
const crypto = require('crypto');
const prisma = require('../../config/prisma');
const ApiError = require('../../utils/ApiError');
const audit = require('../../services/audit.service');
const notifications = require('../../services/notifications/notification.service');
const { withActor } = require('../../utils/db');
const { toPrisma, envelope } = require('../../utils/pagination');
const { employeeMini } = require('../../utils/sanitize');
const { effectiveRole } = require('../../config/roles');
const { hasFullVisibility, employeeScopeWhere, taskVisibilityWhere } = require('../../utils/scope');
const { businessDate, asDate, ymd } = require('../../utils/dates');
const calendar = require('../calendar/calendar.service');
const compliance = require('../submissions/compliance.service');
const tasks = require('../tasks/tasks.service');
const lifecycle = require('../tasks/lifecycle');

const { EVENTS } = notifications;
const { CLOSED, OPEN_DEP, startOfToday } = tasks;

// ───────────────────────── delivery ─────────────────────────

const keyOf = (type, r, date) => [type, r.recipient_id, r.subject || r.entity_id || '-', date].join(':');

/**
 * Sends each reminder unless the same one already went out today.
 * @param rows [{ recipient_id, event, title, message, entity_type?, entity_id?, subject? }]
 */
async function deliver(tx, type, rows, senderId) {
  if (!rows.length) return { sent: [], repeated: [] };
  const date = businessDate();
  const logged = await tx.reminder_log.createManyAndReturn({
    data: rows.map((r) => ({
      dedupe_key: keyOf(type, r, date),
      reminder_type: type,
      recipient_id: r.recipient_id,
      entity_type: r.entity_type || null,
      entity_id: r.entity_id || null,
      reminder_date: asDate(date),
      message: r.message,
      sent_by: senderId || null,
    })),
    skipDuplicates: true,
    select: { dedupe_key: true },
  });
  const fresh = new Set(logged.map((x) => x.dedupe_key));
  const sent = [];
  const repeated = [];
  for (const r of rows) {
    if (!fresh.delete(keyOf(type, r, date))) {
      repeated.push(r);
      continue;
    }
    await notifications.notify({ userIds: [r.recipient_id], event: r.event, title: r.title, message: r.message, entityType: r.entity_type, entityId: r.entity_id }, tx);
    sent.push(r);
  }
  return { sent, repeated };
}

/** deliver() for any number of people, in short transactions. */
async function deliverAll(user, type, rows) {
  const out = { sent: [], repeated: [] };
  for (let i = 0; i < rows.length; i += 25) {
    const part = await withActor(user, (tx) => deliver(tx, type, rows.slice(i, i + 25), user?.id));
    out.sent.push(...part.sent);
    out.repeated.push(...part.repeated);
  }
  return out;
}

// ───────────────────────── who gets what ─────────────────────────

const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const listing = (items, max = 10) => items.slice(0, max).join('\n') + (items.length > max ? `\n… and ${items.length - max} more` : '');
const taskLine = (t) => `${t.task_number} ${t.task_title}${t.due_date ? ` (due ${ymd(t.due_date)})` : ''}`;
const group = (rows, keysOf) => {
  const m = new Map();
  for (const r of rows) for (const k of new Set(keysOf(r).filter(Boolean))) m.set(k, [...(m.get(k) || []), r]);
  return m;
};

/** One digest per person instead of one message per task. */
const digests = (grouped, ids, { event, title, line, entity }) =>
  ids.filter((id) => grouped.has(id)).map((id) => {
    const items = grouped.get(id);
    return {
      recipient_id: id, event, title: title(items.length), message: listing(items.map(line)), subject: 'digest', items: items.length,
      ...(items.length === 1 ? { entity_type: entity, entity_id: items[0][entity === 'task' ? 'task_id' : 'dependency_id'] } : {}),
    };
  });

const taskSelect = { task_id: true, task_number: true, task_title: true, due_date: true, assigned_to: true, created_by: true, reviewer_id: true, blocker_reason: true };

/** Builders for the bulk types: (ids of employees in scope, where limiting tasks to what the sender sees) → rows */
const BULK = {
  async overdue_tasks(ids, visible) {
    const rows = await prisma.tasks.findMany({
      where: { AND: [visible, { assigned_to: { in: ids }, status: { notIn: CLOSED }, due_date: { lt: startOfToday() } }] }, select: taskSelect, orderBy: { due_date: 'asc' },
    });
    return digests(group(rows, (t) => [t.assigned_to]), ids, { event: EVENTS.TASK_OVERDUE, entity: 'task', title: (n) => `Reminder: ${plural(n, 'overdue task')}`, line: taskLine });
  },
  async blocked_tasks(ids, visible) {
    const rows = await prisma.tasks.findMany({
      where: { AND: [visible, { assigned_to: { in: ids }, status: { notIn: CLOSED }, OR: [{ is_blocked: true }, { status: 'Blocked' }] }] }, select: taskSelect, orderBy: { created_at: 'asc' },
    });
    return digests(group(rows, (t) => [t.assigned_to]), ids, {
      event: EVENTS.TASK_BLOCKED, entity: 'task', title: (n) => `Reminder: update ${plural(n, 'blocked task')}`, line: (t) => `${taskLine(t)}${t.blocker_reason ? `: ${t.blocker_reason}` : ''}`,
    });
  },
  async pending_verification(ids, visible) {
    const rows = await prisma.tasks.findMany({
      where: { AND: [visible, { status: { in: ['Ready_for_Testing', 'Testing'] }, OR: [{ created_by: { in: ids } }, { reviewer_id: { in: ids } }] }] }, select: taskSelect, orderBy: { created_at: 'asc' },
    });
    return digests(group(rows, (t) => [t.created_by, t.reviewer_id]), ids, {
      event: EVENTS.TASK_VERIFICATION, entity: 'task', title: (n) => `Reminder: ${plural(n, 'task')} waiting for your verification`, line: taskLine,
    });
  },
  async open_dependencies(ids, visible) {
    const rows = await prisma.task_dependencies.findMany({
      where: {
        status: { in: OPEN_DEP },
        main_task: visible,
        OR: [{ allocated_employee_id: { in: ids } }, { allocated_employee_id: null, dependency_team: { team_lead_employee_id: { in: ids } } }],
      },
      select: { ...depSelect, due_date: true },
      orderBy: { created_at: 'asc' },
    });
    return digests(group(rows, (d) => [d.allocated_employee_id || d.dependency_team.team_lead_employee_id]), ids, {
      event: EVENTS.DEPENDENCY_ASSIGNED, entity: 'task_dependency', title: (n) => `Reminder: ${plural(n, 'open dependency', 'open dependencies')}`,
      line: (d) => `${d.main_task.task_number} ${d.dependency_description.slice(0, 120)}${d.due_date ? ` (due ${ymd(d.due_date)})` : ''}`,
    });
  },
};
const depSelect = {
  dependency_id: true, dependency_description: true, allocated_employee_id: true, dependency_team_id: true, status: true,
  dependency_team: { select: { team_lead_employee_id: true } },
  main_task: { select: { task_id: true, task_number: true, task_title: true, team_id: true } },
};

const SKIP_BY_STATUS = { Submitted: 'ALREADY_SUBMITTED', Late: 'ALREADY_SUBMITTED', OnLeave: 'ON_LEAVE', Holiday: 'NON_WORKING_DAY', NonWorkingDay: 'NON_WORKING_DAY', Exempt: 'EXEMPT', NotRequired: 'NOT_REQUIRED' };

/** Rows and skipped people for "you have not submitted your daily update". */
async function dailyUpdateRows(ids, date) {
  const status = new Map((await compliance.dailyStatus({ from: date, to: date, employeeIds: ids })).map((r) => [r.employee_id, r]));
  const rows = [];
  const skipped = [];
  for (const id of ids) {
    const s = status.get(id);
    const reason = s ? SKIP_BY_STATUS[s.status] : 'NOT_EXPECTED'; // no row: before the person started, or a day to come
    if (reason) skipped.push({ employee_id: id, reason });
    else {
      rows.push({
        recipient_id: id, event: EVENTS.SUBMISSION_MISSING, subject: date, entity_type: 'daily_submission',
        title: `Reminder: daily update for ${date}`, message: s.entry_count ? 'You have logged work but not submitted your day yet.' : 'Your daily update has not been submitted yet.',
      });
    }
  }
  return { rows, skipped };
}

/** Everyone who should act next on one task: verifiers, else assignee and contributors, else the Team Lead. */
async function taskRecipients(task) {
  if (['Ready_for_Testing', 'Testing'].includes(task.status)) return [task.created_by, task.reviewer_id];
  const people = [task.assigned_to, ...task.task_assignments.map((a) => a.employee_id)];
  return people.some(Boolean) ? people : [await notifications.teamLeadId(task.team_id)];
}

const inViewTeams = (user, teamId) => hasFullVisibility(user) || (!!teamId && !!user.viewTeamIds?.includes(teamId));

/** Resolves the people a bulk reminder is for. Requested employees outside the sender's scope are reported, not silently dropped. */
async function resolveTargets(user, { team_id: teamId, employee_ids: wanted }) {
  if (!hasFullVisibility(user) && !user.viewTeamIds?.length) throw ApiError.forbidden('You have no team to send reminders to');
  if (teamId && !inViewTeams(user, teamId)) throw ApiError.forbidden('This is not one of your teams');
  const people = await prisma.employees.findMany({
    where: {
      AND: [
        { deleted_at: null, employee_id: { not: user.id } },
        employeeScopeWhere(user),
        teamId ? { team_id: teamId } : {},
        wanted ? { employee_id: { in: wanted } } : {},
      ],
    },
    select: { employee_id: true, account_status: true },
  });
  const found = new Set(people.map((p) => p.employee_id));
  const skipped = (wanted || []).filter((id) => !found.has(id)).map((employee_id) => ({ employee_id, reason: 'OUT_OF_SCOPE' }));
  if (wanted) skipped.push(...people.filter((p) => p.account_status !== 'Active').map((p) => ({ employee_id: p.employee_id, reason: 'INACTIVE' })));
  return { ids: people.filter((p) => p.account_status === 'Active').map((p) => p.employee_id), skipped };
}

async function build(user, body) {
  const { type, message } = body;
  if (type === 'task') {
    const task = await tasks.getVisibleTask(user, body.task_id);
    if (!inViewTeams(user, task.team_id)) throw ApiError.forbidden('You can only send reminders about tasks of your teams');
    if (CLOSED.includes(task.status)) throw ApiError.conflict('Task is closed');
    const to = [...new Set((await taskRecipients(task)).filter((id) => id && id !== user.id))];
    return {
      skipped: [],
      rows: to.map((id) => ({
        recipient_id: id, event: EVENTS.REMINDER, title: `Reminder: ${task.task_number}`, message: message || `${user.name} asks for an update on "${task.task_title}"`, entity_type: 'task', entity_id: task.task_id,
      })),
    };
  }
  if (type === 'dependency') {
    const d = await prisma.task_dependencies.findFirst({ where: { dependency_id: body.dependency_id, main_task: { deleted_at: null } }, select: depSelect });
    if (!d || !(inViewTeams(user, d.dependency_team_id) || inViewTeams(user, d.main_task.team_id))) throw ApiError.notFound('Dependency');
    if (!OPEN_DEP.includes(d.status)) throw ApiError.conflict('Dependency is closed');
    const to = [d.allocated_employee_id || d.dependency_team.team_lead_employee_id].filter((id) => id && id !== user.id);
    return {
      skipped: [],
      rows: to.map((id) => ({
        recipient_id: id, event: EVENTS.REMINDER, title: `Reminder: dependency for ${d.main_task.task_number}`, message: message || `${user.name} asks for an update: ${d.dependency_description.slice(0, 500)}`,
        entity_type: 'task_dependency', entity_id: d.dependency_id,
      })),
    };
  }
  const { ids, skipped } = await resolveTargets(user, body);
  if (type === 'custom') {
    const subject = crypto.createHash('sha256').update(message).digest('hex').slice(0, 16);
    return { skipped, rows: ids.map((id) => ({ recipient_id: id, event: EVENTS.REMINDER, title: `Reminder from ${user.name}`, message, subject })) };
  }
  const built = type === 'daily_update'
    ? await dailyUpdateRows(ids, body.date || businessDate())
    : { rows: await BULK[type](ids, taskVisibilityWhere(user)), skipped: [] };
  const rows = message ? built.rows.map((r) => ({ ...r, message: `${message}\n\n${r.message}` })) : built.rows;
  return { rows, skipped: [...skipped, ...built.skipped] };
}

/** POST /reminders */
async function send(user, body, ctx) {
  if (body.date && body.date > businessDate()) throw ApiError.badRequest('A reminder cannot be sent for a future date');
  const built = await build(user, body);
  const away = await calendar.notReminded(businessDate());
  const skipped = [...built.skipped, ...built.rows.filter((r) => away.has(r.recipient_id)).map((r) => ({ employee_id: r.recipient_id, reason: away.get(r.recipient_id) }))];
  const rows = built.rows.filter((r) => !away.has(r.recipient_id));

  let sent;
  if (body.dry_run) {
    const date = businessDate();
    const done = new Set(
      (await prisma.reminder_log.findMany({ where: { dedupe_key: { in: rows.map((r) => keyOf(body.type, r, date)) } }, select: { dedupe_key: true } })).map((x) => x.dedupe_key)
    );
    sent = rows.filter((r) => !done.has(keyOf(body.type, r, date)));
    skipped.push(...rows.filter((r) => done.has(keyOf(body.type, r, date))).map((r) => ({ employee_id: r.recipient_id, reason: 'ALREADY_REMINDED' })));
  } else {
    const res = await deliverAll(user, body.type, rows);
    await audit.record(ctx, { action: 'REMINDER_SEND', entityType: 'reminder', entityId: null, after: { ...body, sent: res.sent.length } });
    sent = res.sent;
    skipped.push(...res.repeated.map((r) => ({ employee_id: r.recipient_id, reason: 'ALREADY_REMINDED' })));
  }
  const visible = skipped.filter((s) => s.reason !== 'OUT_OF_SCOPE').map((s) => s.employee_id);
  const people = await prisma.employees.findMany({ where: { employee_id: { in: [...sent.map((r) => r.recipient_id), ...visible] } }, select: employeeMini });
  const byId = new Map(people.map((p) => [p.employee_id, p]));
  return {
    type: body.type,
    dry_run: !!body.dry_run,
    sent_count: sent.length,
    skipped_count: skipped.length,
    sent: sent.map((r) => ({ employee: byId.get(r.recipient_id), title: r.title, message: r.message, ...(r.items ? { items: r.items } : {}) })),
    skipped: skipped.map((s) => ({ employee_id: s.employee_id, employee: byId.get(s.employee_id) || null, reason: s.reason })),
  };
}

/** GET /reminders – what the user sent, and what people in their scope received. */
async function list(user, q) {
  const where = {
    AND: [
      hasFullVisibility(user) ? {} : { OR: [{ sent_by: user.id }, { recipient: employeeScopeWhere(user) }] },
      q.type ? { reminder_type: q.type } : {},
      q.employee_id ? { recipient_id: q.employee_id } : {},
      q.from || q.to ? { reminder_date: { ...(q.from && { gte: asDate(q.from) }), ...(q.to && { lte: asDate(q.to) }) } } : {},
    ],
  };
  const [rows, total] = await prisma.$transaction([
    prisma.reminder_log.findMany({
      where, omit: { dedupe_key: true }, include: { recipient: { select: employeeMini }, sender: { select: employeeMini } }, orderBy: { sent_at: 'desc' }, ...toPrisma(q),
    }),
    prisma.reminder_log.count({ where }),
  ]);
  return envelope(rows, total, q);
}

// ───────────────────────── escalation ─────────────────────────

async function managementIds() {
  const rows = await prisma.employees.findMany({
    where: { account_status: 'Active', deleted_at: null, employee_roles: { some: {} } },
    select: { employee_id: true, employee_roles: { select: { role: { select: { role_name: true } } } } },
  });
  return rows.filter((e) => effectiveRole(e.employee_roles.map((r) => r.role.role_name)) === 'MANAGEMENT').map((e) => e.employee_id);
}

/** POST /tasks/:id/escalate – tells the Team Lead, the assignee's manager and the project manager. */
async function escalate(user, id, { reason }, ctx) {
  const task = await tasks.getVisibleTask(user, id);
  if (!lifecycle.permissionsFor(user, task).can_escalate) throw ApiError.forbidden('You cannot escalate this task');
  const info = await prisma.tasks.findUnique({
    where: { task_id: id },
    select: {
      team: { select: { team_lead_employee_id: true, team_lead: { select: { reporting_manager_id: true } } } },
      assignee: { select: { reporting_manager_id: true } },
      project: { select: { project_manager_id: true } },
    },
  });
  const leadId = info.team?.team_lead_employee_id;
  let to = [leadId, info.assignee?.reporting_manager_id, info.project?.project_manager_id, leadId === user.id ? info.team.team_lead?.reporting_manager_id : null];
  to = [...new Set(to.filter((x) => x && x !== user.id))];
  if (!to.length) to = (await managementIds()).filter((x) => x !== user.id);
  if (!to.length) throw ApiError.conflict('Nobody to escalate to: the task has no Team Lead, manager or project manager');
  const names = await prisma.employees.findMany({ where: { employee_id: { in: to } }, select: employeeMini });

  return withActor(user, async (tx) => {
    const { sent } = await deliver(
      tx,
      'escalation',
      to.map((recipient_id) => ({
        recipient_id, event: EVENTS.TASK_ESCALATED, title: `${task.task_number} escalated by ${user.name}`, message: `"${task.task_title}": ${reason}`,
        entity_type: 'task', entity_id: id, subject: `${id}:${user.id}`,
      })),
      user.id
    );
    if (!sent.length) throw ApiError.conflict('You already escalated this task today', undefined, 'ALREADY_ESCALATED');
    const notified = names.filter((n) => sent.some((s) => s.recipient_id === n.employee_id));
    await audit.record(ctx, { action: 'TASK_ESCALATE', entityType: 'task', entityId: id, after: { reason, notified: notified.map((n) => n.employee_name) } }, tx);
    return { task_id: id, task_number: task.task_number, notified };
  });
}

module.exports = { deliverAll, dailyUpdateRows, digests, group, taskLine, send, list, escalate };
