'use strict';

const { Router } = require('express');
const c = require('./notifications.controller');
const v = require('./notifications.validation');
const { validate } = require('../../middleware/validate');

// Notifications are always scoped to the authenticated user.
const r = Router();
r.get('/', validate(v.list), c.list);
r.get('/unread-count', c.unreadCount);
r.post('/read', validate(v.markRead), c.markRead);
r.post('/read-all', c.markAllRead);

module.exports = r;
