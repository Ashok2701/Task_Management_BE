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

secured.use('/users', require('./modules/users/users.routes'));
secured.use('/teams', org.teams);
secured.use('/departments', org.departments);
secured.use('/clients', require('./modules/clients/clients.routes'));
secured.use('/projects', require('./modules/projects/projects.routes'));
secured.use('/tasks', require('./modules/tasks/tasks.routes'));
secured.use('/dependencies', require('./modules/dependencies/dependencies.routes'));
secured.use('/blockers', require('./modules/blockers/blockers.routes'));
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
