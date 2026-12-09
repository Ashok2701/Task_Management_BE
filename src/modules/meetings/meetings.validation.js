'use strict';

const { z, id, idParam } = require('../../middleware/validate');
const { paginationQuery } = require('../../utils/pagination');

const base = {
  title: z.string().trim().min(3).max(200),
  type: z.enum(['CALL', 'MEETING']).default('MEETING'),
  agenda: z.string().trim().max(10000).optional().nullable(),
  clientId: id.optional().nullable(),
  projectId: id.optional().nullable(),
  scheduledAt: z.coerce.date(),
  durationMins: z.coerce.number().int().min(5).max(24 * 60).default(30),
  location: z.string().trim().max(500).optional().nullable(),
  participantIds: z.array(id).max(200).default([]),
};

const actionItem = z.object({
  description: z.string().trim().min(3).max(5000),
  ownerId: id.optional().nullable(),
  dueDate: z.coerce.date().optional().nullable(),
});

module.exports = {
  list: {
    query: z.object({
      ...paginationQuery,
      from: z.coerce.date().optional(),
      to: z.coerce.date().optional(),
      clientId: id.optional(),
      projectId: id.optional(),
      status: z.enum(['SCHEDULED', 'COMPLETED', 'CANCELLED']).optional(),
      mine: z.enum(['true', 'false']).optional(),
    }),
  },
  byId: { params: idParam },
  create: { body: z.object({ ...base, actionItems: z.array(actionItem).max(100).optional() }) },
  update: {
    params: idParam,
    body: z
      .object({
        title: base.title.optional(),
        type: z.enum(['CALL', 'MEETING']).optional(),
        agenda: base.agenda,
        clientId: base.clientId,
        projectId: base.projectId,
        scheduledAt: z.coerce.date().optional(),
        durationMins: z.coerce.number().int().min(5).max(24 * 60).optional(),
        location: base.location,
        participantIds: z.array(id).max(200).optional(),
        minutes: z.string().trim().max(50000).optional().nullable(),
        status: z.enum(['SCHEDULED', 'COMPLETED', 'CANCELLED']).optional(),
      })
      .refine((v) => Object.keys(v).length > 0, 'At least one field is required'),
  },
  attendance: {
    params: idParam,
    body: z.object({ attendees: z.array(z.object({ userId: id, attended: z.boolean() })).min(1).max(200) }),
  },
  addActionItem: { params: idParam, body: actionItem },
  updateActionItem: {
    params: idParam,
    body: z
      .object({
        description: z.string().trim().min(3).max(5000).optional(),
        ownerId: id.optional().nullable(),
        dueDate: z.coerce.date().optional().nullable(),
        status: z.enum(['OPEN', 'IN_PROGRESS', 'DONE', 'CANCELLED']).optional(),
      })
      .refine((v) => Object.keys(v).length > 0, 'At least one field is required'),
  },
  convert: {
    params: idParam,
    body: z.object({
      title: z.string().trim().min(3).max(200).optional(),
      priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']).optional(),
      teamId: id.optional().nullable(),
      confirmDuplicate: z.boolean().default(false),
    }),
  },
  myActionItems: {
    query: z.object({ ...paginationQuery, status: z.enum(['OPEN', 'IN_PROGRESS', 'DONE', 'CANCELLED']).optional() }),
  },
};
