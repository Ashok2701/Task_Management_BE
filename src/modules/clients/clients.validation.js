'use strict';

const { z, idParam } = require('../../middleware/validate');
const { paginationQuery } = require('../../utils/pagination');

const fields = {
  client_name: z.string().trim().min(2).max(200),
  client_code: z.string().trim().min(1).max(50).regex(/^[A-Za-z0-9_-]+$/).transform((s) => s.toUpperCase()).optional().nullable(),
  primary_contact_name: z.string().trim().max(200).optional().nullable(),
  email: z.email().max(320).optional().nullable(),
  phone: z.string().trim().regex(/^\+?[0-9\s()-]{6,40}$/).optional().nullable(),
  address: z.string().trim().max(1000).optional().nullable(),
  notes: z.string().trim().max(5000).optional().nullable(),
  is_active: z.boolean().optional(),
};

module.exports = {
  list: {
    query: z.object({
      ...paginationQuery,
      q: z.string().trim().max(100).optional(),
      include_inactive: z.coerce.boolean().optional(),
    }),
  },
  byId: { params: idParam },
  create: { body: z.object(fields) },
  update: {
    params: idParam,
    body: z.object(fields).partial().refine((v) => Object.keys(v).length > 0, 'At least one field is required'),
  },
};
