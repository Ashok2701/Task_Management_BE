'use strict';

const { z, id, idParam } = require('../../middleware/validate');
const { paginationQuery } = require('../../utils/pagination');
const { zEnum, zEnumList } = require('../../utils/enums');

const dayOrTime = z.union([z.iso.date(), z.iso.datetime({ offset: true })]);

module.exports = {
  create: {
    params: idParam,
    body: z
      .object({
        dependency_team_id: id.optional(),
        allocated_employee_id: id.optional(),
        dependency_description: z.string().trim().min(3).max(10000),
        reason: z.string().trim().max(4000).optional().nullable(),
        due_date: z.coerce.date().optional().nullable(),
      })
      .refine((v) => v.dependency_team_id || v.allocated_employee_id, {
        message: 'Give dependency_team_id, allocated_employee_id or both',
        path: ['dependency_team_id'],
      }),
  },
  byId: { params: idParam },
  accept: { params: idParam, body: z.object({ allocated_employee_id: id.optional() }).optional().default({}) },
  update: {
    params: idParam,
    body: z
      .object({
        allocated_employee_id: id.optional(),
        dependency_team_id: id.optional(),
        dependency_description: z.string().trim().min(3).max(10000).optional(),
        reason: z.string().trim().max(4000).optional().nullable(),
        due_date: z.coerce.date().optional().nullable(),
      })
      .refine((v) => Object.keys(v).length > 0, 'At least one field is required'),
  },
  changeStatus: {
    params: idParam,
    body: z
      .object({ status: zEnum('dependency_status'), note: z.string().trim().max(5000).optional() })
      .refine((v) => v.status !== 'Blocked' || !!v.note, { message: 'A note is required when blocking', path: ['note'] }),
  },
  list: {
    query: z.object({
      ...paginationQuery,
      scope: z.enum(['assigned', 'team', 'requested', 'all']).default('assigned'),
      status: zEnumList('dependency_status').optional(),
      team_id: id.optional(),
      open: z.enum(['true', 'false']).optional(),
      overdue: z.enum(['true', 'false']).optional(),
      awaiting_allocation: z.enum(['true', 'false']).optional(),
      department_id: id.optional(), // of the receiving team
      allocated_employee_id: id.optional().describe('The employee the dependency is allocated to, not the owner of the main task.'),
      client_id: id.optional(), // client, project and priority are those of the main task
      project_id: id.optional(),
      priority: zEnumList('task_priority').optional(),
      created_from: dayOrTime.optional(),
      created_to: dayOrTime.optional(),
      sort: z.enum(['due_date', 'created_at', 'status', 'team', 'employee', 'task_number', 'completed_at']).default('due_date'),
      order: z.enum(['asc', 'desc']).default('asc'),
    }),
  },
};
