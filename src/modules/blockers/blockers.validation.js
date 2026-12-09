'use strict';

const { z, id, idParam } = require('../../middleware/validate');
const { paginationQuery } = require('../../utils/pagination');

const severity = z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']);

module.exports = {
  create: {
    params: idParam,
    body: z.object({
      title: z.string().trim().min(3).max(200),
      description: z.string().trim().max(10000).optional(),
      severity: severity.default('MEDIUM'),
      ownerId: id.optional().nullable(),
      dependencyId: id.optional().nullable(),
    }),
  },
  resolve: { params: idParam, body: z.object({ resolution: z.string().trim().min(1).max(5000) }) },
  byId: { params: idParam },
  list: {
    query: z.object({
      ...paginationQuery,
      status: z.enum(['OPEN', 'RESOLVED']).optional(),
      severity: severity.optional(),
      teamId: id.optional(),
      clientId: id.optional(),
    }),
  },
};
