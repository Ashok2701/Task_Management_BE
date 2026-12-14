'use strict';

const { z, id } = require('../../middleware/validate');

const range = { from: z.coerce.date().optional(), to: z.coerce.date().optional() };
const format = z.enum(['json', 'csv']).default('json');
const dayRange = { from: z.iso.date(), to: z.iso.date() };

module.exports = {
  team: { query: z.object({ team_id: id.optional() }) },
  taskReport: {
    query: z.object({
      ...range,
      group_by: z.enum(['team', 'client', 'project', 'assignee', 'status', 'priority', 'category', 'source']).default('team'),
      team_id: id.optional(),
      client_id: id.optional(),
      project_id: id.optional(),
      format,
    }),
  },
  dependencyReport: { query: z.object({ ...range, team_id: id.optional(), format }) },
  submissionReport: { query: z.object({ ...dayRange, team_id: id.optional(), format }) },
  dailyUpdates: { query: z.object({ ...dayRange, team_id: id.optional(), format }) },
  teamScoped: { query: z.object({ team_id: id.optional(), format }) },
  taskHistory: { query: z.object({ ...range, team_id: id.optional(), format }) },
  orgOnly: { query: z.object({ format }) },
};
