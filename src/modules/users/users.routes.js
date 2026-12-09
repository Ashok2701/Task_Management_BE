'use strict';

const { Router } = require('express');
const c = require('./users.controller');
const v = require('./users.validation');
const { validate } = require('../../middleware/validate');
const { requirePermission } = require('../../middleware/rbac');
const { PERMISSIONS: P } = require('../../config/permissions');

const r = Router();

r.get('/', requirePermission(P.USER_READ), validate(v.list), c.list);
r.post('/', requirePermission(P.USER_CREATE), validate(v.create), c.create);
r.get('/:id', requirePermission(P.USER_READ), validate(v.byId), c.get);
r.patch('/:id', validate(v.update), c.update); // self-service or admin – enforced in service
r.post('/:id/deactivate', requirePermission(P.USER_DEACTIVATE), validate(v.byId), c.deactivate);
r.post('/:id/activate', requirePermission(P.USER_DEACTIVATE), validate(v.byId), c.activate);
r.post('/:id/reset-password', requirePermission(P.USER_UPDATE), validate(v.resetPassword), c.resetPassword);

module.exports = r;
