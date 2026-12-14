'use strict';

const net = require('net');
const { Prisma } = require('@prisma/client');
const prisma = require('../config/prisma');
const logger = require('../config/logger');

const REDACT = new Set(['password', 'password_hash', 'token', 'token_hash', 'accessToken', 'refreshToken']);
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function redact(obj) {
  if (obj == null || typeof obj !== 'object') return typeof obj === 'bigint' ? obj.toString() : obj;
  if (obj instanceof Date) return obj.toISOString();
  if (Array.isArray(obj)) return obj.map(redact);
  if (Prisma.Decimal.isDecimal(obj)) return Number(obj);
  const out = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v === undefined) continue; // JSON columns reject undefined
    out[k] = REDACT.has(k) ? '[REDACTED]' : redact(v);
  }
  return out;
}

/**
 * Append a row to tema_nexus.audit_logs. Never throws outside a transaction
 * (auditing must not break the request); inside one it lets the caller roll back.
 * entity_id is a uuid column – non-uuid identifiers are kept in new_values.entity_key.
 */
async function record(ctx, { action, entityType, entityId, before, after }, tx = prisma) {
  const isUuid = entityId && UUID.test(String(entityId));
  const newValues = after !== undefined || (entityId && !isUuid) ? { ...(redact(after) || {}), ...(entityId && !isUuid ? { entity_key: String(entityId) } : {}) } : undefined;
  try {
    await tx.audit_logs.create({
      data: {
        actor_employee_id: ctx?.actorId || null,
        action,
        entity_type: entityType,
        entity_id: isUuid ? String(entityId) : null,
        old_values: before !== undefined ? redact(before) : undefined,
        new_values: newValues,
        ip_address: ctx?.ip && net.isIP(String(ctx.ip).replace(/^::ffff:/, '')) ? String(ctx.ip).replace(/^::ffff:/, '') : null,
        user_agent: ctx?.userAgent ? String(ctx.userAgent).slice(0, 500) : null,
      },
    });
  } catch (err) {
    if (tx !== prisma) throw err;
    logger.error('Failed to write audit log', { err: err.message, action });
  }
}

module.exports = { record, redact };
