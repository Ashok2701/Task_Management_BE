'use strict';

const { z, id, idParam } = require('../../middleware/validate');
const { paginationQuery } = require('../../utils/pagination');

const day = z.iso.date({ message: 'Use YYYY-MM-DD' });
const TYPES = ['daily_update', 'overdue_tasks', 'blocked_tasks', 'pending_verification', 'open_dependencies', 'task', 'dependency', 'custom'];
const needs = (type, field) => [(v) => v.type !== type || !!v[field], { message: `${field} is required for this type`, path: [field] }];

module.exports = {
  send: {
    body: z
      .object({
        type: z.enum(TYPES),
        // Leave both out to reach every team you may see
        team_id: id.optional(),
        employee_ids: z.array(id).min(1).max(500).optional(),
        task_id: id.optional(),
        dependency_id: id.optional(),
        date: day.optional(), // daily_update only: the day that is missing (default today)
        message: z.string().trim().min(1).max(1000).optional(),
        dry_run: z.boolean().optional(), // preview who would be reminded
      })
      .refine(...needs('task', 'task_id'))
      .refine(...needs('dependency', 'dependency_id'))
      .refine(...needs('custom', 'message')),
  },
  list: { query: z.object({ ...paginationQuery, type: z.string().max(40).optional(), employee_id: id.optional(), from: day.optional(), to: day.optional() }) },
  escalate: { params: idParam, body: z.object({ reason: z.string().trim().min(3).max(2000) }) },
};
