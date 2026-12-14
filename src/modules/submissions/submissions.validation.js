'use strict';

const { z, id, idParam } = require('../../middleware/validate');
const { paginationQuery } = require('../../utils/pagination');

const dateOnly = z.iso.date({ message: 'Use YYYY-MM-DD' });
const text = z.string().trim().max(20000).optional().nullable();

const taskUpdate = z.object({
  task_id: id,
  update_text: z.string().trim().min(1).max(10000),
  progress_percentage: z.coerce.number().min(0).max(100).optional(),
  hours_spent: z.coerce.number().min(0).max(24).optional(),
});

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
        // optional structured per-task updates, written to task_updates in the same call
        task_updates: z.array(taskUpdate).max(50).optional(),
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
      employee_id: id.optional(),
      team_id: id.optional(),
      from: dateOnly.optional(),
      to: dateOnly.optional(),
    }),
  },
  byId: { params: idParam },
  missing: { query: z.object({ date: dateOnly.optional(), team_id: id.optional() }) },
};
