'use strict';

const { Router } = require('express');
const c = require('./attachments.controller');
const s = require('./attachments.service');
const v = require('./attachments.validation');
const { validate } = require('../../middleware/validate');
const { requirePermission } = require('../../middleware/rbac');
const { upload, verifyUploads } = require('../../middleware/upload');
const { PERMISSIONS: P } = require('../../config/permissions');

const r = Router();

// Authorise against the target entity BEFORE accepting any bytes.
const preAuthorize = async (req, res, next) => {
  await s.authorize(req.user, req.valid.params.entityType, req.valid.params.entityId, 'write');
  next();
};

r.post(
  '/:entityType/:entityId',
  requirePermission(P.ATTACHMENT_WRITE),
  validate(v.target),
  preAuthorize,
  upload.array('files', 5),
  verifyUploads,
  c.upload
);
r.get('/:id/download', validate(v.byId), c.download);
r.get('/:entityType/:entityId', validate(v.target), c.list);
r.delete('/:id', requirePermission(P.ATTACHMENT_WRITE), validate(v.byId), c.remove);

module.exports = r;
