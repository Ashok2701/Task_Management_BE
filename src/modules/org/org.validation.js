'use strict';

const { z, id, idParam } = require('../../middleware/validate');

const name = z.string().trim().min(2).max(150);
const description = z.string().trim().max(2000).optional().nullable();
const nonEmpty = (o) => o.refine((v) => Object.keys(v).length > 0, 'At least one field is required');

module.exports = {
  byId: { params: idParam },
  listQuery: { query: z.object({ include_inactive: z.coerce.boolean().optional(), department_id: id.optional() }) },
  createTeam: {
    body: z.object({
      team_name: name,
      description,
      department_id: id.optional().nullable(),
      team_lead_employee_id: id.optional().nullable(),
      is_active: z.boolean().optional(),
    }),
  },
  updateTeam: {
    params: idParam,
    body: nonEmpty(
      z.object({
        team_name: name.optional(),
        description,
        department_id: id.optional().nullable(),
        team_lead_employee_id: id.optional().nullable(),
        is_active: z.boolean().optional(),
      })
    ),
  },
  members: { params: idParam, body: z.object({ employee_ids: z.array(id).min(1).max(200) }) },
  createDepartment: {
    body: z.object({ department_name: name, description, is_active: z.boolean().optional() }),
  },
  updateDepartment: {
    params: idParam,
    body: nonEmpty(z.object({ department_name: name.optional(), description, is_active: z.boolean().optional() })),
  },
};
