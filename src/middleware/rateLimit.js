'use strict';

const { rateLimit, ipKeyGenerator } = require('express-rate-limit');
const jwt = require('jsonwebtoken');
const config = require('../config');

/**
 * Who a request is counted for. Employees of one office share one network address, so whoever is
 * signed in is counted as a person. Only requests without a valid sign-in are counted by address.
 */
const address = (req) => `ip:${ipKeyGenerator(req.ip || '')}`;

function employeeOf(req) {
  if (req.rateLimitEmployee !== undefined) return req.rateLimitEmployee;
  let id = null;
  const [scheme, token] = (req.get('authorization') || '').split(' ');
  if (scheme === 'Bearer' && token) {
    try {
      // An expired token still shows who is asking: the app sends a few of them before it renews the session.
      // It gives no access; that is decided later by authenticate().
      const p = jwt.verify(token, config.jwt.accessSecret, { algorithms: ['HS256'], issuer: config.jwt.issuer, audience: config.jwt.audience, ignoreExpiration: true });
      if (p.typ === 'access') id = p.sub;
    } catch {
      // not one of our tokens
    }
  }
  req.rateLimitEmployee = id;
  return id;
}

const limiter = (limit, message, options = {}) =>
  rateLimit({
    windowMs: config.rateLimit.windowMs,
    limit,
    keyGenerator: address,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    handler: (req, res, next, o) => res.status(o.statusCode).json({ error: { code: 'RATE_LIMITED', message, requestId: req.id } }),
    ...options,
  });

const skipInTests = () => config.isTest && process.env.TEST_RATE_LIMIT !== 'true';

// These two have limiters of their own, so ordinary use of the app can never block them (or the reverse)
const OWN_LIMIT = new Set(['/auth/login', '/auth/refresh']);
const hasOwnLimit = (req) => req.method === 'POST' && OWN_LIMIT.has(req.path.toLowerCase().replace(/\/+$/, ''));

const apiLimiter = limiter((req) => (employeeOf(req) ? config.rateLimit.userMax : config.rateLimit.max), 'Too many requests, please try again later', {
  skip: (req) => skipInTests() || hasOwnLimit(req),
  keyGenerator: (req) => (employeeOf(req) ? `employee:${employeeOf(req)}` : address(req)),
});

/**
 * Strict: stops guessing passwords. Only failed attempts count. The first limiter counts per account and
 * address, so one person's mistakes never block a colleague; the second stops trying many accounts from
 * one address. Attempts still being checked count too, so it must leave room for a whole office at 9 o'clock.
 */
const failedSignIns = { skip: skipInTests, skipSuccessfulRequests: true };
const tooMany = 'Too many failed sign-in attempts, please try again later';
const account = (req) => req.user?.id || String(req.body?.email || '').trim().toLowerCase().slice(0, 320);
const authLimiter = [
  limiter(config.rateLimit.authAddressMax, tooMany, failedSignIns),
  limiter(config.rateLimit.authMax, tooMany, { ...failedSignIns, keyGenerator: (req) => `${address(req)}|${account(req)}` }),
];

// Every page reload renews the session. A renewal that works needs a valid single-use token, so only failed ones count
const refreshLimiter = limiter(config.rateLimit.refreshMax, 'Too many session renewals, please try again later', { skip: skipInTests, skipSuccessfulRequests: true });

module.exports = { apiLimiter, authLimiter, refreshLimiter };
