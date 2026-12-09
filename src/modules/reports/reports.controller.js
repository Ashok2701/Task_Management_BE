'use strict';

const s = require('./reports.service');

function send(res, result, format, name) {
  if (format === 'csv') {
    res.set('Content-Type', 'text/csv; charset=utf-8');
    res.set('Content-Disposition', `attachment; filename="${name}-${new Date().toISOString().slice(0, 10)}.csv"`);
    return res.send(s.toCsv(result.rows));
  }
  return res.json({ data: result });
}

module.exports = {
  my: async (req, res) => res.json({ data: await s.myDashboard(req.user) }),
  team: async (req, res) => res.json({ data: await s.teamDashboard(req.user, req.valid.query) }),
  management: async (req, res) => res.json({ data: await s.managementDashboard(req.user) }),
  tasks: async (req, res) => send(res, await s.taskReport(req.user, req.valid.query), req.valid.query.format, 'task-report'),
  dependencies: async (req, res) =>
    send(res, await s.dependencyReport(req.user, req.valid.query), req.valid.query.format, 'dependency-report'),
  submissions: async (req, res) =>
    send(res, await s.submissionReport(req.user, req.valid.query), req.valid.query.format, 'submission-report'),
};
