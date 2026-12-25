'use strict';

const { z, id, idParam } = require('../../middleware/validate');
const { paginationQuery } = require('../../utils/pagination');
const { zEnumList } = require('../../utils/enums');

const day = z.iso.date({ message: 'Use YYYY-MM-DD' });
const percent = z.coerce.number().min(0).max(100);
const hours = z.coerce.number().min(0).max(24);
const note = z.string().trim().max(4000);
const text = z.string().trim().min(1).max(10000);

// Planning of the task itself, updated along with the entry
const planning = {
  remaining_hours: z.coerce.number().min(0).max(10000).optional().nullable(),
  expected_completion_date: z.coerce.date().optional().nullable(),
};

/** Fields of one work entry, shared by POST /tasks/:id/updates and POST /submissions. */
const entry = {
  update_text: text,
  progress_percentage: percent.optional().nullable(),
  hours_spent: hours.optional().nullable(),
  blockers: note.optional().nullable(),
  next_action: note.optional().nullable(),
  client_entry_id: id.optional(),
  ...planning,
};

const updateParams = z.object({ id, updateId: id });
const flag = z.enum(['true', 'false']).transform((v) => v === 'true').optional();
const filters = {
  view: z.enum(['all', 'reporting']).optional(), // reporting: only the teams the person reports on, not their own work elsewhere
  employee_id: id.optional().describe('The employee who logged the work, whoever owns the task.'),
  team_id: id.optional(),
  department_id: id.optional(),
  task_id: id.optional(),
  client_id: id.optional(),
  project_id: id.optional(),
  status: zEnumList('task_status').optional(), // status and priority of the task
  priority: zEnumList('task_priority').optional(),
  format: z.enum(['json', 'csv']).default('json'),
};
const range = (v) => v.to >= v.from && (Date.parse(v.to) - Date.parse(v.from)) / 86400000 <= 366;

module.exports = {
  entry,
  day,
  add: { params: idParam, body: z.object({ ...entry, work_date: day.optional() }) },
  listForTask: {
    params: idParam,
    query: z.object({ ...paginationQuery, work_logs_only: z.enum(['true', 'false']).transform((v) => v === 'true').optional() }),
  },
  correct: {
    params: updateParams,
    body: z
      .object({
        update_text: text.optional(),
        progress_percentage: percent.optional().nullable(),
        hours_spent: hours.optional().nullable(),
        blockers: note.optional().nullable(),
        next_action: note.optional().nullable(),
        work_date: day.optional(),
        correction_reason: z.string().trim().max(1000).optional(),
      })
      .refine((v) => Object.keys(v).some((k) => k !== 'correction_reason'), 'At least one field is required'),
  },
  voidEntry: { params: updateParams, query: z.object({ reason: z.string().trim().max(1000).optional() }) },
  corrections: { params: updateParams },
  list: {
    query: z.object({
      ...paginationQuery,
      ...filters,
      no_client: flag,
      no_project: flag,
      no_team: flag, // the employee has no team
      sort: z.enum(['work_date', 'hours_spent', 'created_at', 'employee', 'task_number', 'client', 'project']).default('work_date'),
      order: z.enum(['asc', 'desc']).default('desc'),
      from: day.optional(),
      to: day.optional(),
      has_blockers: z.enum(['true']).transform(() => true).optional(),
    }),
  },
  summary: {
    query: z
      .object({
        ...paginationQuery,
        from: day,
        to: day,
        group_by: z.enum(['employee', 'team', 'task', 'client', 'project', 'date']).default('employee'),
        ...filters,
        sort: z.enum(['label', 'hours', 'entries', 'entries_without_hours', 'tasks', 'employees', 'days']).optional(),
        order: z.enum(['asc', 'desc']).default('asc'),
      })
      .refine(range, 'Pick a range of at most 366 days, with "to" on or after "from"'),
  },
};
