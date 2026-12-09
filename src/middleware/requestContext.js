'use strict';

const crypto = require('crypto');

/** Attaches a request id and an audit context to every request. */
function requestContext(req, res, next) {
  const incoming = req.get('x-request-id');
  req.id = incoming && /^[\w-]{1,64}$/.test(incoming) ? incoming : crypto.randomUUID();
  res.set('X-Request-Id', req.id);
  req.auditCtx = { ip: req.ip, userAgent: req.get('user-agent'), requestId: req.id, actorId: null };
  next();
}

module.exports = requestContext;
