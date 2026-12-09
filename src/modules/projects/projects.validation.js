'use strict';

const { z, id, idParam } = require('../../middleware/validate');
const { paginationQuery } = require('../../utils/pagination');

const status = z.enum(['PLANNED', 'ACTIVE', 'ON_HOLD', 'COMPLETED', 'CANCELLED']);
const fields = {
  code: z.string().trim().min(2).max(30).regex(/^[A-Za-z0-9_-]+$/).transform((s) => s.toUpperCase()),
  name: z.string().trim().min(2).max(150),
  description: z.string().trim().max(5000).optional().nullable(),
  clientId: id,
  ownerId: id.optional().nullable(),
  teamIds: z.array(id).max(50).optional(),
  status: status.optional(),
  startDate: z.coerce.date().optional().nullable(),
  endDate: z.coerce.date().optional().nullable(),
};
const datesOk = (v) => !v.startDate || !v.endDate || v.endDate >= v.startDate;

module.exports = {
  list: {
    query: z.object({
      ...paginationQuery,
      q: z.string().trim().max(100).optional(),
      clientId: id.optional(),
      teamId: id.optional(),
      status: status.optional(),
    }),
  },
  byId: { params: idParam },
  create: { body: z.object(fields).refine(datesOk, { message: 'endDate must be after startDate', path: ['endDate'] }) },
  update: {
    params: idParam,
    body: z
      .object(fields)
      .partial()
      .refine(datesOk, { message: 'endDate must be after startDate', path: ['endDate'] })
      .refine((v) => Object.keys(v).length > 0, 'At least one field is required'),
  },
};
