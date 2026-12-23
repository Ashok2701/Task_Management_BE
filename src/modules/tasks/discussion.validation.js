'use strict';

const { z, id, idParam } = require('../../middleware/validate');
const { paginationQuery } = require('../../utils/pagination');

const params = z.object({ id, commentId: id });
const comment_text = z.string().trim().min(1).max(10000);
const mentions = z.array(id).max(50).optional();
const TIMELINE_TYPES = ['created', 'assignment', 'transfer', 'dependency', 'status', 'work_log', 'comment', 'attachment', 'verification', 'edit', 'escalation'];

module.exports = {
  TIMELINE_TYPES,
  list: { params: idParam, query: z.object(paginationQuery) },
  create: { params: idParam, body: z.object({ comment_text, parent_comment_id: id.optional().nullable(), mentions }) },
  update: { params, body: z.object({ comment_text, mentions }) },
  byId: { params },
  mentionable: { params: idParam, query: z.object({ q: z.string().trim().max(100).optional() }) },
  timeline: {
    params: idParam,
    query: z.object({
      ...paginationQuery,
      types: z
        .string()
        .transform((s) => s.split(',').map((x) => x.trim().toLowerCase()).filter(Boolean))
        .pipe(z.array(z.enum(TIMELINE_TYPES)).min(1))
        .optional(),
      order: z.enum(['asc', 'desc']).default('desc'),
    }),
  },
};
