'use strict';

const { Router } = require('express');
const c = require('./reports.controller');
const v = require('./reports.validation');
const { validate } = require('../../middleware/validate');
const { requireAnyPermission, requirePermission } = require('../../middleware/rbac');
const { PERMISSIONS: P } = require('../../config/permissions');

const dashboards = Router();
dashboards.get('/me', c.my);
dashboards.get('/team', requireAnyPermission(P.REPORT_TEAM, P.REPORT_ORG), validate(v.team), c.team);
dashboards.get('/management', requirePermission(P.REPORT_ORG), c.management);

const reports = Router();
reports.use(requireAnyPermission(P.REPORT_TEAM, P.REPORT_ORG));
reports.get('/tasks', validate(v.taskReport), c.tasks);
reports.get('/dependencies', validate(v.dependencyReport), c.dependencies);
reports.get('/submissions', validate(v.submissionReport), c.submissions);
reports.get('/daily-updates', validate(v.dailyUpdates), c.dailyUpdates);
reports.get('/employee-summary', validate(v.teamScoped), c.employeeSummary);
reports.get('/task-history', validate(v.taskHistory), c.taskHistory);
reports.get('/client-summary', requirePermission(P.REPORT_ORG), validate(v.orgOnly), c.clientSummary);
reports.get('/project-progress', requirePermission(P.REPORT_ORG), validate(v.orgOnly), c.projectProgress);

module.exports = { dashboards, reports };
