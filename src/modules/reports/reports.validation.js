'use strict';

const { z, id } = require('../../middleware/validate');
const { zEnumList, PROJECT_STATUS } = require('../../utils/enums');
const { dayStart, dayEnd } = require('../../utils/dates');

// A plain date means the whole day in the business time zone; an exact time is taken as it is
const instant = (ofDay) => z.preprocess((v) => (/^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v)) ? ofDay(v) : v), z.coerce.date().optional());
const range = { from: instant(dayStart), to: instant(dayEnd) };
const dayRange = { from: z.iso.date(), to: z.iso.date() };
const days = (v) => (Date.parse(v.to) - Date.parse(v.from)) / 86400000;
const inOrder = [(v) => !v.from || !v.to || v.to >= v.from, { message: '"to" must be on or after "from"', path: ['to'] }];

// ───────────────────────── filters ─────────────────────────

const place = { team_id: id.optional(), department_id: id.optional() };
/**
 * Which employee a report means. employee_id is known by every report about people or tasks. On task
 * reports assigned_to is only another name for it, kept for earlier callers. The text goes to openapi.json.
 */
const person = (who) => ({ ...place, employee_id: id.optional().describe(who) });
const assignee = (who) => ({
  ...person(who),
  assigned_to: id.optional().describe('Same filter as employee_id, under its earlier name: the result is identical. Use employee_id. If both are sent, employee_id is used and assigned_to is ignored.'),
});
const OWNER = 'The employee who owns the task now (tasks.assigned_to). Contributors, the creator and the reviewer do not count.';
const REPORTER = 'The employee who has to submit the daily report. It has nothing to do with who owns the tasks worked on.';
const work = { client_id: id.optional(), project_id: id.optional() };
const priority = { priority: zEnumList('task_priority').optional() };
const status = { status: zEnumList('task_status').optional() };
const taskFilters = (who = OWNER) => ({ ...assignee(who), ...work, ...status, ...priority });

// ───────────────────────── columns a report can be sorted by ─────────────────────────

const COUNTS = ['total_tasks', 'completed_tasks', 'open_tasks', 'in_progress_tasks', 'blocked_tasks', 'overdue_tasks'];
/** By report name (see reports.controller). Also the header of an empty CSV file. */
const SORT_COLUMNS = {
  'task-report': ['label', 'created', 'completed', 'open', 'blocked', 'overdue', 'completed_on_time', 'avg_cycle_days'],
  'dependency-report': ['team', 'received', 'completed', 'open', 'blocked', 'awaiting_allocation', 'overdue', 'avg_hours_to_complete'],
  'submission-report': ['employee_name', 'team', 'days_submitted', 'days_in_range', 'last_submission_date', 'hours_logged', 'expected_days', 'days_missing', 'pending_today', 'days_on_leave', 'days_exempt'],
  'daily-updates': ['submission_date', 'submitted_at', 'employee_name', 'team_name', 'hours_logged', 'tasks_updated'],
  'employee-summary': ['employee_name', 'email', 'team_name', ...COUNTS],
  'task-history': ['task_number', 'task_title', 'created_by_name', 'created_at', 'closed_by_name', 'closed_at', 'previous_status', 'new_status', 'changed_by_name', 'changed_at'],
  'activity-trends': ['date', 'tasks_created', 'tasks_completed', 'daily_submissions', 'task_updates', 'hours_logged'],
  workload: ['employee_name', 'team_name', 'open_tasks', 'remaining_effort_hours', 'remaining_effort_days', 'estimated_open_tasks', 'unestimated_open_tasks', 'next_expected_completion', 'hours_logged_last_7_days', 'overdue_open_tasks'],
  'task-ageing': ['task_number', 'task_title', 'status', 'priority', 'client_name', 'project_name', 'team_name', 'assignee_name', 'created_at', 'due_date', 'percentage_completed', 'age_days', 'days_in_status', 'days_since_last_work', 'overdue_days'],
  blockers: ['kind', 'task_number', 'task_title', 'description', 'client_name', 'waiting_on_team', 'waiting_on_employee', 'status', 'due_date', 'since', 'days_open', 'overdue_days'],
  'submission-compliance': ['employee_name', 'team_name', 'expected_days', 'submitted', 'late', 'missing', 'pending_today', 'on_leave', 'holidays', 'exempt', 'hours_logged', 'last_submission_date', 'compliance_percent', 'on_time_percent'],
  effort: ['label', 'tasks', 'tasks_without_estimate', 'estimated_hours', 'actual_hours', 'hours_in_period', 'remaining_hours', 'forecast_variance_hours'],
  'data-quality': ['key', 'label', 'count'],
  'data-quality-records': ['name'],
  'client-summary': ['client_name', ...COUNTS],
  'project-progress': ['project_code', 'project_name', 'project_status', 'client_name', ...COUNTS, 'average_completion_percent'],
};

/** Paging, sorting and format of a report. Without `page` all rows are returned. */
const output = (name) => ({
  sort: z.enum(SORT_COLUMNS[name]).optional(),
  order: z.enum(['asc', 'desc']).default('asc'),
  format: z.enum(['json', 'csv']).default('json'),
  page: z.coerce.number().int().min(1).optional(),
  pageSize: z.coerce.number().int().min(1).max(200).default(50),
});

module.exports = {
  SORT_COLUMNS,
  team: { query: z.object({ team_id: id.optional() }) },
  department: { query: z.object({ department_id: id.optional() }) },
  taskReport: {
    query: z
      .object({
        ...range,
        group_by: z.enum(['team', 'client', 'project', 'assignee', 'status', 'priority', 'category', 'source']).default('team'),
        ...taskFilters(),
        ...output('task-report'),
      })
      .refine(...inOrder),
  },
  dependencyReport: {
    query: z.object({ ...range, ...assignee('The employee the dependency is allocated to (allocated_employee_id): the person who does the work asked for, not the owner of the main task. A dependency not yet allocated matches nobody.'), ...work, ...priority, status: zEnumList('dependency_status').optional(), ...output('dependency-report') }).refine(...inOrder),
  },
  submissionReport: { query: z.object({ ...dayRange, ...person(REPORTER), ...work, ...output('submission-report') }) },
  dailyUpdates: { query: z.object({ ...dayRange, ...person('The employee who submitted the daily report.'), ...work, ...output('daily-updates') }) },
  employeeSummary: { query: z.object({ ...range, ...taskFilters('The employee the row is about. Counts the tasks this person owns now (tasks.assigned_to), not those they only contribute to.'), ...output('employee-summary') }).refine(...inOrder) },
  taskHistory: { query: z.object({ ...range, ...taskFilters('The employee who owns the task now (tasks.assigned_to). Not the person who made the change; that is changed_by_name in the row.'), ...output('task-history') }).refine(...inOrder) },
  clientSummary: { query: z.object({ ...range, ...taskFilters(), ...output('client-summary') }).refine(...inOrder) },
  projectProgress: {
    query: z.object({ ...range, ...taskFilters(), project_status: z.enum(PROJECT_STATUS).optional(), ...output('project-progress') }).refine(...inOrder),
  },
  dataQuality: { query: z.object(output('data-quality')) },
  dataQualityRecords: { params: z.object({ key: z.string().max(60) }), query: z.object(output('data-quality-records')) },
  taskAgeing: {
    query: z
      .object({
        ...range, ...taskFilters(),
        min_age_days: z.coerce.number().int().min(0).max(10000).optional(),
        max_age_days: z.coerce.number().int().min(0).max(10000).optional(),
        ...output('task-ageing'),
      })
      .refine(...inOrder),
  },
  blockers: {
    query: z.object({ ...range, ...assignee('The employee it waits for: the owner of a blocked task, the person a dependency is allocated to, or the person an issue is assigned to.'), ...work, ...priority, kind: z.enum(['task', 'dependency', 'issue']).optional(), ...output('blockers') }).refine(...inOrder),
  },
  submissionCompliance: {
    query: z.object({ ...dayRange, ...person(REPORTER), ...work, ...output('submission-compliance') }).refine((v) => days(v) <= 92, 'Pick a range of at most 92 days'),
  },
  effort: {
    query: z
      .object({
        from: z.iso.date().optional(), // tasks worked on in this period
        to: z.iso.date().optional(),
        ...taskFilters('The employee who owns the task now (tasks.assigned_to). The hours are those of the whole task, by everybody who worked on it. For the hours one person logged use GET /work-logs/summary with employee_id.'),
        group_by: z.enum(['task', 'client', 'project', 'team', 'assignee']).default('project'),
        bucket: z.enum(['all', 'open', 'completed']).default('all'),
        ...output('effort'),
      })
      .refine(...inOrder),
  },
  trends: {
    query: z
      .object({ from: z.iso.date().optional(), to: z.iso.date().optional(), ...person('One employee, by column: tasks_created and tasks_completed are tasks this person owns now; daily_submissions, task_updates and hours_logged are what this person submitted and logged, on any task.'), ...work, ...priority, ...output('activity-trends') })
      .refine((v) => !v.from || !v.to || days(v) <= 366, 'Pick a range of at most 366 days'),
  },
  workload: { query: z.object({ ...range, ...assignee('The employee the row is about: the open tasks this person owns now (tasks.assigned_to), and the hours they logged themselves in the last 7 days.'), ...work, ...priority, ...output('workload') }).refine(...inOrder) },
  clientStandup: { query: z.object({ date: z.iso.date().optional(), ...taskFilters() }) },
};
