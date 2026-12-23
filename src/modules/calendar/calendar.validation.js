'use strict';

const { z, id, idParam } = require('../../middleware/validate');
const { paginationQuery } = require('../../utils/pagination');

const day = z.iso.date({ message: 'Use YYYY-MM-DD' });
const entry_type = z.enum(['Holiday', 'Leave', 'Exemption']);

module.exports = {
  byId: { params: idParam },
  list: { query: z.object({ ...paginationQuery, from: day.optional(), to: day.optional(), entry_type: entry_type.optional(), employee_id: id.optional() }) },
  create: {
    body: z
      .object({ entry_type, employee_id: id.optional(), date_from: day, date_to: day, title: z.string().trim().min(2).max(200) })
      .refine((v) => v.date_to >= v.date_from, { message: 'date_to must be on or after date_from', path: ['date_to'] })
      .refine((v) => (v.entry_type !== 'Holiday') === !!v.employee_id, { message: 'Leave and exemptions need employee_id; a holiday applies to everyone', path: ['employee_id'] }),
  },
};
