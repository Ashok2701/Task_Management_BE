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
dashboards.get('/department', requireAnyPermission(P.REPORT_DEPARTMENT, P.REPORT_ORG), validate(v.department), c.department);

const reports = Router();
reports.use(requireAnyPermission(P.REPORT_TEAM, P.REPORT_ORG));
reports.get('/tasks', validate(v.taskReport), c.tasks);
reports.get('/dependencies', validate(v.dependencyReport), c.dependencies);
reports.get('/submissions', validate(v.submissionReport), c.submissions);
reports.get('/daily-updates', validate(v.dailyUpdates), c.dailyUpdates);
reports.get('/employee-summary', validate(v.employeeSummary), c.employeeSummary);
reports.get('/task-history', validate(v.taskHistory), c.taskHistory);
reports.get('/trends', validate(v.trends), c.trends);
reports.get('/workload', validate(v.workload), c.workload);
reports.get('/client-standup', validate(v.clientStandup), c.clientStandup);
reports.get('/task-ageing', validate(v.taskAgeing), c.taskAgeing);
reports.get('/blockers', validate(v.blockers), c.blockers);
reports.get('/submission-compliance', validate(v.submissionCompliance), c.submissionCompliance);
reports.get('/effort', validate(v.effort), c.effort);
reports.get('/data-quality', requirePermission(P.REPORT_ORG), validate(v.dataQuality), c.dataQuality);
reports.get('/data-quality/:key', requirePermission(P.REPORT_ORG), validate(v.dataQualityRecords), c.dataQualityRecords);
reports.get('/client-summary', requirePermission(P.REPORT_ORG), validate(v.clientSummary), c.clientSummary);
reports.get('/project-progress', requirePermission(P.REPORT_ORG), validate(v.projectProgress), c.projectProgress);

module.exports = { dashboards, reports };
