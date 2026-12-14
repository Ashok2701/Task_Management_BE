'use strict';

const { z, id, idParam } = require('../../middleware/validate');
const { paginationQuery } = require('../../utils/pagination');
const { zEnum, CALL_DIRECTION } = require('../../utils/enums');

const direction = z.preprocess(
  (x) => (typeof x === 'string' ? CALL_DIRECTION.find((s) => s.toLowerCase() === x.trim().toLowerCase()) ?? x : x),
  z.enum(CALL_DIRECTION)
);

const fields = {
  subject: z.string().trim().min(3).max(300),
  call_direction: direction.optional().nullable(),
  contact_name: z.string().trim().max(200).optional().nullable(),
  call_started_at: z.coerce.date().optional().nullable(),
  duration_seconds: z.coerce.number().int().min(0).max(86400).optional().nullable(),
  notes: z.string().trim().max(50000).optional().nullable(),
  client_id: id.optional().nullable(),
  project_id: id.optional().nullable(),
  task_id: id.optional().nullable(),
};

module.exports = {
  byId: { params: idParam },
  create: { body: z.object(fields) },
  update: {
    params: idParam,
    body: z.object(fields).partial().refine((v) => Object.keys(v).length > 0, 'At least one field is required'),
  },
  list: {
    query: z.object({
      ...paginationQuery,
      q: z.string().trim().max(200).optional(),
      client_id: id.optional(),
      project_id: id.optional(),
      task_id: id.optional(),
      from: z.coerce.date().optional(),
      to: z.coerce.date().optional(),
      mine: z.enum(['true', 'false']).optional(),
    }),
  },
  convert: {
    params: idParam,
    body: z.object({
      task_title: z.string().trim().min(3).max(300).optional(),
      task_category: zEnum('task_category').optional(),
      priority: zEnum('task_priority').optional(),
      assigned_to: id.optional().nullable(),
      team_id: id.optional().nullable(),
      due_date: z.coerce.date().optional().nullable(),
      confirm_duplicate: z.boolean().default(false),
    }),
  },
};
