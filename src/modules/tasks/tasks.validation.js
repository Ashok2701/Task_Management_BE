'use strict';

const { z, id, idParam } = require('../../middleware/validate');
const { paginationQuery } = require('../../utils/pagination');
const { zEnum, zEnumList } = require('../../utils/enums');

const date = z.coerce.date();
const percent = z.coerce.number().min(0).max(100);

const core = {
  task_title: z.string().trim().min(3).max(300),
  task_description: z.string().trim().max(20000).optional().nullable(),
  task_category: zEnum('task_category').optional(),
  client_id: id.optional().nullable(),
  project_id: id.optional().nullable(),
  team_id: id.optional().nullable(),
  priority: zEnum('task_priority').optional(),
  task_date: date.optional(),
  due_date: date.optional().nullable(),
  dependency_available: z.boolean().optional(),
  percentage_completed: percent.optional(),
};
const datesOk = (v) => !v.due_date || !v.task_date || v.due_date >= v.task_date;
const datesMsg = { message: 'due_date must be on or after task_date', path: ['due_date'] };

module.exports = {
  list: {
    query: z.object({
      ...paginationQuery,
      q: z.string().trim().max(200).optional(),
      status: zEnumList('task_status').optional(),
      priority: zEnumList('task_priority').optional(),
      task_category: zEnumList('task_category').optional(),
      source: zEnum('work_source').optional(),
      client_id: id.optional(),
      project_id: id.optional(),
      team_id: id.optional(),
      assigned_to: id.optional(),
      created_by: id.optional(),
      is_blocked: z.enum(['true', 'false']).transform((v) => v === 'true').optional(),
      view: z.enum(['all', 'assigned', 'created', 'team', 'dependencies', 'verification']).default('all'),
      overdue: z.enum(['true', 'false']).optional(),
      due_from: date.optional(),
      due_to: date.optional(),
      task_date_from: date.optional(),
      task_date_to: date.optional(),
      sort: z.enum(['created_at', 'updated_at', 'due_date', 'task_date', 'priority', 'task_number']).default('created_at'),
      order: z.enum(['asc', 'desc']).default('desc'),
    }),
  },
  byId: { params: idParam },
  create: {
    body: z
      .object({
        ...core,
        assigned_to: id.optional().nullable(),
        assignment_note: z.string().trim().max(2000).optional(),
        status: z.enum(['Draft', 'New']).optional(),
        confirm_duplicate: z.boolean().optional().default(false),
      })
      .refine(datesOk, datesMsg),
  },
  checkDuplicates: {
    body: z.object({
      task_title: core.task_title,
      task_description: z.string().trim().max(20000).optional().default(''),
      client_id: id.optional().nullable(),
      project_id: id.optional().nullable(),
    }),
  },
  update: {
    params: idParam,
    body: z
      .object({ ...core, confirm_duplicate: z.boolean().optional() })
      .partial()
      .refine(datesOk, datesMsg)
      .refine((v) => Object.keys(v).filter((k) => k !== 'confirm_duplicate').length > 0, 'At least one field is required'),
  },
  changeStatus: {
    params: idParam,
    body: z.object({
      status: zEnum('task_status'),
      note: z.string().trim().max(4000).optional(),
      blocker_reason: z.string().trim().max(4000).optional(),
    }),
  },
  addUpdate: {
    params: idParam,
    body: z.object({
      update_text: z.string().trim().min(1).max(10000),
      progress_percentage: percent.optional(),
      hours_spent: z.coerce.number().min(0).max(24).optional(),
    }),
  },
  listUpdates: { params: idParam, query: z.object(paginationQuery) },
  assign: {
    params: idParam,
    body: z.object({
      employee_id: id,
      primary: z.boolean().default(true),
      note: z.string().trim().max(2000).optional(),
    }),
  },
  endAssignment: { params: z.object({ id, assignmentId: id }) },
};
