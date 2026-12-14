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

const { CLOSED, OPEN_DEP, OPEN_ISSUE, startOfToday } = tasks;
const toMap = (rows, key) => Object.fromEntries(rows.map((r) => [r[key], r._count._all]));
const dateOnly = (s) => new Date(`${s}T00:00:00.000Z`);

/** Teams a user may report on (null = all teams). */
function reportableTeams(user, teamId) {
  if (hasPermission(user.role, P.REPORT_ORG)) return teamId ? [teamId] : null;
  const managed = user.managedTeamIds || [];
  if (!hasPermission(user.role, P.REPORT_TEAM) || !managed.length) throw ApiError.forbidden('You do not manage a team');
  if (teamId) {
    if (!managed.includes(teamId)) throw ApiError.forbidden('You do not manage this team');
    return [teamId];
  }
  return managed;
}

const uuidList = (ids) => Prisma.join(ids.map((id) => Prisma.sql`${id}::uuid`));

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
      prisma.tasks.count({ where: { deleted_at: null, created_by: user.id, status: { in: ['Ready_for_Testing', 'Testing'] } } }),
      prisma.issues.count({ where: { assigned_to: user.id, status: { in: OPEN_ISSUE } } }),
      prisma.notifications.count({ where: { employee_id: user.id, status: 'Unread' } }),
      prisma.daily_submissions.count({ where: { employee_id: user.id, submission_date: today } }),
      prisma.meeting_action_items.count({ where: { assigned_to: user.id, completed_at: null } }),
    ]);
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
  };
}

async function teamDashboard(user, { team_id: teamId }) {
  const teams = reportableTeams(user, teamId);
  const teamWhere = teams ? Prisma.sql`WHERE team_id IN (${uuidList(teams)})` : Prisma.empty;
  const summary = await prisma.$queryRaw`SELECT * FROM tema_nexus.vw_team_task_summary ${teamWhere} ORDER BY team_name`;

  const memberWhere = { deleted_at: null, account_status: 'Active', ...(teams ? { team_id: { in: teams } } : {}) };
  const members = await prisma.employees.findMany({ where: memberWhere, select: { employee_id: true } });
  const memberIds = members.map((m) => m.employee_id);
  const employees = memberIds.length
    ? await prisma.$queryRaw`SELECT * FROM tema_nexus.vw_employee_task_summary WHERE employee_id IN (${uuidList(memberIds)}) ORDER BY team_name, employee_name`
    : [];

  const depTeam = teams ? { dependency_team_id: { in: teams } } : {};
  const [depsReceived, depsAwaitingAllocation, depsOverdue, missingToday] = await prisma.$transaction([
    prisma.task_dependencies.groupBy({
      by: ['status'],
      where: { ...depTeam, status: { in: OPEN_DEP }, main_task: { deleted_at: null } },
      _count: { _all: true },
      orderBy: { status: 'asc' },
    }),
    prisma.task_dependencies.count({ where: { ...depTeam, allocated_employee_id: null, status: { in: OPEN_DEP } } }),
    prisma.task_dependencies.count({ where: { ...depTeam, status: { in: OPEN_DEP }, due_date: { lt: startOfToday() } } }),
    prisma.employees.findMany({
      where: { ...memberWhere, daily_submissions: { none: { submission_date: startOfToday() } } },
      select: employeeMini,
      orderBy: { employee_name: 'asc' },
    }),
  ]);
  return {
    teams: summary,
    employees,
    dependencies_received: {
      by_status: toMap(depsReceived, 'status'),
      awaiting_allocation: depsAwaitingAllocation,
      overdue: depsOverdue,
    },
    missing_daily_submission_today: missingToday,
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
  return { summary, teams, clients_with_open_work: clients, active_projects: projects, open_dependencies_by_team: crossTeam };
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
      COUNT(*) FILTER (WHERE t.closed_at BETWEEN ${from} AND ${to} AND t.status = 'Completed')::int AS completed,
      COUNT(*) FILTER (WHERE t.status NOT IN ('Completed','Cancelled'))::int AS open,
      COUNT(*) FILTER (WHERE (t.is_blocked OR t.status = 'Blocked') AND t.status NOT IN ('Completed','Cancelled'))::int AS blocked,
      COUNT(*) FILTER (WHERE t.status NOT IN ('Completed','Cancelled') AND t.due_date < CURRENT_DATE)::int AS overdue,
      COUNT(*) FILTER (WHERE t.status = 'Completed' AND t.closed_at BETWEEN ${from} AND ${to}
                         AND t.due_date IS NOT NULL AND t.closed_at::date <= t.due_date)::int AS completed_on_time,
      ROUND(AVG(EXTRACT(EPOCH FROM (t.closed_at - t.created_at)) / 86400)
        FILTER (WHERE t.status = 'Completed' AND t.closed_at BETWEEN ${from} AND ${to})::numeric, 2)::float AS avg_cycle_days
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
                 WHERE u.employee_id = e.employee_id AND u.created_at::date BETWEEN ${from}::date AND ${to}::date), 0)::float AS hours_logged
    FROM tema_nexus.employees e
    LEFT JOIN tema_nexus.teams tm ON tm.team_id = e.team_id
    LEFT JOIN tema_nexus.daily_submissions s ON s.employee_id = e.employee_id AND s.submission_date BETWEEN ${from}::date AND ${to}::date
    WHERE e.account_status = 'Active' AND e.deleted_at IS NULL ${teamCond}
    GROUP BY e.employee_id, e.employee_name, tm.team_name ORDER BY tm.team_name NULLS LAST, e.employee_name`;
  return { from: q.from, to: q.to, rows };
}

/** Daily work updates (vw_daily_work_updates), scoped to the user's teams. */
async function dailyUpdates(user, q) {
  const teams = reportableTeams(user, q.team_id);
  const from = dateOnly(q.from);
  const to = dateOnly(q.to);
  const teamCond = teams
    ? Prisma.sql`AND v.employee_id IN (SELECT employee_id FROM tema_nexus.employees WHERE team_id IN (${uuidList(teams)}))`
    : Prisma.empty;
  const rows = await prisma.$queryRaw`
    SELECT v.* FROM tema_nexus.vw_daily_work_updates v
     WHERE v.submission_date BETWEEN ${from}::date AND ${to}::date ${teamCond}
     ORDER BY v.submission_date DESC, v.team_name NULLS LAST, v.employee_name`;
  return { from: q.from, to: q.to, rows };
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
  const rows = await prisma.$queryRaw`
    SELECT v.* FROM tema_nexus.vw_task_creation_closure_history v
     WHERE COALESCE(v.changed_at, v.created_at) BETWEEN ${from} AND ${to} ${teamCond}
     ORDER BY COALESCE(v.changed_at, v.created_at) DESC
     LIMIT 5000`;
  return { from, to, rows };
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
