'use strict';

/**
 * Work-management reports: task ageing, blockers, submission compliance, effort and master-data
 * quality. Same scoping as reports.service (reportableTeams); every value is bound.
 */
const { Prisma } = require('@prisma/client');
const prisma = require('../../config/prisma');
const ApiError = require('../../utils/ApiError');
const compliance = require('../submissions/compliance.service');
const { reportableTeams, uuidList } = require('./reports.scope');
const { reportPeople } = require('./reports.service');
const f = require('./reports.filters');

const sql = Prisma.sql;
const OPEN = sql`t.status NOT IN ('Completed', 'Cancelled')`;
const round = (n) => Math.round(n * 100) / 100;

const TASK_JOINS = sql`
  LEFT JOIN tema_nexus.teams tm ON tm.team_id = t.team_id
  LEFT JOIN tema_nexus.clients c ON c.client_id = t.client_id
  LEFT JOIN tema_nexus.projects p ON p.project_id = t.project_id
  LEFT JOIN tema_nexus.employees e ON e.employee_id = t.assigned_to`;

/** How old open tasks are, how long they have been in their current status, and when they last moved. */
async function taskAgeing(user, q) {
  const conds = [...f.taskConds(user, q), ...f.createdIn(q), OPEN];
  const aged = sql`
    SELECT t.task_id, t.task_number::text AS task_number, t.task_title, replace(t.status::text, ' ', '_') AS status, t.priority::text AS priority,
           c.client_name, p.project_name, tm.team_name, e.employee_id AS assigned_to, e.employee_name AS assignee_name,
           t.created_at, t.due_date, t.percentage_completed::float AS percentage_completed,
           (CURRENT_DATE - LEAST(t.created_at::date, t.task_date))::int AS age_days, -- imported tasks are older than their row
           (CURRENT_DATE - COALESCE((SELECT MAX(h.changed_at) FROM tema_nexus.task_status_history h WHERE h.task_id = t.task_id), t.created_at)::date)::int AS days_in_status,
           (CURRENT_DATE - (SELECT MAX(u.work_date) FROM tema_nexus.task_updates u WHERE u.task_id = t.task_id AND u.entry_type = 'WorkLog' AND u.deleted_at IS NULL))::int AS days_since_last_work,
           GREATEST(COALESCE(CURRENT_DATE - t.due_date, 0), 0)::int AS overdue_days
      FROM tema_nexus.tasks t ${TASK_JOINS}
     WHERE ${Prisma.join(conds, ' AND ')}`;
  const min = q.min_age_days ?? 0;
  const max = q.max_age_days ?? 1000000;
  const [rows, buckets] = await Promise.all([
    prisma.$queryRaw`SELECT * FROM (${aged}) r WHERE r.age_days BETWEEN ${min} AND ${max} ${f.orderBy(q, sql`r.age_days DESC, r.task_number`)} ${f.limit(q)}`,
    prisma.$queryRaw`
      SELECT b.label AS bucket, b.lo AS from_days, b.hi AS to_days, COUNT(a.task_id)::int AS tasks,
             COUNT(a.task_id) FILTER (WHERE a.overdue_days > 0)::int AS overdue
        FROM (VALUES ('0-7', 0, 7), ('8-14', 8, 14), ('15-30', 15, 30), ('31-60', 31, 60), ('61+', 61, NULL)) AS b(label, lo, hi)
        LEFT JOIN (${aged}) a ON a.age_days >= b.lo AND (b.hi IS NULL OR a.age_days <= b.hi) AND a.age_days BETWEEN ${min} AND ${max}
       GROUP BY 1, 2, 3 ORDER BY b.lo`,
  ]);
  const params = { ...f.taskParams(user, q), view: undefined, from: f.since(q.from), to: f.until(q.to) };
  return {
    total: buckets.reduce((s, b) => s + b.tasks, 0),
    buckets: buckets.map((b) => ({
      ...b,
      drilldown: { tasks: f.link('/reports/task-ageing', { ...params, min_age_days: Math.max(b.from_days, min), max_age_days: b.to_days === null ? q.max_age_days : Math.min(b.to_days, max) }) },
    })),
    rows,
  };
}

/** Everything holding work up: blocked tasks, open cross-team dependencies and open issues, oldest first. */
async function blockers(user, q) {
  const teams = reportableTeams(user, q.team_id);
  const own = f.and(f.taskScope(user, q));
  const ofTask = f.and(f.taskAttributes({ client_id: q.client_id, project_id: q.project_id, priority: q.priority }));
  // the person it waits for
  const waitsFor = (column) => (f.assignee(q) ? sql`AND ${column} = ${f.assignee(q)}::uuid` : Prisma.empty);
  const receiving = [
    ...(teams ? [sql`d.dependency_team_id IN (${uuidList(teams)})`] : []),
    ...(q.department_id ? [sql`tm.department_id = ${q.department_id}::uuid`] : []),
  ];
  // an issue without a task belongs to no team, so it is left out as soon as teams matter
  const standalone = teams || q.department_id ? sql`FALSE` : sql`i.task_id IS NULL`;
  const parts = {
    task: sql`
      SELECT 'task' AS kind, t.task_id AS id, t.task_id, COALESCE(t.blocker_reason, 'No reason given') AS description,
             tm.team_name AS waiting_on_team, e.employee_name AS waiting_on_employee, replace(t.status::text, ' ', '_') AS status, t.due_date,
             COALESCE((SELECT MAX(h.changed_at) FROM tema_nexus.task_status_history h WHERE h.task_id = t.task_id AND h.new_status = 'Blocked'), t.updated_at) AS since, t.client_id
        FROM tema_nexus.tasks t LEFT JOIN tema_nexus.teams tm ON tm.team_id = t.team_id LEFT JOIN tema_nexus.employees e ON e.employee_id = t.assigned_to
       WHERE t.deleted_at IS NULL AND ${OPEN} AND (t.is_blocked OR t.status = 'Blocked') AND ${own} AND ${ofTask} ${waitsFor(sql`t.assigned_to`)}`,
    dependency: sql`
      SELECT 'dependency', d.dependency_id, t.task_id, d.dependency_description, tm.team_name, e.employee_name, replace(d.status::text, ' ', '_'), d.due_date, d.created_at, t.client_id
        FROM tema_nexus.task_dependencies d JOIN tema_nexus.tasks t ON t.task_id = d.main_task_id
        JOIN tema_nexus.teams tm ON tm.team_id = d.dependency_team_id LEFT JOIN tema_nexus.employees e ON e.employee_id = d.allocated_employee_id
       WHERE t.deleted_at IS NULL AND d.status NOT IN ('Completed', 'Cancelled')
         AND (${own} OR ${f.and(receiving)}) AND ${ofTask} ${waitsFor(sql`d.allocated_employee_id`)}`,
    issue: sql`
      SELECT 'issue', i.issue_id, t.task_id, i.issue_number || ' ' || i.title, tm.team_name, e.employee_name, replace(i.status::text, ' ', '_'), i.due_date, i.created_at, COALESCE(i.client_id, t.client_id)
        FROM tema_nexus.issues i LEFT JOIN tema_nexus.tasks t ON t.task_id = i.task_id
        LEFT JOIN tema_nexus.employees e ON e.employee_id = i.assigned_to LEFT JOIN tema_nexus.teams tm ON tm.team_id = e.team_id
       WHERE i.status NOT IN ('Resolved', 'Closed', 'Cancelled')
         AND (${standalone} OR (t.deleted_at IS NULL AND t.task_id IS NOT NULL AND ${own}))
         ${q.client_id ? sql`AND COALESCE(i.client_id, t.client_id) = ${q.client_id}::uuid` : Prisma.empty}
         ${q.project_id ? sql`AND COALESCE(i.project_id, t.project_id) = ${q.project_id}::uuid` : Prisma.empty}
         ${q.priority ? sql`AND i.priority::text IN (${Prisma.join(q.priority)})` : Prisma.empty} ${waitsFor(sql`i.assigned_to`)}`,
  };
  const all = Prisma.join(q.kind ? [parts[q.kind]] : Object.values(parts), ' UNION ALL ');
  const named = sql`SELECT * FROM (${all}) AS x(kind, id, task_id, description, waiting_on_team, waiting_on_employee, status, due_date, since, client_id) WHERE ${f.and(f.between(sql`x.since`, q))}`;
  const [rows, counts] = await Promise.all([
    prisma.$queryRaw`
      SELECT * FROM (SELECT x.*, k.task_number, k.task_title, c.client_name, (CURRENT_DATE - x.since::date)::int AS days_open,
             GREATEST(COALESCE(CURRENT_DATE - x.due_date, 0), 0)::int AS overdue_days
        FROM (${named}) x LEFT JOIN tema_nexus.tasks k ON k.task_id = x.task_id LEFT JOIN tema_nexus.clients c ON c.client_id = x.client_id) r
       ${f.orderBy(q, sql`r.since ASC, r.id`)} ${f.limit(q)}`,
    prisma.$queryRaw`SELECT x.kind, COUNT(*)::int AS count FROM (${named}) x GROUP BY 1`,
  ]);
  const byKind = Object.fromEntries(counts.map((r) => [r.kind, r.count]));
  const params = { ...f.taskParams(user, q), view: undefined, from: f.since(q.from), to: f.until(q.to) };
  return {
    total: counts.reduce((s, r) => s + r.count, 0),
    counts: { task: byKind.task || 0, dependency: byKind.dependency || 0, issue: byKind.issue || 0 },
    drilldown: Object.fromEntries(Object.keys(parts).map((kind) => [kind, f.link('/reports/blockers', { ...params, kind })])),
    rows,
  };
}

/** Per employee who has to report daily: expected working days, submitted on time, late and missing. */
async function submissionCompliance(user, q) {
  if (q.to < q.from) throw ApiError.badRequest('"to" must be on or after "from"');
  const days = await compliance.dailyStatus({ from: q.from, to: q.to, employeeIds: await reportPeople(user, q) });
  const rows = compliance.summarise(days.filter((r) => r.daily_reporting_required));
  rows.sort((a, b) => (a.compliance_percent ?? 101) - (b.compliance_percent ?? 101) || a.employee_name.localeCompare(b.employee_name));
  const sum = (k) => rows.reduce((s, r) => s + r[k], 0);
  const totals = { expected_days: sum('expected_days'), submitted: sum('submitted'), late: sum('late'), missing: sum('missing'), pending_today: sum('pending_today'), on_leave: sum('on_leave'), exempt: sum('exempt') };
  totals.compliance_percent = totals.expected_days ? Math.round(((totals.submitted + totals.late) / totals.expected_days) * 1000) / 10 : null;
  const links = { submitted: ['Submitted'], late: ['Late'], missing: ['Missing'], pending_today: compliance.PENDING_TODAY, on_leave: ['OnLeave'], holidays: ['Holiday'], exempt: ['Exempt'] };
  return {
    from: q.from, to: q.to, totals,
    rows: rows.map((r) => ({
      ...r,
      drilldown: Object.fromEntries(Object.entries(links).map(([k, status]) => [k, f.link('/submissions/status', { employee_id: r.employee_id, from: q.from, to: q.to, status })])),
    })),
  };
}

const EFFORT_GROUPS = {
  task: { key: sql`t.task_id::text`, label: sql`t.task_number || ' ' || t.task_title` },
  client: { key: sql`t.client_id::text`, label: sql`COALESCE(c.client_name, 'No client')` },
  project: { key: sql`t.project_id::text`, label: sql`COALESCE(p.project_name, 'No project')` },
  team: { key: sql`t.team_id::text`, label: sql`COALESCE(tm.team_name, 'No team')` },
  assignee: { key: sql`t.assigned_to::text`, label: sql`COALESCE(e.employee_name, 'Unassigned')` },
};

/**
 * Estimated, actual and remaining hours. Actual = all live work logs on the tasks.
 * Remaining = what was last reported, else estimate × (100 − % complete); closed tasks have none.
 * With from/to: the tasks worked on in that period. Their estimate and actual hours stay complete,
 * so that they can be compared; hours_in_period is the part logged within the period.
 */
async function effort(user, q) {
  const conds = f.taskConds(user, q);
  const inPeriod = f.and([...(q.from ? [sql`u.work_date >= ${q.from}::date`] : []), ...(q.to ? [sql`u.work_date <= ${q.to}::date`] : [])]);
  if (q.from || q.to) conds.push(sql`s.entries_in_period > 0`);
  if (q.bucket === 'open') conds.push(OPEN);
  if (q.bucket === 'completed') conds.push(sql`t.status = 'Completed'`);
  const g = EFFORT_GROUPS[q.group_by];
  const rows = await prisma.$queryRaw`
    WITH spent AS (SELECT u.task_id, SUM(u.hours_spent) AS hours, SUM(u.hours_spent) FILTER (WHERE ${inPeriod}) AS in_period, COUNT(*) FILTER (WHERE ${inPeriod}) AS entries_in_period FROM tema_nexus.task_updates u WHERE u.entry_type = 'WorkLog' AND u.deleted_at IS NULL GROUP BY 1),
    base AS (
      SELECT ${g.key} AS key, ${g.label} AS label, pl.estimated_hours, COALESCE(s.hours, 0) AS actual, COALESCE(s.in_period, 0) AS in_period,
             CASE WHEN ${OPEN} THEN COALESCE(pl.remaining_hours, pl.estimated_hours * (100 - t.percentage_completed) / 100) ELSE 0 END AS remaining
        FROM tema_nexus.tasks t ${TASK_JOINS}
        LEFT JOIN tema_nexus.task_planning pl ON pl.task_id = t.task_id
        LEFT JOIN spent s ON s.task_id = t.task_id
       WHERE ${f.and(conds)})
    SELECT key, label, COUNT(*)::int AS tasks, COUNT(*) FILTER (WHERE estimated_hours IS NULL)::int AS tasks_without_estimate,
           ROUND(COALESCE(SUM(estimated_hours), 0), 2)::float AS estimated_hours,
           ROUND(SUM(actual), 2)::float AS actual_hours, ROUND(SUM(in_period), 2)::float AS hours_in_period,
           ROUND(COALESCE(SUM(remaining), 0), 2)::float AS remaining_hours,
           -- over (+) or under (−) the estimate, only over tasks that have one
           ROUND(COALESCE(SUM(actual + COALESCE(remaining, 0) - estimated_hours) FILTER (WHERE estimated_hours IS NOT NULL), 0), 2)::float AS forecast_variance_hours
      FROM base GROUP BY 1, 2 ORDER BY actual_hours DESC, estimated_hours DESC, label, key`;
  const sum = (k) => round(rows.reduce((s, r) => s + r[k], 0));
  const params = { ...f.taskParams(user, q), bucket: q.bucket, worked_from: q.from, worked_to: q.to };
  const links = (row) => {
    // one task has its own page, so only the groups link to a list
    const group = q.group_by === 'task' ? null : f.GROUP_PARAMS[q.group_by](row.key);
    return group && { tasks: f.link('/tasks', { ...params, ...group }), tasks_without_estimate: f.link('/tasks', { ...params, ...group, no_estimate: true }) };
  };
  return {
    group_by: q.group_by, bucket: q.bucket,
    totals: { tasks: sum('tasks'), tasks_without_estimate: sum('tasks_without_estimate'), estimated_hours: sum('estimated_hours'), actual_hours: sum('actual_hours'), hours_in_period: sum('hours_in_period'), remaining_hours: sum('remaining_hours'), forecast_variance_hours: sum('forecast_variance_hours') },
    rows: rows.map((r) => ({ ...r, drilldown: links(r) })),
  };
}

// ───────────────────────── master data ─────────────────────────

const ACTIVE = sql`e.deleted_at IS NULL AND e.account_status = 'Active'`;
const openTask = (cond) => sql`SELECT t.task_id::text AS id, t.task_number || ' ' || t.task_title AS name FROM tema_nexus.tasks t WHERE t.deleted_at IS NULL AND ${OPEN} AND ${cond}`;
/** Keep in step with db/diagnose_master_data.sql, which answers the same questions without the API. */
const CHECKS = [
  ['teams_without_department', 'Active teams without a department (missing from department dashboards)', sql`SELECT tm.team_id::text AS id, tm.team_name AS name FROM tema_nexus.teams tm WHERE tm.is_active AND tm.department_id IS NULL`],
  ['teams_without_lead', 'Active teams without a Team Lead (nobody is told about transfers and dependencies)', sql`SELECT tm.team_id::text AS id, tm.team_name AS name FROM tema_nexus.teams tm WHERE tm.is_active AND tm.team_lead_employee_id IS NULL`],
  ['teams_with_inactive_lead', 'Teams whose Team Lead is inactive', sql`SELECT tm.team_id::text AS id, tm.team_name || ': ' || e.employee_name AS name FROM tema_nexus.teams tm JOIN tema_nexus.employees e ON e.employee_id = tm.team_lead_employee_id WHERE tm.is_active AND NOT (${ACTIVE})`],
  ['employees_without_team', 'Active employees without a team', sql`SELECT e.employee_id::text AS id, e.employee_name AS name FROM tema_nexus.employees e WHERE ${ACTIVE} AND e.team_id IS NULL`],
  ['employees_without_role', 'Active employees without a role (treated as Employee)', sql`SELECT e.employee_id::text AS id, e.employee_name AS name FROM tema_nexus.employees e WHERE ${ACTIVE} AND NOT EXISTS (SELECT 1 FROM tema_nexus.employee_roles r WHERE r.employee_id = e.employee_id)`],
  ['employees_department_mismatch', "Employees whose department differs from their team's department", sql`SELECT e.employee_id::text AS id, e.employee_name AS name FROM tema_nexus.employees e JOIN tema_nexus.teams tm ON tm.team_id = e.team_id WHERE ${ACTIVE} AND tm.department_id IS NOT NULL AND e.department_id IS DISTINCT FROM tm.department_id`],
  ['employees_without_manager', 'Active employees without a reporting manager (escalations skip them)', sql`SELECT e.employee_id::text AS id, e.employee_name AS name FROM tema_nexus.employees e WHERE ${ACTIVE} AND e.reporting_manager_id IS NULL`],
  ['projects_without_manager', 'Active projects without a project manager', sql`SELECT p.project_id::text AS id, p.project_name AS name FROM tema_nexus.projects p WHERE p.deleted_at IS NULL AND p.project_status = 'Active' AND p.project_manager_id IS NULL`],
  ['open_tasks_without_team', 'Open tasks without a team', openTask(sql`t.team_id IS NULL`)],
  ['open_tasks_without_client', 'Open tasks without a client', openTask(sql`t.client_id IS NULL`)],
  ['open_tasks_without_due_date', 'Open tasks without a due date (never counted as overdue)', openTask(sql`t.due_date IS NULL`)],
  ['open_tasks_without_estimate', 'Open tasks without estimated or remaining hours', openTask(sql`NOT EXISTS (SELECT 1 FROM tema_nexus.task_planning p WHERE p.task_id = t.task_id AND (p.estimated_hours IS NOT NULL OR p.remaining_hours IS NOT NULL))`)],
  ['open_tasks_inactive_assignee', 'Open tasks assigned to an inactive employee', openTask(sql`EXISTS (SELECT 1 FROM tema_nexus.employees e WHERE e.employee_id = t.assigned_to AND NOT (${ACTIVE}))`)],
  ['completed_tasks_without_date', 'Completed tasks without a completion date', sql`SELECT t.task_id::text AS id, t.task_number || ' ' || t.task_title AS name FROM tema_nexus.tasks t WHERE t.deleted_at IS NULL AND t.status = 'Completed' AND t.closed_at IS NULL AND t.actual_completion_date IS NULL`],
];

/** GET /reports/data-quality – what is missing in the master data, with the first 50 records of each. */
async function dataQuality() {
  const rows = await Promise.all(
    CHECKS.map(async ([key, label, query]) => {
      const [[{ count }], items] = await prisma.$transaction([
        prisma.$queryRaw`SELECT COUNT(*)::int AS count FROM (${query}) x`,
        prisma.$queryRaw`SELECT x.id, x.name FROM (${query}) x ORDER BY x.name LIMIT 50`,
      ]);
      return { key, label, count, items, drilldown: { count: `/reports/data-quality/${key}` } };
    })
  );
  return { issues_found: rows.filter((r) => r.count).length, rows };
}

/** GET /reports/data-quality/{key} – every record of one check. */
async function dataQualityRecords(user, q) {
  const check = CHECKS.find(([key]) => key === q.key);
  if (!check) throw ApiError.notFound('Check');
  const [, , source] = check;
  const [{ total }] = await prisma.$queryRaw`SELECT COUNT(*)::int AS total FROM (${source}) x`;
  const rows = await prisma.$queryRaw`SELECT r.id, r.name FROM (${source}) r ${f.orderBy(q, sql`r.name, r.id`)} ${f.limit(q)}`;
  return { key: q.key, total, rows };
}

module.exports = { dataQualityRecords, taskAgeing, blockers, submissionCompliance, effort, dataQuality };
