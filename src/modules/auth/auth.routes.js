'use strict';

const { Router } = require('express');
const c = require('./auth.controller');
const v = require('./auth.validation');
const { validate } = require('../../middleware/validate');
const { authenticate } = require('../../middleware/auth');
const { authLimiter, refreshLimiter } = require('../../middleware/rateLimit');

const r = Router();

r.post('/login', authLimiter, validate(v.login), c.login);
r.post('/refresh', refreshLimiter, validate(v.refresh), c.refresh);
r.post('/logout', authenticate, validate(v.logout), c.logout);
r.get('/me', authenticate, c.me);
r.post('/change-password', authenticate, authLimiter, validate(v.changePassword), c.changePassword);

module.exports = r;
