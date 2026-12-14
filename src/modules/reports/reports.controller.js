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

const report = (fn, name) => async (req, res) => send(res, await fn(req.user, req.valid.query), req.valid.query.format, name);

module.exports = {
  my: async (req, res) => res.json({ data: await s.myDashboard(req.user) }),
  team: async (req, res) => res.json({ data: await s.teamDashboard(req.user, req.valid.query) }),
  management: async (req, res) => res.json({ data: await s.managementDashboard(req.user) }),
  tasks: report(s.taskReport, 'task-report'),
  dependencies: report(s.dependencyReport, 'dependency-report'),
  submissions: report(s.submissionReport, 'submission-report'),
  dailyUpdates: report(s.dailyUpdates, 'daily-updates'),
  employeeSummary: report(s.employeeSummary, 'employee-summary'),
  taskHistory: report(s.taskHistory, 'task-history'),
  clientSummary: report(s.clientSummary, 'client-summary'),
  projectProgress: report(s.projectProgress, 'project-progress'),
};
