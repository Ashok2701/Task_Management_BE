'use strict';

const { Router } = require('express');
const { authenticate } = require('./middleware/auth');

const api = Router();

// Public
api.use('/auth', require('./modules/auth/auth.routes'));
// Signature-authenticated webhooks (WhatsApp Business, business email)
api.use('/integrations', require('./services/integrations/integrations.routes'));

// Everything below requires a valid access token
const secured = Router();
secured.use(authenticate);
api.use(secured);

const org = require('./modules/org/org.routes');

const employees = require('./modules/users/users.routes');
const { catalogue } = require('./utils/enums');

const { modulesFor, SCOPE_BY_ROLE } = require('./config/modules');

secured.get('/meta/enums', (req, res) => res.json({ data: catalogue() }));
// Which screens the signed-in employee's frontend should load (see src/config/modules.js)
secured.get('/me/modules', (req, res) =>
  res.json({ data: { role: req.user.role, scope: SCOPE_BY_ROLE[req.user.role] || 'own', managed_team_ids: req.user.managedTeamIds, modules: modulesFor(req.user) } }));
secured.use('/employees', employees.employees);
secured.use('/roles', employees.roles);
secured.use('/teams', org.teams);
secured.use('/departments', org.departments);
secured.use('/clients', require('./modules/clients/clients.routes'));
secured.use('/projects', require('./modules/projects/projects.routes'));
secured.use('/tasks', require('./modules/tasks/tasks.routes'));
secured.use('/dependencies', require('./modules/dependencies/dependencies.routes'));
secured.use('/issues', require('./modules/issues/issues.routes'));
secured.use('/calls', require('./modules/calls/calls.routes'));
secured.use('/submissions', require('./modules/submissions/submissions.routes'));
const meetingRoutes = require('./modules/meetings/meetings.routes');
secured.use('/meetings', meetingRoutes.meetings);
secured.use('/action-items', meetingRoutes.actionItems);
secured.use('/notifications', require('./modules/notifications/notifications.routes'));
secured.use('/attachments', require('./modules/attachments/attachments.routes'));
const reportRoutes = require('./modules/reports/reports.routes');
secured.use('/dashboards', reportRoutes.dashboards);
secured.use('/reports', reportRoutes.reports);
secured.use('/audit-logs', require('./modules/audit/audit.routes'));
secured.use('/settings', require('./modules/settings/settings.routes'));
secured.use('/intake', require('./modules/intake/intake.routes'));

module.exports = api;
