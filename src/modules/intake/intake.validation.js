'use strict';

const { z, id, idParam } = require('../../middleware/validate');
const { paginationQuery } = require('../../utils/pagination');

const priority = z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']);

module.exports = {
  listMessages: {
    query: z.object({
      ...paginationQuery,
      source: z.enum(['WHATSAPP', 'EMAIL']).optional(),
      status: z.enum(['RECEIVED', 'DRAFTED', 'IGNORED', 'CONVERTED']).optional(),
    }),
  },
  manualMessage: {
    body: z.object({
      source: z.enum(['WHATSAPP', 'EMAIL']),
      sender: z.string().trim().min(3).max(200),
      senderName: z.string().trim().max(200).optional(),
      subject: z.string().trim().max(500).optional(),
      body: z.string().trim().min(1).max(20000),
      receivedAt: z.coerce.date().optional(),
      externalId: z.string().trim().max(500).optional(),
    }),
  },
  byId: { params: idParam },
  ignore: { params: idParam, body: z.object({ reason: z.string().trim().max(1000).optional() }) },
  listDrafts: {
    query: z.object({
      ...paginationQuery,
      status: z.enum(['PENDING_REVIEW', 'CONFIRMED', 'REJECTED', 'MERGED']).default('PENDING_REVIEW'),
      teamId: id.optional(),
    }),
  },
  updateDraft: {
    params: idParam,
    body: z
      .object({
        title: z.string().trim().min(3).max(200).optional(),
        description: z.string().trim().min(1).max(20000).optional(),
        clientId: id.optional().nullable(),
        teamId: id.optional().nullable(),
        priority: priority.optional(),
        dueDate: z.coerce.date().optional().nullable(),
        suggestedAssigneeId: id.optional().nullable(),
      })
      .refine((v) => Object.keys(v).length > 0, 'At least one field is required'),
  },
  confirm: {
    params: idParam,
    body: z.object({
      assignedToId: id.optional().nullable(),
      projectId: id.optional().nullable(),
      confirmDuplicate: z.boolean().default(false),
      note: z.string().trim().max(2000).optional(),
    }),
  },
  merge: { params: idParam, body: z.object({ taskId: id, note: z.string().trim().max(2000).optional() }) },
  reject: { params: idParam, body: z.object({ reason: z.string().trim().min(1).max(2000) }) },
};
