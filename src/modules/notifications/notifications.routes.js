'use strict';

const { Router } = require('express');
const c = require('./notifications.controller');
const v = require('./notifications.validation');
const { validate } = require('../../middleware/validate');

// Notifications are always scoped to the authenticated employee.
const r = Router();
r.get('/', validate(v.list), c.list);
r.get('/unread-count', c.unreadCount);
r.post('/read', validate(v.ids), c.markRead);
r.post('/read-all', c.markAllRead);
r.post('/archive', validate(v.ids), c.archive);
r.get('/preferences', c.preferences);
r.put('/preferences/:eventKey', validate(v.preference), c.setPreference);

module.exports = r;
