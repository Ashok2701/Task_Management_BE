'use strict';

const { z, id, idParam } = require('../../middleware/validate');
const { password } = require('../auth/auth.validation');
const { paginationQuery } = require('../../utils/pagination');
const { zEnum } = require('../../utils/enums');

const apiRole = z.enum(['EMPLOYEE', 'SCRUM_MASTER', 'TEAM_LEAD', 'DEPARTMENT_HEAD', 'MANAGEMENT', 'ADMIN', 'SUPER_ADMIN']);

const dailyReporting = z.boolean().nullable(); // null: as usual for the role

module.exports = {
  list: {
    query: z.object({
      ...paginationQuery,
      q: z.string().trim().max(100).optional(),
      team_id: id.optional(),
      department_id: id.optional(),
      account_status: zEnum('account_status').optional(),
    }),
  },
  byId: { params: idParam },
  create: {
    body: z.object({
      employee_code: z.string().trim().min(1).max(40).optional().nullable(),
      employee_name: z.string().trim().min(2).max(200),
      email: z.email().max(320).toLowerCase(),
      department_id: id.optional().nullable(),
      team_id: id.optional().nullable(),
      reporting_manager_id: id.optional().nullable(),
      role_ids: z.array(id).max(20).optional(),
      primary_role_id: id.optional(), // default: the highest of role_ids
      password: password.optional(),
      daily_reporting_required: dailyReporting.optional(),
    }),
  },
  update: {
    params: idParam,
    body: z
      .object({
        employee_code: z.string().trim().min(1).max(40).optional().nullable(),
        employee_name: z.string().trim().min(2).max(200).optional(),
        email: z.email().max(320).toLowerCase().optional(),
        department_id: id.optional().nullable(),
        team_id: id.optional().nullable(),
        reporting_manager_id: id.optional().nullable(),
        account_status: zEnum('account_status').optional(),
        daily_reporting_required: dailyReporting.optional(),
      })
      .refine((v) => Object.keys(v).length > 0, 'At least one field is required'),
  },
  setRoles: { params: idParam, body: z.object({ role_ids: z.array(id).max(20), primary_role_id: id.optional(), remove_role_ids: z.array(id).max(20).optional() }) },
  setScrumTeams: { params: idParam, body: z.object({ team_ids: z.array(id).max(200) }) },
  setPassword: { params: idParam, body: z.object({ newPassword: password }) },
  apiRole,
};
