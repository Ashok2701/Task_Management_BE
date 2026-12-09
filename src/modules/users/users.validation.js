'use strict';

const { z, id, idParam } = require('../../middleware/validate');
const { password } = require('../auth/auth.validation');
const { paginationQuery } = require('../../utils/pagination');

const role = z.enum(['EMPLOYEE', 'TEAM_LEAD', 'DEPARTMENT_HEAD', 'MANAGEMENT', 'ADMIN']);
const phone = z.string().trim().regex(/^\+?[0-9\s-]{6,20}$/, 'Invalid phone number');

module.exports = {
  list: {
    query: z.object({
      ...paginationQuery,
      q: z.string().trim().max(100).optional(),
      teamId: id.optional(),
      departmentId: id.optional(),
      role: role.optional(),
      status: z.enum(['ACTIVE', 'INACTIVE']).optional(),
    }),
  },
  byId: { params: idParam },
  create: {
    body: z.object({
      employeeCode: z.string().trim().min(1).max(30),
      name: z.string().trim().min(2).max(120),
      email: z.email().toLowerCase(),
      phone: phone.optional(),
      designation: z.string().trim().max(120).optional(),
      role: role.default('EMPLOYEE'),
      teamId: id.optional().nullable(),
      departmentId: id.optional().nullable(),
      password,
    }),
  },
  update: {
    params: idParam,
    body: z
      .object({
        name: z.string().trim().min(2).max(120).optional(),
        phone: phone.optional().nullable(),
        designation: z.string().trim().max(120).optional().nullable(),
        role: role.optional(),
        teamId: id.optional().nullable(),
        departmentId: id.optional().nullable(),
        employeeCode: z.string().trim().min(1).max(30).optional(),
        email: z.email().toLowerCase().optional(),
      })
      .refine((v) => Object.keys(v).length > 0, 'At least one field is required'),
  },
  resetPassword: { params: idParam, body: z.object({ newPassword: password }) },
};
