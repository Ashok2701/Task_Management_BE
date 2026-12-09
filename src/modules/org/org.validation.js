'use strict';

const { z, id, idParam } = require('../../middleware/validate');

const code = z.string().trim().min(1).max(20).regex(/^[A-Za-z0-9_-]+$/, 'Code may contain letters, digits, _ and -');

module.exports = {
  byId: { params: idParam },
  createTeam: {
    body: z.object({
      name: z.string().trim().min(2).max(100),
      code,
      description: z.string().trim().max(1000).optional(),
      departmentId: id.optional().nullable(),
      leadId: id.optional().nullable(),
    }),
  },
  updateTeam: {
    params: idParam,
    body: z.object({
      name: z.string().trim().min(2).max(100).optional(),
      code: code.optional(),
      description: z.string().trim().max(1000).optional().nullable(),
      departmentId: id.optional().nullable(),
      leadId: id.optional().nullable(),
    }),
  },
  members: { params: idParam, body: z.object({ userIds: z.array(id).min(1).max(200) }) },
  createDepartment: {
    body: z.object({ name: z.string().trim().min(2).max(100), code, headId: id.optional().nullable() }),
  },
  updateDepartment: {
    params: idParam,
    body: z.object({
      name: z.string().trim().min(2).max(100).optional(),
      code: code.optional(),
      headId: id.optional().nullable(),
    }),
  },
};
