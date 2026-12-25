'use strict';

const { z, id, idParam } = require('../../middleware/validate');
const { paginationQuery } = require('../../utils/pagination');

const { entry, day: dateOnly } = require('../worklogs/worklogs.validation');
const { zEnumList } = require('../../utils/enums');
const { STATUSES } = require('./compliance.service');

const text = z.string().trim().max(20000).optional().nullable();

// Same fields as POST /tasks/:id/updates; the day is the submission's date
const taskUpdate = z.object({
  task_id: id,
  task_update_id: id.optional(), // an entry already saved for this day
  ...entry,
});

const view = z.enum(['all', 'reporting']).optional(); // reporting: only the teams the person reports on
const filters = { employee_id: id.optional().describe('The employee who submits the daily report, not the owner of the tasks worked on.'), team_id: id.optional(), department_id: id.optional(), client_id: id.optional(), project_id: id.optional() };

module.exports = {
  upsert: {
    body: z
      .object({
        submission_date: dateOnly.optional(),
        completed_work: text,
        work_in_progress: text,
        new_tasks: text,
        blockers: text,
        dependencies: text,
        plan_for_tomorrow: text,
        // The day's work entries, saved to task_updates in the same call. Leave out to change only the summary.
        task_updates: z.array(taskUpdate).max(50).optional(),
        // replace (default): the list is the complete set for this submission; append: only add what is new.
        // An empty list only clears the entries when replace is sent explicitly: forms often send [] by default.
        task_updates_mode: z.enum(['replace', 'append']).optional(),
      })
      .refine(
        (v) => ['completed_work', 'work_in_progress', 'new_tasks', 'blockers', 'dependencies', 'plan_for_tomorrow'].some((k) => v[k]?.trim()),
        'Fill in at least one section of the daily submission'
      )
      .refine((v) => (v.task_updates || []).reduce((s, u) => s + (u.hours_spent || 0), 0) <= 24, {
        message: 'Total hours cannot exceed 24',
        path: ['task_updates'],
      }),
  },
  list: {
    query: z.object({
      ...paginationQuery,
      view,
      ...filters, // client, project and priority: days with work on such a task
      priority: zEnumList('task_priority').optional(),
      from: dateOnly.optional(),
      to: dateOnly.optional(),
    }),
  },
  byId: { params: idParam },
  day: { query: z.object({ date: dateOnly.optional(), employee_id: id.optional().describe('The employee whose day is shown. Default: yourself.') }) },
  status: {
    query: z
      .object({
        ...paginationQuery,
        from: dateOnly.optional(),
        to: dateOnly.optional(),
        view,
        ...filters, // client and project: people with a task or work for them
        sort: z.enum(['date', 'employee_name', 'team_name', 'status', 'submitted_at', 'hours_logged', 'entry_count', 'tasks_worked']).optional(),
        order: z.enum(['asc', 'desc']).default('asc'),
        format: z.enum(['json', 'csv']).default('json'),
        status: z.string().transform((s) => s.split(',').map((x) => x.trim())).pipe(z.array(z.enum(STATUSES)).min(1)).optional(),
      })
      // the reports link here for one person, also over a longer period
      .refine((x) => !x.from || !x.to || (Date.parse(x.to) - Date.parse(x.from)) / 86400000 <= (x.employee_id ? 3660 : 92), 'Pick a range of at most 92 days, or one employee'),
  },
  missing: { query: z.object({ date: dateOnly.optional(), team_id: id.optional(), department_id: id.optional(), employee_id: filters.employee_id }) },
};
