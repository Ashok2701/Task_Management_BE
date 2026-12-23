'use strict';

const { rateLimit } = require('express-rate-limit');
const config = require('../config');

/** Every limiter counts on its own, per client address. */
const limiter = (limit, message, options = {}) =>
  rateLimit({
    windowMs: config.rateLimit.windowMs,
    limit,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    handler: (req, res, next, o) => res.status(o.statusCode).json({ error: { code: 'RATE_LIMITED', message, requestId: req.id } }),
    ...options,
  });

const skipInTests = () => config.isTest && process.env.TEST_RATE_LIMIT !== 'true';

// These two have a limiter of their own, so ordinary use of the app can never block them (or the reverse)
const OWN_LIMIT = new Set(['/auth/login', '/auth/refresh']);
const hasOwnLimit = (req) => req.method === 'POST' && OWN_LIMIT.has(req.path.toLowerCase().replace(/\/+$/, ''));

const apiLimiter = limiter(config.rateLimit.max, 'Too many requests, please try again later', {
  skip: (req) => skipInTests() || hasOwnLimit(req),
});

// Strict: stops guessing passwords. Only failed attempts count, so a whole office can sign in at 9 o'clock
const authLimiter = limiter(config.rateLimit.authMax, 'Too many failed sign-in attempts, please try again later', {
  skip: skipInTests,
  skipSuccessfulRequests: true,
});

// Generous: every page reload renews the session, often from one shared office address
const refreshLimiter = limiter(config.rateLimit.refreshMax, 'Too many session renewals, please try again later', { skip: skipInTests });

module.exports = { apiLimiter, authLimiter, refreshLimiter };
