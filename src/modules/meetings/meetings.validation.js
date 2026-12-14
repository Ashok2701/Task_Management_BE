'use strict';

const { z, id, idParam } = require('../../middleware/validate');
const { paginationQuery } = require('../../utils/pagination');
const { zEnum, ATTENDANCE_STATUS } = require('../../utils/enums');

const attendance = z.preprocess(
  (x) => (typeof x === 'string' ? ATTENDANCE_STATUS.find((s) => s.toLowerCase() === x.trim().toLowerCase()) ?? x : x),
  z.enum(ATTENDANCE_STATUS)
);

const base = {
  subject: z.string().trim().min(3).max(300),
  agenda: z.string().trim().max(20000).optional().nullable(),
  meeting_location: z.string().trim().max(1000).optional().nullable(),
  meeting_url: z.url().max(2000).optional().nullable(),
  client_id: id.optional().nullable(),
  project_id: id.optional().nullable(),
  starts_at: z.coerce.date(),
  ends_at: z.coerce.date().optional().nullable(),
  participant_ids: z.array(id).max(200).optional(),
};
const endsOk = (v) => !v.ends_at || !v.starts_at || v.ends_at >= v.starts_at;
const endsMsg = { message: 'ends_at must be after starts_at', path: ['ends_at'] };

const actionItem = z.object({
  action_description: z.string().trim().min(3).max(5000),
  assigned_to: id.optional().nullable(),
  due_date: z.coerce.date().optional().nullable(),
});

module.exports = {
  list: {
    query: z.object({
      ...paginationQuery,
      from: z.coerce.date().optional(),
      to: z.coerce.date().optional(),
      client_id: id.optional(),
      project_id: id.optional(),
      mine: z.enum(['true', 'false']).optional(),
    }),
  },
  byId: { params: idParam },
  create: {
    body: z
      .object({ ...base, minutes_text: z.string().trim().max(100000).optional(), action_items: z.array(actionItem).max(100).optional() })
      .refine(endsOk, endsMsg),
  },
  update: {
    params: idParam,
    body: z
      .object(base)
      .partial()
      .refine(endsOk, endsMsg)
      .refine((v) => Object.keys(v).length > 0, 'At least one field is required'),
  },
  minutes: { params: idParam, body: z.object({ minutes_text: z.string().trim().min(1).max(100000) }) },
  attendance: {
    params: idParam,
    body: z.object({ attendees: z.array(z.object({ employee_id: id, attendance_status: attendance })).min(1).max(200) }),
  },
  addActionItem: { params: idParam, body: actionItem },
  updateActionItem: {
    params: idParam,
    body: z
      .object({
        action_description: z.string().trim().min(3).max(5000).optional(),
        assigned_to: id.optional().nullable(),
        due_date: z.coerce.date().optional().nullable(),
        completed: z.boolean().optional(),
      })
      .refine((v) => Object.keys(v).length > 0, 'At least one field is required'),
  },
  convert: {
    params: idParam,
    body: z.object({
      task_title: z.string().trim().min(3).max(300).optional(),
      task_category: zEnum('task_category').optional(),
      priority: zEnum('task_priority').optional(),
      team_id: id.optional().nullable(),
      confirm_duplicate: z.boolean().default(false),
    }),
  },
  myActionItems: {
    query: z.object({ ...paginationQuery, open: z.enum(['true', 'false']).default('true') }),
  },
};
