'use strict';

const { Router } = require('express');
const c = require('./dependencies.controller');
const v = require('./dependencies.validation');
const { validate } = require('../../middleware/validate');
const { requirePermission } = require('../../middleware/rbac');
const { PERMISSIONS: P } = require('../../config/permissions');

const r = Router();
r.get('/', requirePermission(P.TASK_READ), validate(v.list), c.list);
r.get('/:id', requirePermission(P.TASK_READ), validate(v.byId), c.get);
r.patch('/:id', requirePermission(P.DEPENDENCY_UPDATE), validate(v.update), c.update);
r.post('/:id/status', requirePermission(P.DEPENDENCY_UPDATE), validate(v.changeStatus), c.changeStatus);
r.post('/:id/accept', requirePermission(P.DEPENDENCY_UPDATE), validate(v.accept), c.accept);

module.exports = r;
