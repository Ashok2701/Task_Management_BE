'use strict';

const { z, id, idParam } = require('../../middleware/validate');
const { paginationQuery } = require('../../utils/pagination');

const priority = z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']);
const status = z.enum(['OPEN', 'IN_PROGRESS', 'ON_HOLD', 'BLOCKED', 'PENDING_VERIFICATION', 'COMPLETED', 'CANCELLED']);
const csvEnum = (e) =>
  z
    .string()
    .transform((s) => s.split(',').map((x) => x.trim()).filter(Boolean))
    .pipe(z.array(e).min(1));

const core = {
  title: z.string().trim().min(3).max(200),
  description: z.string().trim().min(1).max(20000),
  clientId: id.optional().nullable(),
  projectId: id.optional().nullable(),
  assignedToId: id.optional().nullable(),
  teamId: id.optional().nullable(),
  priority: priority.optional(),
  dueDate: z.coerce.date().optional().nullable(),
  notes: z.string().trim().max(20000).optional().nullable(),
  percentComplete: z.coerce.number().int().min(0).max(100).optional(),
};

module.exports = {
  status,
  priority,
  list: {
    query: z.object({
      ...paginationQuery,
      q: z.string().trim().max(200).optional(),
      status: csvEnum(status).optional(),
      priority: csvEnum(priority).optional(),
      clientId: id.optional(),
      projectId: id.optional(),
      teamId: id.optional(),
      assignedToId: id.optional(),
      createdById: id.optional(),
      view: z.enum(['all', 'assigned', 'created', 'team', 'dependencies']).default('all'),
      overdue: z.enum(['true', 'false']).optional(),
      dueFrom: z.coerce.date().optional(),
      dueTo: z.coerce.date().optional(),
      sort: z.enum(['createdAt', 'dueDate', 'priority', 'updatedAt', 'taskCode']).default('createdAt'),
      order: z.enum(['asc', 'desc']).default('desc'),
    }),
  },
  byId: { params: idParam },
  create: { body: z.object({ ...core, confirmDuplicate: z.boolean().optional().default(false) }) },
  checkDuplicates: {
    body: z.object({
      title: core.title,
      description: z.string().trim().max(20000).optional().default(''),
      clientId: id.optional().nullable(),
      projectId: id.optional().nullable(),
    }),
  },
  update: {
    params: idParam,
    body: z
      .object(core)
      .partial()
      .refine((v) => Object.keys(v).length > 0, 'At least one field is required'),
  },
  changeStatus: {
    params: idParam,
    body: z.object({ status, note: z.string().trim().max(5000).optional() }),
  },
  addUpdate: {
    params: idParam,
    body: z
      .object({
        type: z.enum(['COMMENT', 'PROGRESS', 'NOTE']).default('COMMENT'),
        message: z.string().trim().min(1).max(10000),
        percentComplete: z.coerce.number().int().min(0).max(100).optional(),
        hoursSpent: z.coerce.number().min(0).max(24).optional(),
      })
      .refine((v) => v.type !== 'PROGRESS' || v.percentComplete !== undefined, {
        message: 'percentComplete is required for PROGRESS updates',
        path: ['percentComplete'],
      }),
  },
  listUpdates: { params: idParam, query: z.object(paginationQuery) },
  assign: {
    params: idParam,
    body: z.object({
      assigneeId: id,
      role: z.enum(['OWNER', 'CONTRIBUTOR', 'REVIEWER']).default('OWNER'),
      note: z.string().trim().max(2000).optional(),
    }),
  },
  endAssignment: { params: z.object({ id, assignmentId: id }) },
};
