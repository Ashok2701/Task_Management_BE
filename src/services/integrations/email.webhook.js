'use strict';

/**
 * Business email inbound webhook (provider-agnostic).
 *
 * Point your mail provider's inbound-parse / Graph subscription relay at
 * POST /api/v1/integrations/email/inbound with a normalised JSON body:
 *   { messageId, from, fromName?, to?, subject?, text, receivedAt? }
 *
 * Authentication: HMAC-SHA256 over `${X-Timestamp}.${rawBody}` with INBOUND_EMAIL_SECRET,
 * sent in X-Signature (hex). Requests older than 5 minutes are rejected (replay protection).
 */
const crypto = require('crypto');
const config = require('../../config');
const ApiError = require('../../utils/ApiError');
const { z } = require('zod');
const inbound = require('./inbound.service');

const schema = z.object({
  messageId: z.string().trim().min(3).max(500),
  from: z.email().toLowerCase(),
  fromName: z.string().trim().max(200).optional(),
  to: z.union([z.string(), z.array(z.string())]).optional(),
  subject: z.string().trim().max(500).optional(),
  text: z.string().min(1).max(100000),
  receivedAt: z.coerce.date().optional(),
});

function verify(req) {
  if (!config.email.inboundSecret) throw new ApiError(503, 'INTEGRATION_DISABLED', 'Email intake not configured');
  const ts = Number(req.get('x-timestamp'));
  if (!ts || Math.abs(Date.now() / 1000 - ts) > 300) throw ApiError.unauthorized('Stale or missing timestamp', 'INVALID_SIGNATURE');
  const expected = crypto
    .createHmac('sha256', config.email.inboundSecret)
    .update(`${ts}.`)
    .update(req.rawBody || '')
    .digest('hex');
  const got = Buffer.from(req.get('x-signature') || '');
  const exp = Buffer.from(expected);
  if (got.length !== exp.length || !crypto.timingSafeEqual(got, exp)) {
    throw ApiError.unauthorized('Invalid signature', 'INVALID_SIGNATURE');
  }
}

/** Strips quoted replies / signatures so only the new content is analysed. */
function cleanBody(text) {
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  const cut = lines.findIndex((l) => /^(On .+ wrote:|-----Original Message-----|From: .+|--\s*$|Sent from my)/.test(l.trim()));
  return (cut > 0 ? lines.slice(0, cut) : lines).filter((l) => !l.startsWith('>')).join('\n').trim();
}

async function receive(req, res) {
  verify(req);
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    throw ApiError.validation(parsed.error.issues.map((i) => ({ path: i.path.join('.'), message: i.message })));
  }
  const e = parsed.data;
  const r = await inbound.ingest({
    source: 'email',
    externalId: e.messageId,
    sender: e.from,
    senderName: e.fromName,
    recipient: Array.isArray(e.to) ? e.to.join(', ') : e.to,
    subject: e.subject,
    body: cleanBody(e.text) || e.text,
    receivedAt: e.receivedAt || new Date(),
    raw: { to: e.to, subject: e.subject },
  });
  res.status(r.duplicateDelivery ? 200 : 202).json({
    messageId: r.message.message_id,
    drafted: !!r.draft,
    duplicate: !!r.duplicateDelivery,
  });
}

module.exports = { receive, cleanBody };
