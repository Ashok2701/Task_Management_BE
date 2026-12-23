'use strict';

const { z, id } = require('../../middleware/validate');

// "to" given as a plain date means until the end of that day
const until = z.preprocess((v) => (/^\d{4}-\d{2}-\d{2}$/.test(v) ? `${v}T23:59:59.999Z` : v), z.coerce.date().optional());
const range = { from: z.coerce.date().optional(), to: until };
// Shared by every report. Paging is optional: without `page` all rows are returned.
const output = {
  format: z.enum(['json', 'csv']).default('json'),
  page: z.coerce.number().int().min(1).optional(),
  pageSize: z.coerce.number().int().min(1).max(200).default(50),
};
const dayRange = { from: z.iso.date(), to: z.iso.date() };

const taskFilters = { team_id: id.optional(), client_id: id.optional(), project_id: id.optional(), assigned_to: id.optional() };

module.exports = {
  team: { query: z.object({ team_id: id.optional() }) },
  taskReport: {
    query: z.object({
      ...range,
      group_by: z.enum(['team', 'client', 'project', 'assignee', 'status', 'priority', 'category', 'source']).default('team'),
      team_id: id.optional(),
      client_id: id.optional(),
      project_id: id.optional(),
      ...output,
    }),
  },
  dependencyReport: { query: z.object({ ...range, team_id: id.optional(), ...output }) },
  submissionReport: { query: z.object({ ...dayRange, team_id: id.optional(), ...output }) },
  dailyUpdates: { query: z.object({ ...dayRange, team_id: id.optional(), employee_id: id.optional(), ...output }) },
  teamScoped: { query: z.object({ team_id: id.optional(), ...output }) },
  taskHistory: { query: z.object({ ...range, team_id: id.optional(), ...output }) },
  orgOnly: { query: z.object({ ...output }) },
  taskAgeing: { query: z.object({ ...taskFilters, min_age_days: z.coerce.number().int().min(0).max(10000).optional(), ...output }) },
  blockers: { query: z.object({ team_id: id.optional(), client_id: id.optional(), kind: z.enum(['task', 'dependency', 'issue']).optional(), ...output }) },
  submissionCompliance: {
    query: z
      .object({ ...dayRange, team_id: id.optional(), employee_id: id.optional(), ...output })
      .refine((v) => (Date.parse(v.to) - Date.parse(v.from)) / 86400000 <= 92, 'Pick a range of at most 92 days'),
  },
  effort: {
    query: z.object({
      ...taskFilters,
      group_by: z.enum(['task', 'client', 'project', 'team', 'assignee']).default('project'),
      bucket: z.enum(['all', 'open', 'completed']).default('all'),
      ...output,
    }),
  },
  department: { query: z.object({ department_id: id.optional() }) },
  trends: {
    query: z
      .object({ from: z.iso.date().optional(), to: z.iso.date().optional(), team_id: id.optional(), ...output })
      .refine((v) => !v.from || !v.to || (Date.parse(v.to) - Date.parse(v.from)) / 86400000 <= 366, 'Pick a range of at most 366 days'),
  },
  workload: { query: z.object({ team_id: id.optional(), ...output }) },
  clientStandup: { query: z.object({ date: z.iso.date().optional(), client_id: id.optional(), team_id: id.optional() }) },
};
