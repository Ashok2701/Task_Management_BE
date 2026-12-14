'use strict';

const { Router } = require('express');
const c = require('./intake.controller');
const v = require('./intake.validation');
const { validate } = require('../../middleware/validate');
const { requirePermission } = require('../../middleware/rbac');
const { PERMISSIONS: P } = require('../../config/permissions');

const r = Router();
r.use(requirePermission(P.INTAKE_REVIEW));

r.get('/messages', validate(v.listMessages), c.listMessages);
r.post('/messages', validate(v.manualMessage), c.manualMessage);
r.get('/messages/:source/:id', validate(v.msgParams), c.getMessage);
r.post('/messages/:source/:id/draft', validate(v.msgParams), c.draft);
r.patch('/messages/:source/:id/draft', validate(v.updateDraft), c.updateDraft);
r.post('/messages/:source/:id/confirm', validate(v.confirm), c.confirm);
r.post('/messages/:source/:id/merge', validate(v.merge), c.merge);
r.post('/messages/:source/:id/ignore', validate(v.ignore), c.ignore);

module.exports = r;
