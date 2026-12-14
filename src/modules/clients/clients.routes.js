'use strict';

const { Router } = require('express');
const c = require('./clients.controller');
const v = require('./clients.validation');
const { validate } = require('../../middleware/validate');
const { requirePermission } = require('../../middleware/rbac');
const { PERMISSIONS: P } = require('../../config/permissions');

const r = Router();
r.get('/', requirePermission(P.CLIENT_READ), validate(v.list), c.list);
r.post('/', requirePermission(P.CLIENT_WRITE), validate(v.create), c.create);
r.get('/:id', requirePermission(P.CLIENT_READ), validate(v.byId), c.get);
r.patch('/:id', requirePermission(P.CLIENT_WRITE), validate(v.update), c.update);
r.delete('/:id', requirePermission(P.CLIENT_WRITE), validate(v.byId), c.remove);

module.exports = r;
