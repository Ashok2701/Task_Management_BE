'use strict';

const s = require('./reports.service');
const w = require('./work.reports');

/**
 * JSON: with ?page the rows are one page and `meta` is added; without it all rows are returned as before.
 * CSV always holds every row. A report that pages in SQL returns `total`; the rest are cut here.
 */
function send(res, result, q, name) {
  if (q.format === 'csv') {
    res.set('Content-Type', 'text/csv; charset=utf-8');
    res.set('Content-Disposition', `attachment; filename="${name}-${new Date().toISOString().slice(0, 10)}.csv"`);
    return res.send(s.toCsv(result.rows));
  }
  const { total: counted, ...data } = result;
  if (!q.page) return res.json({ data });
  const total = counted ?? data.rows.length;
  if (counted === undefined) data.rows = data.rows.slice((q.page - 1) * q.pageSize, q.page * q.pageSize);
  return res.json({ data, meta: { page: q.page, pageSize: q.pageSize, total, totalPages: Math.max(1, Math.ceil(total / q.pageSize)) } });
}

const report = (fn, name) => async (req, res) => {
  const q = req.valid.query.format === 'csv' ? { ...req.valid.query, page: undefined } : req.valid.query;
  send(res, await fn(req.user, q), q, name);
};

module.exports = {
  my: async (req, res) => res.json({ data: await s.myDashboard(req.user) }),
  team: async (req, res) => res.json({ data: await s.teamDashboard(req.user, req.valid.query) }),
  management: async (req, res) => res.json({ data: await s.managementDashboard(req.user) }),
  department: async (req, res) => res.json({ data: await s.departmentDashboard(req.user, req.valid.query) }),
  trends: report(s.trends, 'activity-trends'),
  workload: report(s.workload, 'workload'),
  clientStandup: async (req, res) => res.json({ data: await s.clientStandup(req.user, req.valid.query) }),
  tasks: report(s.taskReport, 'task-report'),
  dependencies: report(s.dependencyReport, 'dependency-report'),
  submissions: report(s.submissionReport, 'submission-report'),
  dailyUpdates: report(s.dailyUpdates, 'daily-updates'),
  employeeSummary: report(s.employeeSummary, 'employee-summary'),
  taskHistory: report(s.taskHistory, 'task-history'),
  taskAgeing: report(w.taskAgeing, 'task-ageing'),
  blockers: report(w.blockers, 'blockers'),
  submissionCompliance: report(w.submissionCompliance, 'submission-compliance'),
  effort: report(w.effort, 'effort'),
  dataQuality: report(w.dataQuality, 'data-quality'),
  clientSummary: report(s.clientSummary, 'client-summary'),
  projectProgress: report(s.projectProgress, 'project-progress'),
};
