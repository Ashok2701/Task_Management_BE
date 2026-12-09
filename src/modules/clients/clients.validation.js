'use strict';

const { z, id, idParam } = require('../../middleware/validate');
const { paginationQuery } = require('../../utils/pagination');

const fields = {
  name: z.string().trim().min(2).max(150),
  code: z.string().trim().min(2).max(20).regex(/^[A-Za-z0-9_-]+$/).transform((s) => s.toUpperCase()),
  industry: z.string().trim().max(100).optional().nullable(),
  contactName: z.string().trim().max(120).optional().nullable(),
  contactEmail: z.email().optional().nullable(),
  contactPhone: z.string().trim().regex(/^\+?[0-9\s-]{6,20}$/).optional().nullable(),
  address: z.string().trim().max(500).optional().nullable(),
  notes: z.string().trim().max(5000).optional().nullable(),
  accountManagerId: id.optional().nullable(),
  status: z.enum(['ACTIVE', 'INACTIVE']).optional(),
};

module.exports = {
  list: {
    query: z.object({ ...paginationQuery, q: z.string().trim().max(100).optional(), status: fields.status }),
  },
  byId: { params: idParam },
  create: { body: z.object(fields) },
  update: {
    params: idParam,
    body: z.object(fields).partial().refine((v) => Object.keys(v).length > 0, 'At least one field is required'),
  },
};
