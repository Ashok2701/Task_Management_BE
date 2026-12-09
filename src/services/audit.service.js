'use strict';

const prisma = require('../config/prisma');
const logger = require('../config/logger');

const REDACT = new Set(['passwordHash', 'password', 'token', 'tokenHash', 'accessToken', 'refreshToken']);

function redact(obj) {
  if (obj == null || typeof obj !== 'object') return obj;
  if (Array.isArray(obj)) return obj.map(redact);
  if (obj instanceof Date) return obj.toISOString();
  const out = {};
  for (const [k, v] of Object.entries(obj)) {
    if (REDACT.has(k)) out[k] = '[REDACTED]';
    else if (typeof v === 'bigint') out[k] = v.toString();
    else if (v && typeof v === 'object' && typeof v.toFixed === 'function' && v.constructor?.name === 'Decimal')
      out[k] = v.toString();
    else out[k] = v && typeof v === 'object' ? redact(v) : v;
  }
  return out;
}

/**
 * Write an audit entry. Never throws – auditing must not break the request,
 * but failures are logged loudly.
 *
 * @param {object} ctx   { actorId, ip, userAgent, requestId } – usually req.auditCtx
 * @param {object} entry { action, entityType, entityId, before, after }
 * @param {object} [tx]  optional prisma transaction client
 */
async function record(ctx, entry, tx = prisma) {
  try {
    await tx.auditLog.create({
      data: {
        actorId: ctx?.actorId || null,
        ip: ctx?.ip || null,
        userAgent: ctx?.userAgent ? String(ctx.userAgent).slice(0, 500) : null,
        requestId: ctx?.requestId || null,
        action: entry.action,
        entityType: entry.entityType,
        entityId: entry.entityId ? String(entry.entityId) : null,
        before: entry.before ? redact(entry.before) : undefined,
        after: entry.after ? redact(entry.after) : undefined,
      },
    });
  } catch (err) {
    if (tx !== prisma) throw err; // inside a transaction, let the caller roll back
    logger.error('Failed to write audit log', { err: err.message, action: entry.action });
  }
}

module.exports = { record, redact };
