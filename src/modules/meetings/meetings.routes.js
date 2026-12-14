'use strict';

const { Router } = require('express');
const c = require('./meetings.controller');
const v = require('./meetings.validation');
const { validate } = require('../../middleware/validate');
const { requirePermission } = require('../../middleware/rbac');
const { PERMISSIONS: P } = require('../../config/permissions');

const meetings = Router();
meetings.get('/', requirePermission(P.MEETING_READ), validate(v.list), c.list);
meetings.post('/', requirePermission(P.MEETING_WRITE), validate(v.create), c.create);
meetings.get('/:id', requirePermission(P.MEETING_READ), validate(v.byId), c.get);
meetings.patch('/:id', requirePermission(P.MEETING_WRITE), validate(v.update), c.update);
meetings.delete('/:id', requirePermission(P.MEETING_WRITE), validate(v.byId), c.remove);
meetings.put('/:id/minutes', requirePermission(P.MEETING_WRITE), validate(v.minutes), c.setMinutes);
meetings.post('/:id/attendance', requirePermission(P.MEETING_WRITE), validate(v.attendance), c.attendance);
meetings.post('/:id/action-items', requirePermission(P.MEETING_WRITE), validate(v.addActionItem), c.addActionItem);

const actionItems = Router();
actionItems.get('/mine', requirePermission(P.MEETING_READ), validate(v.myActionItems), c.myActionItems);
actionItems.patch('/:id', requirePermission(P.MEETING_WRITE), validate(v.updateActionItem), c.updateActionItem);
actionItems.post('/:id/convert-to-task', requirePermission(P.TASK_CREATE), validate(v.convert), c.convertToTask);

module.exports = { meetings, actionItems };
