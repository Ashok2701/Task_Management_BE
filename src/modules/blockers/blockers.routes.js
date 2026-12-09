'use strict';

const { Router } = require('express');
const c = require('./blockers.controller');
const v = require('./blockers.validation');
const { validate } = require('../../middleware/validate');
const { requirePermission } = require('../../middleware/rbac');
const { PERMISSIONS: P } = require('../../config/permissions');

const r = Router();
r.get('/', requirePermission(P.TASK_READ), validate(v.list), c.list);
r.post('/:id/resolve', requirePermission(P.BLOCKER_WRITE), validate(v.resolve), c.resolve);

module.exports = r;
