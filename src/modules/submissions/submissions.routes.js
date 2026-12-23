'use strict';

const { Router } = require('express');
const c = require('./submissions.controller');
const v = require('./submissions.validation');
const { validate } = require('../../middleware/validate');
const { requirePermission } = require('../../middleware/rbac');
const { PERMISSIONS: P } = require('../../config/permissions');

const r = Router();
r.get('/', requirePermission(P.SUBMISSION_WRITE), validate(v.list), c.list);
r.post('/', requirePermission(P.SUBMISSION_WRITE), validate(v.upsert), c.upsert); // create or replace for submission_date
r.get('/missing', requirePermission(P.SUBMISSION_REVIEW), validate(v.missing), c.missing);
r.get('/day', requirePermission(P.SUBMISSION_WRITE), validate(v.day), c.day);
r.get('/status', requirePermission(P.SUBMISSION_WRITE), validate(v.status), c.status);
r.get('/:id', requirePermission(P.SUBMISSION_WRITE), validate(v.byId), c.get);

module.exports = r;
