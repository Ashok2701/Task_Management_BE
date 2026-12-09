'use strict';

const { z, id } = require('../../middleware/validate');

const range = {
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
};

module.exports = {
  team: { query: z.object({ teamId: id.optional() }) },
  taskReport: {
    query: z.object({
      ...range,
      groupBy: z.enum(['team', 'client', 'project', 'assignee', 'status', 'priority']).default('team'),
      teamId: id.optional(),
      clientId: id.optional(),
      format: z.enum(['json', 'csv']).default('json'),
    }),
  },
  dependencyReport: { query: z.object({ ...range, teamId: id.optional(), format: z.enum(['json', 'csv']).default('json') }) },
  submissionReport: {
    query: z.object({
      from: z.iso.date(),
      to: z.iso.date(),
      teamId: id.optional(),
      format: z.enum(['json', 'csv']).default('json'),
    }),
  },
};
