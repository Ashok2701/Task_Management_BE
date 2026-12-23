'use strict';

const { Router } = require('express');
const c = require('./reminders.controller');
const v = require('./reminders.validation');
const { validate } = require('../../middleware/validate');
const { requirePermission } = require('../../middleware/rbac');
const { PERMISSIONS: P } = require('../../config/permissions');

const r = Router();
r.use(requirePermission(P.REMINDER_SEND));
r.get('/', validate(v.list), c.list);
r.post('/', validate(v.send), c.send);

module.exports = r;
