'use strict';

const { Router } = require('express');
const c = require('./tasks.controller');
const v = require('./tasks.validation');
const { validate } = require('../../middleware/validate');
const { requirePermission } = require('../../middleware/rbac');
const { PERMISSIONS: P } = require('../../config/permissions');
const deps = require('../dependencies/dependencies.controller');
const depV = require('../dependencies/dependencies.validation');
const issues = require('../issues/issues.controller');
const issueV = require('../issues/issues.validation');
const worklogs = require('../worklogs/worklogs.controller');
const worklogV = require('../worklogs/worklogs.validation');
const talk = require('./discussion.controller');
const talkV = require('./discussion.validation');
const reminders = require('../reminders/reminders.controller');
const reminderV = require('../reminders/reminders.validation');

const r = Router();

r.get('/', requirePermission(P.TASK_READ), validate(v.list), c.list);
r.post('/', requirePermission(P.TASK_CREATE), validate(v.create), c.create);
r.post('/check-duplicates', requirePermission(P.TASK_CREATE), validate(v.checkDuplicates), c.checkDuplicates);
r.get('/:id', requirePermission(P.TASK_READ), validate(v.byId), c.get);
r.patch('/:id', requirePermission(P.TASK_UPDATE), validate(v.update), c.update);
r.delete('/:id', requirePermission(P.TASK_DELETE), validate(v.byId), c.remove);

r.post('/:id/status', requirePermission(P.TASK_UPDATE), validate(v.changeStatus), c.changeStatus);
r.get('/:id/status-history', requirePermission(P.TASK_READ), validate(v.byId), c.statusHistory);
r.get('/:id/history', requirePermission(P.TASK_READ), validate(v.byId), c.history);

r.get('/:id/updates', requirePermission(P.TASK_READ), validate(worklogV.listForTask), worklogs.listForTask);
r.post('/:id/updates', requirePermission(P.TASK_UPDATE), validate(worklogV.add), worklogs.add);
r.patch('/:id/updates/:updateId', requirePermission(P.TASK_UPDATE), validate(worklogV.correct), worklogs.correct);
r.delete('/:id/updates/:updateId', requirePermission(P.TASK_UPDATE), validate(worklogV.voidEntry), worklogs.voidEntry);
r.get('/:id/updates/:updateId/history', requirePermission(P.TASK_READ), validate(worklogV.corrections), worklogs.corrections);

r.get('/:id/timeline', requirePermission(P.TASK_READ), validate(talkV.timeline), talk.timeline);
r.get('/:id/comments', requirePermission(P.TASK_READ), validate(talkV.list), talk.list);
r.post('/:id/comments', requirePermission(P.COMMENT_WRITE), validate(talkV.create), talk.create);
r.patch('/:id/comments/:commentId', requirePermission(P.COMMENT_WRITE), validate(talkV.update), talk.update);
r.delete('/:id/comments/:commentId', requirePermission(P.COMMENT_WRITE), validate(talkV.byId), talk.remove);
r.get('/:id/mentionable', requirePermission(P.TASK_READ), validate(talkV.mentionable), talk.mentionable);

r.put('/:id/planning', requirePermission(P.TASK_UPDATE), validate(v.planning), c.setPlanning);

r.post('/:id/claim', requirePermission(P.TASK_UPDATE), validate(v.byId), c.claim);
r.post('/:id/transfer', requirePermission(P.TASK_UPDATE), validate(v.transfer), c.transfer);
r.get('/:id/transfers', requirePermission(P.TASK_READ), validate(v.byId), c.listTransfers);
r.post('/:id/escalate', requirePermission(P.TASK_UPDATE), validate(reminderV.escalate), reminders.escalate);

r.get('/:id/assignments', requirePermission(P.TASK_READ), validate(v.byId), c.listAssignments);
r.post('/:id/assign', requirePermission(P.TASK_UPDATE), validate(v.assign), c.assign);
r.delete('/:id/assignments/:assignmentId', requirePermission(P.TASK_UPDATE), validate(v.endAssignment), c.endAssignment);

r.get('/:id/dependencies', requirePermission(P.TASK_READ), validate(v.byId), deps.listForTask);
r.post('/:id/dependencies', requirePermission(P.DEPENDENCY_CREATE), validate(depV.create), deps.create);

r.get('/:id/issues', requirePermission(P.TASK_READ), validate(v.byId), issues.listForTask);
r.post('/:id/issues', requirePermission(P.BLOCKER_WRITE), validate(issueV.createForTask), issues.createForTask);

module.exports = r;
