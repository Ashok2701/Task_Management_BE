'use strict';

const crypto = require('crypto');
const { z, id } = require('../../middleware/validate');
const { paginationQuery } = require('../../utils/pagination');
const { zEnum, zEnumList } = require('../../utils/enums');

const source = z.preprocess((x) => (typeof x === 'string' ? x.toLowerCase() : x), z.enum(['email', 'whatsapp']));
const msgParams = { params: z.object({ source, id }) };

module.exports = {
  msgParams,
  listMessages: {
    query: z.object({
      ...paginationQuery,
      source: source.optional(),
      status: zEnumList('processing_status').optional(),
      q: z.string().trim().max(200).optional(),
      pending: z.enum(['true', 'false']).optional(),
    }),
  },
  manualMessage: {
    body: z.object({
      source,
      sender: z.string().trim().min(3).max(500),
      sender_name: z.string().trim().max(200).optional(),
      recipient: z.string().trim().max(500).optional(),
      subject: z.string().trim().max(1000).optional(),
      message_content: z.string().trim().min(1).max(100000),
      received_at: z.coerce.date().optional(),
      external_message_id: z
        .string()
        .trim()
        .max(500)
        .optional()
        .transform((v) => v || `manual:${crypto.randomUUID()}`),
      create_draft: z.boolean().default(false),
    }),
  },
  updateDraft: {
    ...msgParams,
    body: z
      .object({
        task_title: z.string().trim().min(3).max(300).optional(),
        task_description: z.string().trim().max(20000).optional(),
        task_category: zEnum('task_category').optional(),
        client_id: id.optional().nullable(),
        team_id: id.optional().nullable(),
        priority: zEnum('task_priority').optional(),
        due_date: z.iso.date().optional().nullable(),
        suggested_assignee_id: id.optional().nullable(),
      })
      .refine((v) => Object.keys(v).length > 0, 'At least one field is required'),
  },
  confirm: {
    ...msgParams,
    body: z.object({
      assigned_to: id.optional().nullable(),
      project_id: id.optional().nullable(),
      confirm_duplicate: z.boolean().default(false),
      note: z.string().trim().max(2000).optional(),
    }),
  },
  merge: { ...msgParams, body: z.object({ task_id: id, note: z.string().trim().max(2000).optional() }) },
  ignore: { ...msgParams, body: z.object({ reason: z.string().trim().max(2000).optional() }) },
};
