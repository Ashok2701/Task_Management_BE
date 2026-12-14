'use strict';

const { Router } = require('express');
const c = require('./calls.controller');
const v = require('./calls.validation');
const { validate } = require('../../middleware/validate');
const { requirePermission } = require('../../middleware/rbac');
const { PERMISSIONS: P } = require('../../config/permissions');

const r = Router();
r.get('/', requirePermission(P.MEETING_READ), validate(v.list), c.list);
r.post('/', requirePermission(P.MEETING_WRITE), validate(v.create), c.create);
r.get('/:id', requirePermission(P.MEETING_READ), validate(v.byId), c.get);
r.patch('/:id', requirePermission(P.MEETING_WRITE), validate(v.update), c.update);
r.delete('/:id', requirePermission(P.MEETING_WRITE), validate(v.byId), c.remove);
r.post('/:id/convert-to-task', requirePermission(P.TASK_CREATE), validate(v.convert), c.convertToTask);

module.exports = r;
