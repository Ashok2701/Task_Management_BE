'use strict';

const { Router } = require('express');
const { rateLimit } = require('express-rate-limit');
const whatsapp = require('./whatsapp.webhook');
const email = require('./email.webhook');

// Public (signature-authenticated) webhook endpoints
const r = Router();
r.use(rateLimit({ windowMs: 60 * 1000, limit: 600, standardHeaders: 'draft-7', legacyHeaders: false }));
r.get('/whatsapp/webhook', whatsapp.verifyHandshake);
r.post('/whatsapp/webhook', whatsapp.receive);
r.post('/email/inbound', email.receive);

module.exports = r;
