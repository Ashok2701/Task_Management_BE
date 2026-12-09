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
r.get('/messages/:id', validate(v.byId), c.getMessage);
r.post('/messages/:id/draft', validate(v.byId), c.draftFromMessage);
r.post('/messages/:id/ignore', validate(v.ignore), c.ignoreMessage);

r.get('/drafts', validate(v.listDrafts), c.listDrafts);
r.get('/drafts/:id', validate(v.byId), c.getDraft);
r.patch('/drafts/:id', validate(v.updateDraft), c.updateDraft);
r.post('/drafts/:id/confirm', validate(v.confirm), c.confirm);
r.post('/drafts/:id/merge', validate(v.merge), c.merge);
r.post('/drafts/:id/reject', validate(v.reject), c.reject);

module.exports = r;
