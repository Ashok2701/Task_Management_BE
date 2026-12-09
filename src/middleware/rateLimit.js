'use strict';

const { rateLimit } = require('express-rate-limit');
const config = require('../config');

const handler = (req, res, next, options) =>
  res.status(options.statusCode).json({
    error: { code: 'RATE_LIMITED', message: 'Too many requests, please try again later', requestId: req.id },
  });

const apiLimiter = rateLimit({
  windowMs: config.rateLimit.windowMs,
  limit: config.rateLimit.max,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler,
  skip: () => config.isTest,
});

// Stricter limit for credential endpoints (brute-force protection)
const authLimiter = rateLimit({
  windowMs: config.rateLimit.windowMs,
  limit: config.rateLimit.authMax,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler,
  skip: () => config.isTest && process.env.TEST_RATE_LIMIT !== 'true',
});

module.exports = { apiLimiter, authLimiter };
