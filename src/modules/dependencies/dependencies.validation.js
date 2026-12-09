'use strict';

const { z, id, idParam } = require('../../middleware/validate');
const { paginationQuery } = require('../../utils/pagination');

const status = z.enum(['ASSIGNED', 'ACKNOWLEDGED', 'IN_PROGRESS', 'BLOCKED', 'COMPLETED', 'CANCELLED']);

module.exports = {
  status,
  create: {
    params: idParam,
    body: z.object({
      assigneeId: id,
      teamId: id.optional(),
      description: z.string().trim().min(3).max(10000),
      dueDate: z.coerce.date().optional().nullable(),
    }),
  },
  byId: { params: idParam },
  update: {
    params: idParam,
    body: z
      .object({
        assigneeId: id.optional(),
        description: z.string().trim().min(3).max(10000).optional(),
        dueDate: z.coerce.date().optional().nullable(),
      })
      .refine((v) => Object.keys(v).length > 0, 'At least one field is required'),
  },
  changeStatus: {
    params: idParam,
    body: z
      .object({ status, note: z.string().trim().max(5000).optional() })
      .refine((v) => v.status !== 'BLOCKED' || !!v.note, { message: 'A note is required when blocking', path: ['note'] }),
  },
  list: {
    query: z.object({
      ...paginationQuery,
      scope: z.enum(['assigned', 'team', 'requested', 'all']).default('assigned'),
      status: z
        .string()
        .transform((s) => s.split(',').map((x) => x.trim()).filter(Boolean))
        .pipe(z.array(status).min(1))
        .optional(),
      teamId: id.optional(),
      open: z.enum(['true', 'false']).optional(),
    }),
  },
};
