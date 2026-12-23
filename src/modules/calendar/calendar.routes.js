'use strict';

const { Router } = require('express');
const s = require('./calendar.service');
const v = require('./calendar.validation');
const { validate } = require('../../middleware/validate');
const { requirePermission } = require('../../middleware/rbac');
const { PERMISSIONS: P } = require('../../config/permissions');

const r = Router();
r.get('/', requirePermission(P.SUBMISSION_WRITE), validate(v.list), async (req, res) => res.json(await s.list(req.user, req.valid.query)));
r.post('/', requirePermission(P.CALENDAR_MANAGE), validate(v.create), async (req, res) =>
  res.status(201).json({ data: await s.create(req.user, req.body, req.auditCtx) }));
r.delete('/:id', requirePermission(P.CALENDAR_MANAGE), validate(v.byId), async (req, res) => {
  await s.remove(req.user, req.valid.params.id, req.auditCtx);
  res.status(204).end();
});

module.exports = r;
