'use strict';

const { z, id, idParam } = require('../../middleware/validate');
const { paginationQuery } = require('../../utils/pagination');
const { PROJECT_STATUS, MILESTONE_STATUS } = require('../../utils/enums');

/** Accepts "On Hold", "on_hold", "ON HOLD" … and returns the DB value. */
const looseEnum = (values) => {
  const map = new Map(values.map((v) => [v.toLowerCase().replace(/[\s_]+/g, ' '), v]));
  return z.preprocess((x) => (typeof x === 'string' ? map.get(x.trim().toLowerCase().replace(/[\s_]+/g, ' ')) ?? x : x), z.enum(values));
};
const status = looseEnum(PROJECT_STATUS);
const milestoneStatus = looseEnum(MILESTONE_STATUS);
const date = z.coerce.date();

const fields = {
  project_code: z.string().trim().min(1).max(60).regex(/^[A-Za-z0-9_-]+$/).transform((s) => s.toUpperCase()).optional().nullable(),
  project_name: z.string().trim().min(2).max(200),
  description: z.string().trim().max(5000).optional().nullable(),
  client_id: id,
  project_manager_id: id.optional().nullable(),
  project_status: status.optional(),
  start_date: date.optional().nullable(),
  target_end_date: date.optional().nullable(),
  actual_end_date: date.optional().nullable(),
};
const datesOk = (v) => !v.start_date || !v.target_end_date || v.target_end_date >= v.start_date;
const datesMsg = { message: 'target_end_date must be on or after start_date', path: ['target_end_date'] };

const milestone = {
  milestone_name: z.string().trim().min(2).max(200),
  description: z.string().trim().max(5000).optional().nullable(),
  due_date: date.optional().nullable(),
  milestone_status: milestoneStatus.optional(),
};

module.exports = {
  list: {
    query: z.object({
      ...paginationQuery,
      q: z.string().trim().max(100).optional(),
      client_id: id.optional(),
      project_manager_id: id.optional(),
      project_status: status.optional(),
    }),
  },
  byId: { params: idParam },
  create: { body: z.object(fields).refine(datesOk, datesMsg) },
  update: {
    params: idParam,
    body: z
      .object(fields)
      .partial()
      .refine(datesOk, datesMsg)
      .refine((v) => Object.keys(v).length > 0, 'At least one field is required'),
  },
  createMilestone: { params: idParam, body: z.object(milestone) },
  updateMilestone: {
    params: z.object({ id, milestoneId: id }),
    body: z.object(milestone).partial().refine((v) => Object.keys(v).length > 0, 'At least one field is required'),
  },
  milestoneParams: { params: z.object({ id, milestoneId: id }) },
};
