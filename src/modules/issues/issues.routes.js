'use strict';

const { Router } = require('express');
const c = require('./issues.controller');
const v = require('./issues.validation');
const { validate } = require('../../middleware/validate');
const { requirePermission } = require('../../middleware/rbac');
const { PERMISSIONS: P } = require('../../config/permissions');

const r = Router();
r.get('/', requirePermission(P.TASK_READ), validate(v.list), c.list);
r.post('/', requirePermission(P.BLOCKER_WRITE), validate(v.create), c.create);
r.get('/:id', requirePermission(P.TASK_READ), validate(v.byId), c.get);
r.patch('/:id', requirePermission(P.BLOCKER_WRITE), validate(v.update), c.update);
r.post('/:id/status', requirePermission(P.BLOCKER_WRITE), validate(v.changeStatus), c.changeStatus);
r.post('/:id/updates', requirePermission(P.BLOCKER_WRITE), validate(v.addUpdate), c.addUpdate);

module.exports = r;
