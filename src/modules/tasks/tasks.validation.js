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
  reviewer_id: id.optional().nullable(),
  priority: zEnum('task_priority').optional(),
  task_date: date.optional(),
  due_date: date.optional().nullable(),
  dependency_available: z.boolean().optional(),
  percentage_completed: percent.optional(),
};
const hours = z.coerce.number().min(0).max(10000);
// Planning (db/007_task_planning.sql): estimate, remaining effort, expected completion, next activity
const planning = {
  estimated_hours: hours.optional().nullable(),
  remaining_hours: hours.optional().nullable(),
  expected_completion_date: date.optional().nullable(),
  next_action: z.string().trim().max(4000).optional().nullable(),
};
const dayOrTime = z.union([z.iso.date(), z.iso.datetime({ offset: true })]);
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
      assigned_to: id.optional().describe('The employee who owns the task now. Contributors do not count. This list has no employee_id parameter; the drilldown links of the reports use assigned_to here.'),
      created_by: id.optional(),
      reviewer_id: id.optional(),
      is_blocked: z.enum(['true', 'false']).transform((v) => v === 'true').optional(),
      // dashboard drill-down: same definitions as the dashboard counts (see BUCKETS in tasks.service)
      bucket: z.enum(['all', 'open', 'completed', 'in_progress', 'new', 'on_hold', 'blocked', 'open_blocked', 'overdue', 'pending_verification', 'active']).optional(),
      department_id: id.optional(),
      no_team: z.enum(['true', 'false']).transform((v) => v === 'true').optional(),
      no_client: z.enum(['true', 'false']).transform((v) => v === 'true').optional(),
      no_project: z.enum(['true', 'false']).transform((v) => v === 'true').optional(),
      unassigned: z.enum(['true', 'false']).transform((v) => v === 'true').optional(),
      no_estimate: z.enum(['true', 'false']).transform((v) => v === 'true').optional(), // no estimated hours
      no_effort: z.enum(['true', 'false']).transform((v) => v === 'true').optional(), // neither estimated nor remaining hours
      worked_from: z.iso.date().optional(), // tasks with work logged in this period
      worked_to: z.iso.date().optional(),
      view: z.enum(['all', 'assigned', 'created', 'team', 'dependencies', 'verification', 'team_open', 'team_unassigned', 'claimable', 'incoming_dependencies', 'reporting']).default('all'),
      overdue: z.enum(['true', 'false']).optional(),
      due_from: date.optional(),
      due_to: date.optional(),
      task_date_from: date.optional(),
      task_date_to: date.optional(),
      created_from: dayOrTime.optional(),
      created_to: dayOrTime.optional(),
      completed_from: dayOrTime.optional(),
      completed_to: dayOrTime.optional(),
      include_permissions: z.enum(['true', 'false']).transform((v) => v === 'true').optional(),
      sort: z.enum(['created_at', 'updated_at', 'due_date', 'task_date', 'priority', 'task_number', 'closed_at', 'task_title', 'status', 'percentage_completed', 'assignee', 'team', 'client', 'project']).default('created_at'),
      order: z.enum(['asc', 'desc']).default('desc'),
    }),
  },
  byId: { params: idParam },
  create: {
    body: z
      .object({
        ...core,
        ...planning,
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
      .object({ ...core, ...planning, confirm_duplicate: z.boolean().optional(), transfer_reason: z.string().trim().min(3).max(4000).optional() })
      .partial()
      .refine(datesOk, datesMsg)
      .refine((v) => Object.keys(v).filter((k) => !['confirm_duplicate', 'transfer_reason'].includes(k)).length > 0, 'At least one field is required'),
  },
  changeStatus: {
    params: idParam,
    body: z.object({
      status: zEnum('task_status'),
      note: z.string().trim().max(4000).optional(),
      blocker_reason: z.string().trim().max(4000).optional(),
    }),
  },
  planning: {
    params: idParam,
    body: z.object(planning).refine((v) => Object.keys(v).length > 0, 'At least one field is required'),
  },
  transfer: {
    params: idParam,
    body: z.object({
      team_id: id,
      reason: z.string().trim().min(3).max(4000),
      assigned_to: id.optional().nullable(),
      keep_previous_owner: z.boolean().optional().default(false),
    }),
  },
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
