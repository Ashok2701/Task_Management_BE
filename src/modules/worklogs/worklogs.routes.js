'use strict';

const { Router } = require('express');
const c = require('./worklogs.controller');
const v = require('./worklogs.validation');
const { validate } = require('../../middleware/validate');
const { requirePermission } = require('../../middleware/rbac');
const { PERMISSIONS: P } = require('../../config/permissions');

// Reading across tasks. Entries are written per task: POST /tasks/:id/updates or POST /submissions.
const r = Router();
r.get('/', requirePermission(P.SUBMISSION_WRITE), validate(v.list), c.list);
r.get('/summary', requirePermission(P.SUBMISSION_WRITE), validate(v.summary), c.summary);

module.exports = r;
