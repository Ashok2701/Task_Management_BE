'use strict';

/**
 * What the reports have in common: filters, the requesting person's scope, sorting, and links from a
 * count to the records behind it. Aliases in SQL: t = tasks, e = employees. Every value is bound.
 */
const { Prisma } = require('@prisma/client');
const { reportableTeams, uuidList } = require('./reports.scope');
const { label } = require('../../utils/enums');
const { hasPermission, PERMISSIONS: P } = require('../../config/permissions');
const { businessDate, dayStart, dayEnd } = require('../../utils/dates');

const { sql } = Prisma;
const and = (conds) => (conds.length ? Prisma.join(conds, ' AND ') : sql`TRUE`);
const teamsOf = (departmentId) => sql`SELECT x.team_id FROM tema_nexus.teams x WHERE x.department_id = ${departmentId}::uuid`;
const assignee = (q) => q.employee_id || q.assigned_to;

/** Tasks of the teams the person may report on, narrowed by team_id and department_id. */
function taskScope(user, q) {
  const teams = reportableTeams(user, q.team_id);
  const conds = [];
  if (teams) conds.push(sql`t.team_id IN (${uuidList(teams)})`);
  if (q.department_id) conds.push(sql`t.team_id IN (${teamsOf(q.department_id)})`);
  return conds;
}

/** Employees of those teams. Somebody without a team belongs to the department on their own record. */
function employeeScope(user, q) {
  const teams = reportableTeams(user, q.team_id);
  const conds = [];
  if (teams) conds.push(sql`e.team_id IN (${uuidList(teams)})`);
  if (q.department_id) conds.push(sql`(e.team_id IN (${teamsOf(q.department_id)}) OR (e.team_id IS NULL AND e.department_id = ${q.department_id}::uuid))`);
  return conds;
}

/** client_id, project_id, status and priority of the task. */
function taskAttributes(q) {
  const conds = [];
  if (q.client_id) conds.push(sql`t.client_id = ${q.client_id}::uuid`);
  if (q.project_id) conds.push(sql`t.project_id = ${q.project_id}::uuid`);
  if (q.status) conds.push(sql`t.status::text IN (${Prisma.join(q.status.map(label))})`);
  if (q.priority) conds.push(sql`t.priority::text IN (${Prisma.join(q.priority)})`);
  return conds;
}

/** Everything that narrows a list of tasks, except the period. */
const taskConds = (user, q) => [
  sql`t.deleted_at IS NULL`,
  ...taskScope(user, q),
  ...taskAttributes(q),
  ...(assignee(q) ? [sql`t.assigned_to = ${assignee(q)}::uuid`] : []),
];

const between = (column, q) => [
  ...(q.from ? [sql`${column} >= ${q.from}`] : []),
  ...(q.to ? [sql`${column} <= ${q.to}`] : []),
];
const createdIn = (q) => between(sql`t.created_at`, q);

/** The last 30 days unless a period is given. */
const period = (q) => ({ from: q.from || dayStart(businessDate(new Date(Date.now() - 30 * 86400000))), to: q.to || dayEnd(businessDate()) });

/**
 * Prisma `where` parts on employees: team, department, employee, and people who have a task of the
 * client or project, or logged work on one in the period.
 */
function employeeFilters(q, days) {
  const out = [];
  if (q.team_id) out.push({ team_id: q.team_id });
  if (q.employee_id) out.push({ employee_id: q.employee_id });
  if (q.department_id) out.push({ OR: [{ team: { department_id: q.department_id } }, { team_id: null, department_id: q.department_id }] });
  if (q.client_id || q.project_id) {
    const task = { deleted_at: null, ...(q.client_id && { client_id: q.client_id }), ...(q.project_id && { project_id: q.project_id }) };
    out.push({ OR: [{ tasks_assigned: { some: task } }, { task_updates: { some: { entry_type: 'WorkLog', deleted_at: null, task, ...(days && { work_date: days }) } } }] });
  }
  return out;
}

// ───────────────────────── sorting ─────────────────────────

const PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];
const plain = (column, v) => {
  if (v == null) return null;
  if (column === 'priority') return PRIORITIES.indexOf(v);
  if (typeof v === 'object' && typeof v.toNumber === 'function') return v.toNumber();
  return v;
};

/** Sorts all rows of a report by q.sort. Empty values come last; equal rows keep the usual order. */
function sortRows(rows, q) {
  if (!q.sort) return rows;
  const dir = q.order === 'desc' ? -1 : 1;
  return rows
    .map((row) => ({ row, v: plain(q.sort, row[q.sort]) }))
    .sort((a, b) => {
      if (a.v === null || b.v === null) return (a.v === null) - (b.v === null);
      if (typeof a.v === 'string') return dir * a.v.localeCompare(b.v);
      return dir * ((a.v > b.v) - (a.v < b.v));
    })
    .map((x) => x.row);
}

/** ORDER BY for reports that page in the database. q.sort comes from the list of columns in reports.validation. */
function orderBy(q, usual) {
  if (!q.sort) return sql`ORDER BY ${usual}`;
  // statuses alphabetically, as in the reports sorted by sortRows()
  const column = q.sort === 'priority' ? sql`array_position(${PRIORITIES}::text[], r.priority)` : Prisma.raw(`r."${q.sort}"${['previous_status', 'new_status'].includes(q.sort) ? '::text' : ''}`);
  return sql`ORDER BY ${column} ${q.order === 'desc' ? sql`DESC` : sql`ASC`} NULLS LAST, ${usual}`;
}
const limit = (q) => (q.page ? sql`LIMIT ${q.pageSize} OFFSET ${(q.page - 1) * q.pageSize}` : Prisma.empty);

// ───────────────────────── links to the records behind a count ─────────────────────────

const query = (params) => new URLSearchParams(Object.entries(params).filter(([, v]) => v != null && v !== '').map(([k, v]) => [k, Array.isArray(v) ? v.join(',') : v])).toString();
const link = (path, params) => `${path}?${query(params)}`;

// A whole day is written as a date, so that the link stays readable
const since = (d) => d && (+dayStart(businessDate(d)) === +d ? businessDate(d) : d.toISOString());
const until = (d) => d && (+dayEnd(businessDate(d)) === +d ? businessDate(d) : d.toISOString());

/** The report's filters as parameters of GET /tasks, GET /dependencies and the other lists. */
function listParams(user, q) {
  return {
    // lists also show a Team Lead what they take part in elsewhere; a report covers only their teams
    ...(hasPermission(user.role, P.REPORT_ORG) ? {} : { view: 'reporting' }),
    team_id: q.team_id, department_id: q.department_id, client_id: q.client_id, project_id: q.project_id, status: q.status, priority: q.priority,
  };
}
const taskParams = (user, q) => ({ ...listParams(user, q), assigned_to: assignee(q) });

/** The parameters of GET /tasks for one group of a report. */
const GROUP_PARAMS = {
  team: (k) => (k ? { team_id: k } : { no_team: true }),
  client: (k) => (k ? { client_id: k } : { no_client: true }),
  project: (k) => (k ? { project_id: k } : { no_project: true }),
  assignee: (k) => (k ? { assigned_to: k } : { unassigned: true }),
  status: (k) => ({ status: k }),
  priority: (k) => ({ priority: k }),
  category: (k) => ({ task_category: k }),
  source: (k) => ({ source: k }),
};

module.exports = {
  and, taskScope, employeeScope, taskAttributes, taskConds, createdIn, between, period, employeeFilters, assignee,
  sortRows, orderBy, limit, link, since, until, listParams, taskParams, GROUP_PARAMS,
};
