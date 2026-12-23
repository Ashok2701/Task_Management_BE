'use strict';

/**
 * Dashboards and reports on tema_nexus. Org-wide numbers come from the existing
 * reporting views (vw_*); team-scoped and date-ranged numbers use parameterised SQL
 * (Prisma.sql) – user input is always bound, never concatenated.
 */
const { Prisma } = require('@prisma/client');
const prisma = require('../../config/prisma');
const ApiError = require('../../utils/ApiError');
const { hasPermission, PERMISSIONS: P } = require('../../config/permissions');
const { employeeMini } = require('../../utils/sanitize');
const tasks = require('../tasks/tasks.service');
const { businessDate, asDate } = require('../../utils/dates');
const compliance = require('../submissions/compliance.service');
const { VERIFYING } = require('../tasks/lifecycle');
const { reportableTeams, uuidList } = require('./reports.scope');

const { CLOSED, OPEN_DEP, OPEN_ISSUE, startOfToday } = tasks;
const toMap = (rows, key) => Object.fromEntries(rows.map((r) => [r[key], r._count._all]));
const dateOnly = (s) => new Date(`${s}T00:00:00.000Z`);

const ymd = (d) => (d instanceof Date ? d.toISOString().slice(0, 10) : String(d).slice(0, 10));
const todayYmd = () => businessDate();
// Hours and entries count on the day the work was done; voided and system entries never count
const LOGGED = Prisma.sql`u.entry_type = 'WorkLog' AND u.deleted_at IS NULL`;
const limit = (q) => (q.page ? Prisma.sql`LIMIT ${q.pageSize} OFFSET ${(q.page - 1) * q.pageSize}` : Prisma.empty);
const num = (v) => (v == null ? null : Number(v));

// A task counts as finished on the day it was closed. Older imports only filled
// actual_completion_date, so that is the fallback (db/006_fix_dashboard_data.sql backfills closed_at).
const DONE_AT = Prisma.sql`COALESCE(t.closed_at, t.actual_completion_date)`;

/**
 * Query string for GET /tasks that lists exactly the tasks behind a dashboard count.
 * The frontend appends `bucket=<count name>` (all, open, completed, in_progress, new, on_hold,
 * blocked, overdue) to make each number clickable.
 */
const drill = (filters) =>
  new URLSearchParams(Object.entries(filters).filter(([, v]) => v != null && v !== '')).toString();
const BUCKET_OF = {
  total_tasks: 'all',
  open_tasks: 'open',
  completed_tasks: 'completed',
  in_progress_tasks: 'in_progress',
  blocked_tasks: 'blocked',
  overdue_tasks: 'overdue',
  new_tasks: 'new',
  on_hold_tasks: 'on_hold',
  pending_verification_tasks: 'pending_verification',
};
/** { total_tasks: '/tasks?team_id=…&bucket=all', … } for each count present in the row. */
function drilldown(row, filters) {
  const out = {};
  for (const [field, bucket] of Object.entries(BUCKET_OF)) {
    if (row[field] !== undefined) {
      const qs = drill({ ...filters, bucket });
      out[field] = `/tasks?${qs}`;
    }
  }
  return out;
}
const withDrill = (rows, filtersOf) =>
  rows.map((r) => {
    const filters = filtersOf(r);
    return { ...r, task_filter: filters, drilldown: drilldown(r, filters) };
  });

/** Adds the open and pending-verification counts to rows of vw_team_task_summary. */
async function withOpenCounts(teams) {
  if (!teams.length) return teams;
  const counts = await prisma.tasks.groupBy({
    by: ['team_id', 'status'],
    where: { deleted_at: null, status: { notIn: CLOSED }, team_id: { in: teams.map((t) => t.team_id) } },
    _count: { _all: true },
  });
  const sum = (id, only) => counts.filter((c) => c.team_id === id && (!only || only.includes(c.status))).reduce((n, c) => n + c._count._all, 0);
  return teams.map((t) => ({ ...t, open_tasks: sum(t.team_id), pending_verification_tasks: sum(t.team_id, VERIFYING) }));
}
const TEAM_COUNTS = ['total_tasks', 'open_tasks', 'completed_tasks', 'in_progress_tasks', 'pending_verification_tasks', 'blocked_tasks', 'overdue_tasks'];
const sumCounts = (rows) => Object.fromEntries(TEAM_COUNTS.map((k) => [k, rows.reduce((n, r) => n + Number(r[k] || 0), 0)]));

// ───────────────────────── dashboards ─────────────────────────

async function myDashboard(user) {
  const today = startOfToday();
  const weekEnd = new Date(today.getTime() + 7 * 86400000);
  const mine = {
    deleted_at: null,
    OR: [{ assigned_to: user.id }, { task_assignments: { some: { employee_id: user.id, unassigned_at: null } } }],
  };
  const open = { status: { notIn: CLOSED } };
  const [byStatus, overdue, dueThisWeek, blocked, depsAssigned, depsRequested, awaitingVerification, issues, unread, submittedToday, actionItems] =
    await prisma.$transaction([
      prisma.tasks.groupBy({ by: ['status'], where: mine, _count: { _all: true }, orderBy: { status: 'asc' } }),
      prisma.tasks.count({ where: { ...mine, ...open, due_date: { lt: today } } }),
      prisma.tasks.count({ where: { ...mine, ...open, due_date: { gte: today, lte: weekEnd } } }),
      prisma.tasks.count({ where: { ...mine, ...open, OR: undefined, AND: [{ OR: mine.OR }, { OR: [{ is_blocked: true }, { status: 'Blocked' }] }] } }),
      prisma.task_dependencies.count({ where: { allocated_employee_id: user.id, status: { in: OPEN_DEP }, main_task: { deleted_at: null } } }),
      prisma.task_dependencies.count({ where: { assigned_by: user.id, status: { in: OPEN_DEP }, main_task: { deleted_at: null } } }),
      prisma.tasks.count({ where: { deleted_at: null, OR: [{ created_by: user.id }, { reviewer_id: user.id }], status: { in: ['Ready_for_Testing', 'Testing'] } } }),
      prisma.issues.count({ where: { assigned_to: user.id, status: { in: OPEN_ISSUE } } }),
      prisma.notifications.count({ where: { employee_id: user.id, status: 'Unread' } }),
      prisma.daily_submissions.count({ where: { employee_id: user.id, submission_date: asDate(businessDate()) } }),
      prisma.meeting_action_items.count({ where: { assigned_to: user.id, completed_at: null } }),
    ]);
  const [statusToday] = await compliance.dailyStatus({ from: businessDate(), to: businessDate(), employeeIds: [user.id] });
  return {
    tasks: {
      by_status: toMap(byStatus, 'status'),
      open: byStatus.filter((r) => !CLOSED.includes(r.status)).reduce((s, r) => s + r._count._all, 0),
      overdue,
      due_this_week: dueThisWeek,
      blocked,
      awaiting_my_verification: awaitingVerification,
    },
    dependencies: { assigned_to_me_open: depsAssigned, requested_by_me_open: depsRequested },
    open_issues_assigned: issues,
    open_action_items: actionItems,
    unread_notifications: unread,
    daily_submission_done_today: submittedToday > 0,
    daily_submission_status_today: statusToday?.status || null,
  };
}

async function teamDashboard(user, { team_id: teamId }) {
  const teams = reportableTeams(user, teamId);
  const teamWhere = teams ? Prisma.sql`WHERE team_id IN (${uuidList(teams)})` : Prisma.empty;
  const summary = await withOpenCounts(await prisma.$queryRaw`SELECT * FROM tema_nexus.vw_team_task_summary ${teamWhere} ORDER BY team_name`);

  const memberWhere = { deleted_at: null, account_status: 'Active', ...(teams ? { team_id: { in: teams } } : {}) };
  const members = await prisma.employees.findMany({ where: memberWhere, select: { employee_id: true } });
  const memberIds = members.map((m) => m.employee_id);
  const employees = memberIds.length
    ? await prisma.$queryRaw`SELECT * FROM tema_nexus.vw_employee_task_summary WHERE employee_id IN (${uuidList(memberIds)}) ORDER BY team_name, employee_name`
    : [];

  const depTeam = teams ? { dependency_team_id: { in: teams } } : {};
  const [depsReceived, depsAwaitingAllocation, depsOverdue] = await prisma.$transaction([
    prisma.task_dependencies.groupBy({
      by: ['status'],
      where: { ...depTeam, status: { in: OPEN_DEP }, main_task: { deleted_at: null } },
      _count: { _all: true },
      orderBy: { status: 'asc' },
    }),
    prisma.task_dependencies.count({ where: { ...depTeam, allocated_employee_id: null, status: { in: OPEN_DEP } } }),
    prisma.task_dependencies.count({ where: { ...depTeam, status: { in: OPEN_DEP }, due_date: { lt: startOfToday() } } }),
  ]);
  const { missing_ids: missingIds, ...submissionsToday } = await compliance.dayCounts(businessDate(), memberIds);
  const missingToday = await prisma.employees.findMany({ where: { employee_id: { in: missingIds } }, select: employeeMini, orderBy: { employee_name: 'asc' } });
  const effort = await workloadRows(memberIds);
  const effortBy = new Map(effort.map((w) => [w.employee_id, w]));
  return {
    summary: sumCounts(summary),
    teams: withDrill(summary, (r) => ({ team_id: r.team_id })),
    employees: withDrill(
      employees.map((e) => {
        const w = effortBy.get(e.employee_id) || {};
        return { ...e, ...WORKLOAD_FIELDS(w) };
      }),
      (r) => ({ assigned_to: r.employee_id })
    ),
    dependencies_received: {
      by_status: toMap(depsReceived, 'status'),
      awaiting_allocation: depsAwaitingAllocation,
      overdue: depsOverdue,
    },
    missing_daily_submission_today: missingToday,
    daily_submissions_today: submissionsToday,
  };
}

async function managementDashboard() {
  const [[summary], teams, clients, projects] = await Promise.all([
    prisma.$queryRaw`SELECT * FROM tema_nexus.vw_management_dashboard_summary`,
    prisma.$queryRaw`SELECT * FROM tema_nexus.vw_team_task_summary ORDER BY team_name`,
    prisma.$queryRaw`SELECT * FROM tema_nexus.vw_client_task_summary WHERE open_tasks > 0 ORDER BY open_tasks DESC LIMIT 20`,
    prisma.$queryRaw`SELECT * FROM tema_nexus.vw_project_progress WHERE project_status = 'Active' ORDER BY average_completion_percent ASC LIMIT 20`,
  ]);
  const crossTeam = await prisma.$queryRaw`
    SELECT dependency_team, COUNT(*)::int AS open,
           COUNT(*) FILTER (WHERE status = 'Blocked')::int AS blocked,
           COUNT(*) FILTER (WHERE due_date < CURRENT_DATE)::int AS overdue
      FROM tema_nexus.vw_cross_team_dependencies
     WHERE status NOT IN ('Completed', 'Cancelled')
     GROUP BY dependency_team ORDER BY open DESC`;
  const [verifying, open, people] = await Promise.all([
    prisma.tasks.count({ where: { deleted_at: null, status: { in: VERIFYING } } }),
    prisma.tasks.count({ where: { deleted_at: null, status: { notIn: CLOSED } } }),
    prisma.employees.findMany({ where: { deleted_at: null, account_status: 'Active' }, select: { employee_id: true } }),
  ]);
  const { missing_ids: _ids, ...submissionsToday } = await compliance.dayCounts(businessDate(), people.map((e) => e.employee_id));
  const totals = { ...summary, open_tasks: open, pending_verification_tasks: verifying };
  return {
    summary: { ...totals, task_filter: {}, drilldown: drilldown(totals, {}) },
    daily_submissions_today: submissionsToday,
    teams: withDrill(await withOpenCounts(teams), (r) => ({ team_id: r.team_id })),
    clients_with_open_work: withDrill(clients, (r) => ({ client_id: r.client_id })),
    active_projects: withDrill(projects, (r) => ({ project_id: r.project_id })),
    open_dependencies_by_team: crossTeam,
  };
}

// ───────────────────────── reports ─────────────────────────

const GROUP_SQL = {
  team: { key: Prisma.sql`t.team_id::text`, label: Prisma.sql`COALESCE(tm.team_name, 'Unassigned')` },
  client: { key: Prisma.sql`t.client_id::text`, label: Prisma.sql`COALESCE(c.client_name, 'No client')` },
  project: { key: Prisma.sql`t.project_id::text`, label: Prisma.sql`COALESCE(p.project_name, 'No project')` },
  assignee: { key: Prisma.sql`t.assigned_to::text`, label: Prisma.sql`COALESCE(e.employee_name, 'Unassigned')` },
  status: { key: Prisma.sql`replace(t.status::text, ' ', '_')`, label: Prisma.sql`t.status::text` },
  priority: { key: Prisma.sql`t.priority::text`, label: Prisma.sql`t.priority::text` },
  category: { key: Prisma.sql`replace(t.task_category::text, ' ', '_')`, label: Prisma.sql`t.task_category::text` },
  source: { key: Prisma.sql`t.source::text`, label: Prisma.sql`t.source::text` },
};

async function taskReport(user, q) {
  const teams = reportableTeams(user, q.team_id);
  const from = q.from || new Date(Date.now() - 30 * 86400000);
  const to = q.to || new Date();
  const g = GROUP_SQL[q.group_by];
  const conds = [Prisma.sql`t.deleted_at IS NULL`, Prisma.sql`t.created_at <= ${to}`];
  if (teams) conds.push(Prisma.sql`t.team_id IN (${uuidList(teams)})`);
  if (q.client_id) conds.push(Prisma.sql`t.client_id = ${q.client_id}::uuid`);
  if (q.project_id) conds.push(Prisma.sql`t.project_id = ${q.project_id}::uuid`);
  const rows = await prisma.$queryRaw`
    SELECT ${g.key} AS key, ${g.label} AS label,
      COUNT(*) FILTER (WHERE t.created_at >= ${from})::int AS created,
      COUNT(*) FILTER (WHERE ${DONE_AT} BETWEEN ${from} AND ${to} AND t.status = 'Completed')::int AS completed,
      COUNT(*) FILTER (WHERE t.status NOT IN ('Completed','Cancelled'))::int AS open,
      COUNT(*) FILTER (WHERE (t.is_blocked OR t.status = 'Blocked') AND t.status NOT IN ('Completed','Cancelled'))::int AS blocked,
      COUNT(*) FILTER (WHERE t.status NOT IN ('Completed','Cancelled') AND t.due_date < CURRENT_DATE)::int AS overdue,
      COUNT(*) FILTER (WHERE t.status = 'Completed' AND ${DONE_AT} BETWEEN ${from} AND ${to}
                         AND t.due_date IS NOT NULL AND ${DONE_AT}::date <= t.due_date)::int AS completed_on_time,
      ROUND(AVG(EXTRACT(EPOCH FROM (${DONE_AT} - t.created_at)) / 86400)
        FILTER (WHERE t.status = 'Completed' AND ${DONE_AT} BETWEEN ${from} AND ${to})::numeric, 2)::float AS avg_cycle_days
    FROM tema_nexus.tasks t
    LEFT JOIN tema_nexus.teams tm ON tm.team_id = t.team_id
    LEFT JOIN tema_nexus.clients c ON c.client_id = t.client_id
    LEFT JOIN tema_nexus.projects p ON p.project_id = t.project_id
    LEFT JOIN tema_nexus.employees e ON e.employee_id = t.assigned_to
    WHERE ${Prisma.join(conds, ' AND ')}
    GROUP BY 1, 2 ORDER BY open DESC, label ASC`;
  return { from, to, group_by: q.group_by, rows };
}

async function dependencyReport(user, q) {
  const teams = reportableTeams(user, q.team_id);
  const from = q.from || new Date(Date.now() - 30 * 86400000);
  const to = q.to || new Date();
  const teamCond = teams ? Prisma.sql`AND d.dependency_team_id IN (${uuidList(teams)})` : Prisma.empty;
  const rows = await prisma.$queryRaw`
    SELECT tm.team_id, tm.team_name AS team,
      COUNT(*)::int AS received,
      COUNT(*) FILTER (WHERE d.status = 'Completed')::int AS completed,
      COUNT(*) FILTER (WHERE d.status NOT IN ('Completed','Cancelled'))::int AS open,
      COUNT(*) FILTER (WHERE d.status = 'Blocked')::int AS blocked,
      COUNT(*) FILTER (WHERE d.allocated_employee_id IS NULL AND d.status NOT IN ('Completed','Cancelled'))::int AS awaiting_allocation,
      COUNT(*) FILTER (WHERE d.status NOT IN ('Completed','Cancelled') AND d.due_date < CURRENT_DATE)::int AS overdue,
      ROUND(AVG(EXTRACT(EPOCH FROM (d.completed_at - d.assigned_at)) / 3600)
        FILTER (WHERE d.status = 'Completed')::numeric, 2)::float AS avg_hours_to_complete
    FROM tema_nexus.task_dependencies d
    JOIN tema_nexus.teams tm ON tm.team_id = d.dependency_team_id
    JOIN tema_nexus.tasks t ON t.task_id = d.main_task_id
    WHERE t.deleted_at IS NULL AND d.created_at BETWEEN ${from} AND ${to} ${teamCond}
    GROUP BY tm.team_id, tm.team_name ORDER BY received DESC`;
  return { from, to, rows };
}

async function submissionReport(user, q) {
  const teams = reportableTeams(user, q.team_id);
  const from = dateOnly(q.from);
  const to = dateOnly(q.to);
  if (to < from) throw ApiError.badRequest('"to" must be on or after "from"');
  const teamCond = teams ? Prisma.sql`AND e.team_id IN (${uuidList(teams)})` : Prisma.empty;
  const rows = await prisma.$queryRaw`
    SELECT e.employee_id, e.employee_name, tm.team_name AS team,
      COUNT(s.submission_id)::int AS days_submitted,
      (${to}::date - ${from}::date + 1)::int AS days_in_range,
      MAX(s.submission_date) AS last_submission_date,
      COALESCE((SELECT SUM(u.hours_spent) FROM tema_nexus.task_updates u
                 WHERE u.employee_id = e.employee_id AND ${LOGGED} AND u.work_date BETWEEN ${from}::date AND ${to}::date), 0)::float AS hours_logged
    FROM tema_nexus.employees e
    LEFT JOIN tema_nexus.teams tm ON tm.team_id = e.team_id
    LEFT JOIN tema_nexus.daily_submissions s ON s.employee_id = e.employee_id AND s.submission_date BETWEEN ${from}::date AND ${to}::date
    WHERE e.account_status = 'Active' AND e.deleted_at IS NULL ${teamCond}
    GROUP BY e.employee_id, e.employee_name, tm.team_name ORDER BY tm.team_name NULLS LAST, e.employee_name`;
  // working days with a submission due, by the same rules as /submissions/status
  const due = new Map(compliance.summarise(await compliance.dailyStatus({ from: q.from, to: q.to, employeeIds: rows.map((r) => r.employee_id) })).map((e) => [e.employee_id, e]));
  return {
    from: q.from,
    to: q.to,
    rows: rows.map((r) => {
      const e = due.get(r.employee_id);
      return { ...r, expected_days: e?.expected_days ?? 0, days_missing: e?.missing ?? 0, days_on_leave: e?.on_leave ?? 0, days_exempt: e?.exempt ?? 0 };
    }),
  };
}

/** Daily work updates (vw_daily_work_updates), scoped to the user's teams. */
async function dailyUpdates(user, q) {
  const teams = reportableTeams(user, q.team_id);
  const from = dateOnly(q.from);
  const to = dateOnly(q.to);
  const teamCond = teams
    ? Prisma.sql`AND v.employee_id IN (SELECT employee_id FROM tema_nexus.employees WHERE team_id IN (${uuidList(teams)}))`
    : Prisma.empty;
  const empCond = q.employee_id ? Prisma.sql`AND v.employee_id = ${q.employee_id}::uuid` : Prisma.empty;
  const where = Prisma.sql`WHERE v.submission_date BETWEEN ${from}::date AND ${to}::date ${teamCond} ${empCond}`;
  const [{ total }] = await prisma.$queryRaw`SELECT COUNT(*)::int AS total FROM tema_nexus.vw_daily_work_updates v ${where}`;
  const base = await prisma.$queryRaw`
    SELECT v.*,
      COALESCE((SELECT SUM(u.hours_spent) FROM tema_nexus.task_updates u
                 WHERE u.employee_id = v.employee_id AND ${LOGGED} AND u.work_date = v.submission_date), 0)::float AS hours_logged,
      (SELECT COUNT(DISTINCT u.task_id) FROM tema_nexus.task_updates u
                 WHERE u.employee_id = v.employee_id AND ${LOGGED} AND u.work_date = v.submission_date)::int AS tasks_updated
      FROM tema_nexus.vw_daily_work_updates v
     ${where}
     ORDER BY v.submission_date DESC, v.team_name NULLS LAST, v.employee_name ${limit(q)}`;
  const outlook = await employeeOutlook([...new Set(base.map((r) => r.employee_id))]);
  const rows = base.map((r) => {
    const o = outlook.get(r.employee_id) || { planned: [], blocked: [] };
    return {
      ...r,
      // standup view: what comes next, what is stuck, and when open work is expected to finish
      next_planned_activities: [r.plan_for_tomorrow, ...o.planned.filter((t) => t.next_action).map((t) => `${t.task_number}: ${t.next_action}`)]
        .filter(Boolean)
        .join('\n') || null,
      blocked_tasks: o.blocked,
      open_tasks_outlook: o.planned,
    };
  });
  return { from: q.from, to: q.to, total, rows };
}

/**
 * Open tasks of each employee with their expected completion date, next action and blockers
 * (current state). Expected date = what the assignee last reported, else the task's due date.
 */
async function employeeOutlook(employeeIds, perEmployee = 10) {
  const out = new Map();
  if (!employeeIds.length) return out;
  const rows = await prisma.$queryRaw`
    SELECT t.assigned_to AS employee_id, t.task_id, t.task_number, t.task_title, t.status::text AS status,
           t.percentage_completed::float AS percentage_completed, t.due_date,
           COALESCE(p.expected_completion_date, t.due_date) AS expected_completion_date,
           p.next_action, p.remaining_hours::float AS remaining_hours,
           (t.is_blocked OR t.status = 'Blocked') AS blocked, t.blocker_reason,
           c.client_name,
           CASE WHEN t.due_date < CURRENT_DATE THEN (CURRENT_DATE - t.due_date) ELSE 0 END::int AS overdue_days
      FROM tema_nexus.tasks t
      LEFT JOIN tema_nexus.task_planning p ON p.task_id = t.task_id
      LEFT JOIN tema_nexus.clients c ON c.client_id = t.client_id
     WHERE t.deleted_at IS NULL AND t.status NOT IN ('Completed', 'Cancelled', 'Draft')
       AND t.assigned_to IN (${uuidList(employeeIds)})
     ORDER BY COALESCE(p.expected_completion_date, t.due_date) ASC NULLS LAST, t.created_at DESC`;
  for (const r of rows) {
    if (!out.has(r.employee_id)) out.set(r.employee_id, { planned: [], blocked: [] });
    const o = out.get(r.employee_id);
    const { employee_id: _e, blocked, ...task } = r;
    if (blocked) o.blocked.push({ task_id: task.task_id, task_number: task.task_number, task_title: task.task_title, blocker_reason: task.blocker_reason, client_name: task.client_name });
    if (o.planned.length < perEmployee) o.planned.push(task);
  }
  return out;
}

// ───────────────────────── workload / remaining effort ─────────────────────────

/**
 * Remaining effort per employee over their open tasks:
 *  remaining_hours reported on the task (task_planning.remaining_hours), else
 *  estimated_hours × (100 − % complete). Tasks with neither are counted as unestimated.
 */
async function workloadRows(employeeIds) {
  if (employeeIds && !employeeIds.length) return [];
  const empCond = employeeIds ? Prisma.sql`AND e.employee_id IN (${uuidList(employeeIds)})` : Prisma.empty;
  return prisma.$queryRaw`
    SELECT e.employee_id, e.employee_name, tm.team_name,
      COUNT(t.task_id)::int AS open_tasks,
      COUNT(t.task_id) FILTER (WHERE p.remaining_hours IS NOT NULL OR p.estimated_hours IS NOT NULL)::int AS estimated_open_tasks,
      COUNT(t.task_id) FILTER (WHERE p.remaining_hours IS NULL AND p.estimated_hours IS NULL)::int AS unestimated_open_tasks,
      COALESCE(SUM(p.estimated_hours), 0)::float AS estimated_hours_open,
      ROUND(COALESCE(SUM(COALESCE(p.remaining_hours, p.estimated_hours * (100 - t.percentage_completed) / 100)), 0), 2)::float AS remaining_effort_hours,
      COUNT(t.task_id) FILTER (WHERE t.due_date < CURRENT_DATE)::int AS overdue_open_tasks,
      MIN(COALESCE(p.expected_completion_date, t.due_date)) FILTER (WHERE COALESCE(p.expected_completion_date, t.due_date) >= CURRENT_DATE) AS next_expected_completion,
      COALESCE((SELECT SUM(u.hours_spent) FROM tema_nexus.task_updates u
                 WHERE u.employee_id = e.employee_id AND ${LOGGED} AND u.work_date > CURRENT_DATE - 7), 0)::float AS hours_logged_last_7_days
      FROM tema_nexus.employees e
      LEFT JOIN tema_nexus.teams tm ON tm.team_id = e.team_id
      LEFT JOIN tema_nexus.tasks t ON t.assigned_to = e.employee_id AND t.deleted_at IS NULL
                                  AND t.status NOT IN ('Completed', 'Cancelled', 'Draft')
      LEFT JOIN tema_nexus.task_planning p ON p.task_id = t.task_id
     WHERE e.deleted_at IS NULL AND e.account_status = 'Active' ${empCond}
     GROUP BY e.employee_id, e.employee_name, tm.team_name
     ORDER BY remaining_effort_hours DESC, open_tasks DESC, e.employee_name`;
}

const HOURS_PER_DAY = 8;
const WORKLOAD_FIELDS = (w) => ({
  open_tasks: w.open_tasks ?? 0,
  remaining_effort_hours: w.remaining_effort_hours ?? 0,
  remaining_effort_days: Math.round(((w.remaining_effort_hours ?? 0) / HOURS_PER_DAY) * 10) / 10,
  estimated_open_tasks: w.estimated_open_tasks ?? 0,
  unestimated_open_tasks: w.unestimated_open_tasks ?? 0,
  next_expected_completion: w.next_expected_completion ?? null,
  hours_logged_last_7_days: w.hours_logged_last_7_days ?? 0,
});

async function workload(user, q) {
  const teams = reportableTeams(user, q.team_id);
  let ids = null;
  if (teams) {
    ids = (await prisma.employees.findMany({ where: { team_id: { in: teams }, deleted_at: null }, select: { employee_id: true } })).map((e) => e.employee_id);
  }
  const rows = (await workloadRows(ids)).map((w) => ({ employee_id: w.employee_id, employee_name: w.employee_name, team_name: w.team_name, ...WORKLOAD_FIELDS(w), overdue_open_tasks: w.overdue_open_tasks }));
  return { hours_per_day: HOURS_PER_DAY, rows };
}

// ───────────────────────── department dashboard ─────────────────────────

/**
 * Teams grouped by department, with the same counts as the team dashboard.
 * Management/Admin: any department (all of them when none is given), plus the active teams that
 * have no department yet – those can never show up under a department.
 * Department Head: their own department.
 */
async function departmentDashboard(user, { department_id: deptId }) {
  const org = hasPermission(user.role, P.REPORT_ORG);
  let deptIds;
  if (org) deptIds = deptId ? [deptId] : null;
  else {
    if (!hasPermission(user.role, P.REPORT_DEPARTMENT) || !user.departmentId) throw ApiError.forbidden('You do not head a department');
    if (deptId && deptId !== user.departmentId) throw ApiError.forbidden('You can only see your own department');
    deptIds = [user.departmentId];
  }
  const depts = await prisma.departments.findMany({
    where: { ...(deptIds ? { department_id: { in: deptIds } } : { is_active: true }) },
    select: { department_id: true, department_name: true },
    orderBy: { department_name: 'asc' },
  });
  if (deptId && !depts.length) throw ApiError.notFound('Department');
  const summaries = await prisma.$queryRaw`
    SELECT tm.department_id, s.* FROM tema_nexus.vw_team_task_summary s
      JOIN tema_nexus.teams tm ON tm.team_id = s.team_id
     WHERE tm.is_active ORDER BY s.team_name`;
  const rows = await withOpenCounts(summaries);
  const toTeam = ({ department_id: _d, ...r }) => {
    const c = Object.fromEntries(Object.entries(r).map(([k, v]) => [k, typeof v === 'bigint' ? Number(v) : v]));
    return { ...c, task_filter: { team_id: r.team_id }, drilldown: drilldown(c, { team_id: r.team_id }) };
  };
  const departments = depts.map((d) => {
    const teams = rows.filter((r) => r.department_id === d.department_id).map(toTeam);
    const totals = sumCounts(teams);
    const filter = { department_id: d.department_id };
    return { ...d, totals, task_filter: filter, drilldown: drilldown(totals, filter), teams };
  });
  const result = { departments };
  if (org) result.teams_without_department = rows.filter((r) => !r.department_id).map(toTeam);
  return result;
}

// ───────────────────────── activity trends ─────────────────────────

/** Day-by-day activity: tasks created and completed, daily submissions, task updates, hours. */
async function trends(user, q) {
  const teams = reportableTeams(user, q.team_id);
  const to = q.to || todayYmd();
  const from = q.from || ymd(new Date(new Date(`${to}T00:00:00Z`).getTime() - 29 * 86400000));
  if (to < from) throw ApiError.badRequest('"to" must be on or after "from"');
  const taskTeam = teams ? Prisma.sql`AND t.team_id IN (${uuidList(teams)})` : Prisma.empty;
  const empTeam = teams ? Prisma.sql`AND e.team_id IN (${uuidList(teams)})` : Prisma.empty;
  const rows = await prisma.$queryRaw`
    WITH days AS (SELECT d::date AS day FROM generate_series(${from}::date, ${to}::date, interval '1 day') d),
    created AS (SELECT t.created_at::date AS day, COUNT(*)::int AS n FROM tema_nexus.tasks t
                 WHERE t.deleted_at IS NULL AND t.created_at::date BETWEEN ${from}::date AND ${to}::date ${taskTeam} GROUP BY 1),
    completed AS (SELECT (${DONE_AT})::date AS day, COUNT(*)::int AS n FROM tema_nexus.tasks t
                 WHERE t.deleted_at IS NULL AND t.status = 'Completed'
                   AND (${DONE_AT})::date BETWEEN ${from}::date AND ${to}::date ${taskTeam} GROUP BY 1),
    subs AS (SELECT s.submission_date AS day, COUNT(*)::int AS n FROM tema_nexus.daily_submissions s
               JOIN tema_nexus.employees e ON e.employee_id = s.employee_id
              WHERE s.submission_date BETWEEN ${from}::date AND ${to}::date ${empTeam} GROUP BY 1),
    upd AS (SELECT u.work_date AS day, COUNT(*)::int AS n, COALESCE(SUM(u.hours_spent), 0)::float AS hours
              FROM tema_nexus.task_updates u JOIN tema_nexus.employees e ON e.employee_id = u.employee_id
             WHERE ${LOGGED} AND u.work_date BETWEEN ${from}::date AND ${to}::date ${empTeam} GROUP BY 1)
    SELECT to_char(d.day, 'YYYY-MM-DD') AS date,
           COALESCE(created.n, 0) AS tasks_created, COALESCE(completed.n, 0) AS tasks_completed,
           COALESCE(subs.n, 0) AS daily_submissions, COALESCE(upd.n, 0) AS task_updates,
           COALESCE(upd.hours, 0)::float AS hours_logged
      FROM days d
      LEFT JOIN created ON created.day = d.day LEFT JOIN completed ON completed.day = d.day
      LEFT JOIN subs ON subs.day = d.day LEFT JOIN upd ON upd.day = d.day
     ORDER BY d.day`;
  const [last] = await prisma.$queryRaw`
    SELECT to_char(MAX(day), 'YYYY-MM-DD') AS last_activity_date FROM (
      SELECT MAX(s.submission_date) AS day FROM tema_nexus.daily_submissions s
        JOIN tema_nexus.employees e ON e.employee_id = s.employee_id WHERE TRUE ${empTeam}
      UNION ALL SELECT MAX((${DONE_AT})::date) FROM tema_nexus.tasks t WHERE t.deleted_at IS NULL ${taskTeam}
      UNION ALL SELECT MAX(t.created_at::date) FROM tema_nexus.tasks t WHERE t.deleted_at IS NULL ${taskTeam}) x`;
  const totals = ['tasks_created', 'tasks_completed', 'daily_submissions', 'task_updates', 'hours_logged'].reduce(
    (acc, k) => ({ ...acc, [k]: rows.reduce((sum, r) => sum + Number(r[k] || 0), 0) }),
    {}
  );
  return { from, to, last_activity_date: last?.last_activity_date || null, totals, rows };
}

// ───────────────────────── client-wise daily standup ─────────────────────────

/**
 * One block per client for a given day: what was worked on (task updates that day, or tasks
 * dated that day, which is how the standup sheet import records work), what finished, what is
 * blocked or overdue, who worked on it, and what is due next.
 */
async function clientStandup(user, q) {
  const teams = reportableTeams(user, q.team_id);
  const date = q.date || todayYmd();
  const conds = [Prisma.sql`t.deleted_at IS NULL`];
  if (teams) conds.push(Prisma.sql`t.team_id IN (${uuidList(teams)})`);
  if (q.client_id) conds.push(Prisma.sql`t.client_id = ${q.client_id}::uuid`);
  const where = Prisma.join(conds, ' AND ');

  const summary = await prisma.$queryRaw`
    SELECT t.client_id, COALESCE(c.client_name, 'No client') AS client_name,
      COUNT(*) FILTER (WHERE t.status NOT IN ('Completed','Cancelled'))::int AS open_tasks,
      COUNT(*) FILTER (WHERE t.status = 'In Progress')::int AS in_progress_tasks,
      COUNT(*) FILTER (WHERE t.status = 'Completed' AND (${DONE_AT})::date = ${date}::date)::int AS completed_on_day,
      COUNT(*) FILTER (WHERE t.status NOT IN ('Completed','Cancelled') AND (t.is_blocked OR t.status = 'Blocked'))::int AS blocked_tasks,
      COUNT(*) FILTER (WHERE t.status NOT IN ('Completed','Cancelled') AND t.due_date < ${date}::date)::int AS overdue_tasks,
      COUNT(*) FILTER (WHERE t.status NOT IN ('Completed','Cancelled')
                         AND COALESCE(p.expected_completion_date, t.due_date) BETWEEN ${date}::date AND ${date}::date + 7)::int AS due_next_7_days
      FROM tema_nexus.tasks t
      LEFT JOIN tema_nexus.clients c ON c.client_id = t.client_id
      LEFT JOIN tema_nexus.task_planning p ON p.task_id = t.task_id
     WHERE ${where}
     GROUP BY t.client_id, c.client_name`;

  const items = await prisma.$queryRaw`
    SELECT t.client_id, t.task_id, t.task_number, t.task_title, t.status::text AS status,
           t.percentage_completed::float AS percentage_completed, t.priority::text AS priority,
           e.employee_id, e.employee_name, tm.team_name,
           (t.is_blocked OR t.status = 'Blocked') AS blocked, t.blocker_reason, t.due_date,
           COALESCE(p.expected_completion_date, t.due_date) AS expected_completion_date, p.next_action,
           CASE WHEN t.status NOT IN ('Completed','Cancelled') AND t.due_date < ${date}::date
                THEN (${date}::date - t.due_date) ELSE 0 END::int AS overdue_days,
           (SELECT u.update_text FROM tema_nexus.task_updates u
             WHERE u.task_id = t.task_id AND ${LOGGED} AND u.work_date = ${date}::date ORDER BY u.created_at DESC LIMIT 1) AS update_text,
           (SELECT COALESCE(SUM(u.hours_spent), 0) FROM tema_nexus.task_updates u
             WHERE u.task_id = t.task_id AND ${LOGGED} AND u.work_date = ${date}::date)::float AS hours_logged
      FROM tema_nexus.tasks t
      LEFT JOIN tema_nexus.employees e ON e.employee_id = t.assigned_to
      LEFT JOIN tema_nexus.teams tm ON tm.team_id = t.team_id
      LEFT JOIN tema_nexus.task_planning p ON p.task_id = t.task_id
     WHERE ${where}
       AND (t.task_date = ${date}::date
            OR (${DONE_AT})::date = ${date}::date
            OR EXISTS (SELECT 1 FROM tema_nexus.task_updates u WHERE u.task_id = t.task_id AND ${LOGGED} AND u.work_date = ${date}::date)
            OR EXISTS (SELECT 1 FROM tema_nexus.task_status_history h WHERE h.task_id = t.task_id AND h.changed_at::date = ${date}::date
                         AND h.previous_status IS NOT NULL))
     ORDER BY t.priority DESC, t.task_number`;

  const byClient = new Map(summary.map((r) => [r.client_id || 'none', { ...r, worked_on: [], employees: new Map() }]));
  for (const it of items) {
    const k = it.client_id || 'none';
    const c = byClient.get(k);
    if (!c) continue;
    const { client_id: _c, ...rest } = it;
    c.worked_on.push(rest);
    if (it.employee_id) c.employees.set(it.employee_id, { employee_id: it.employee_id, employee_name: it.employee_name, team_name: it.team_name });
  }
  const clients = [...byClient.values()]
    .filter((c) => c.worked_on.length || c.open_tasks)
    .map((c) => ({
      client_id: c.client_id,
      client_name: c.client_name,
      counts: {
        worked_on: c.worked_on.length,
        completed_on_day: c.completed_on_day,
        open_tasks: c.open_tasks,
        in_progress_tasks: c.in_progress_tasks,
        blocked_tasks: c.blocked_tasks,
        overdue_tasks: c.overdue_tasks,
        due_next_7_days: c.due_next_7_days,
      },
      task_filter: c.client_id ? { client_id: c.client_id } : { no_client: 'true' },
      employees: [...c.employees.values()],
      worked_on: c.worked_on,
      blockers: c.worked_on.filter((t) => t.blocked).map((t) => ({ task_number: t.task_number, task_title: t.task_title, employee_name: t.employee_name, blocker_reason: t.blocker_reason })),
    }))
    .sort((a, b) => b.counts.worked_on - a.counts.worked_on || b.counts.open_tasks - a.counts.open_tasks || a.client_name.localeCompare(b.client_name));
  const totals = clients.reduce((acc, c) => {
    for (const [k, v] of Object.entries(c.counts)) acc[k] = (acc[k] || 0) + v;
    return acc;
  }, {});
  return { date, totals, clients };
}


/** Org-level summaries straight from the views (Management/Admin). */
const clientSummary = async () => ({ rows: await prisma.$queryRaw`SELECT * FROM tema_nexus.vw_client_task_summary ORDER BY client_name` });
const projectProgress = async () => ({ rows: await prisma.$queryRaw`SELECT * FROM tema_nexus.vw_project_progress ORDER BY client_name, project_name` });

async function employeeSummary(user, q) {
  const teams = reportableTeams(user, q.team_id);
  const where = teams
    ? Prisma.sql`WHERE employee_id IN (SELECT employee_id FROM tema_nexus.employees WHERE team_id IN (${uuidList(teams)}))`
    : Prisma.empty;
  return { rows: await prisma.$queryRaw`SELECT * FROM tema_nexus.vw_employee_task_summary ${where} ORDER BY team_name NULLS LAST, employee_name` };
}

/** Task creation / closure / status-change history (vw_task_creation_closure_history). */
async function taskHistory(user, q) {
  const teams = reportableTeams(user, q.team_id);
  const from = q.from || new Date(Date.now() - 30 * 86400000);
  const to = q.to || new Date();
  const teamCond = teams
    ? Prisma.sql`AND v.task_id IN (SELECT task_id FROM tema_nexus.tasks WHERE team_id IN (${uuidList(teams)}))`
    : Prisma.empty;
  const where = Prisma.sql`WHERE COALESCE(v.changed_at, v.created_at) BETWEEN ${from} AND ${to} ${teamCond}`;
  const [{ total }] = await prisma.$queryRaw`SELECT COUNT(*)::int AS total FROM tema_nexus.vw_task_creation_closure_history v ${where}`;
  const rows = await prisma.$queryRaw`
    SELECT v.* FROM tema_nexus.vw_task_creation_closure_history v ${where}
     ORDER BY COALESCE(v.changed_at, v.created_at) DESC ${q.page ? limit(q) : Prisma.sql`LIMIT 5000`}`;
  return { from, to, total, rows };
}

function toCsv(rows) {
  if (!rows.length) return '';
  const cols = Object.keys(rows[0]);
  const esc = (v) => {
    if (v == null) return '';
    let s = v instanceof Date ? v.toISOString() : typeof v === 'object' ? JSON.stringify(v) : String(v);
    if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`; // CSV/formula injection guard
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [cols.join(','), ...rows.map((r) => cols.map((c) => esc(r[c])).join(','))].join('\n');
}

module.exports = {
  myDashboard,
  teamDashboard,
  managementDashboard,
  departmentDashboard,
  trends,
  workload,
  clientStandup,
  taskReport,
  dependencyReport,
  submissionReport,
  dailyUpdates,
  clientSummary,
  projectProgress,
  employeeSummary,
  taskHistory,
  toCsv,
};
