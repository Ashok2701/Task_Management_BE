'use strict';

const { z, id, idParam } = require('../../middleware/validate');
const { paginationQuery } = require('../../utils/pagination');

const dateOnly = z.iso.date({ message: 'Use YYYY-MM-DD' });
const item = z.object({
  taskId: id.optional().nullable(),
  description: z.string().trim().min(1).max(2000),
  hours: z.coerce.number().min(0).max(24),
  percentComplete: z.coerce.number().int().min(0).max(100).optional(),
});

module.exports = {
  upsert: {
    body: z
      .object({
        workDate: dateOnly,
        summary: z.string().trim().min(1).max(10000),
        items: z.array(item).min(1).max(50),
      })
      .refine((v) => v.items.reduce((s, i) => s + i.hours, 0) <= 24, {
        message: 'Total hours cannot exceed 24',
        path: ['items'],
      }),
  },
  list: {
    query: z.object({
      ...paginationQuery,
      userId: id.optional(),
      teamId: id.optional(),
      from: dateOnly.optional(),
      to: dateOnly.optional(),
      status: z.enum(['SUBMITTED', 'REVIEWED', 'RETURNED']).optional(),
    }),
  },
  byId: { params: idParam },
  review: {
    params: idParam,
    body: z.object({ status: z.enum(['REVIEWED', 'RETURNED']), comment: z.string().trim().max(5000).optional() }),
  },
  missing: { query: z.object({ date: dateOnly, teamId: id.optional() }) },
};
