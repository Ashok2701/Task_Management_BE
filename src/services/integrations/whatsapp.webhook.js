'use strict';

/**
 * WhatsApp Business Cloud API webhook.
 *  GET  – Meta verification handshake (hub.verify_token)
 *  POST – messages, authenticated with X-Hub-Signature-256 (HMAC-SHA256 of the raw body, app secret)
 */
const crypto = require('crypto');
const config = require('../../config');
const logger = require('../../config/logger');
const ApiError = require('../../utils/ApiError');
const inbound = require('./inbound.service');

function safeEqual(a, b) {
  const A = Buffer.from(a || '');
  const B = Buffer.from(b || '');
  return A.length === B.length && crypto.timingSafeEqual(A, B);
}

function verifyHandshake(req, res) {
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];
  if (mode === 'subscribe' && config.whatsapp.verifyToken && safeEqual(token, config.whatsapp.verifyToken)) {
    return res.status(200).type('text/plain').send(String(challenge));
  }
  throw ApiError.forbidden('Webhook verification failed');
}

function verifySignature(req) {
  if (!config.whatsapp.appSecret) throw new ApiError(503, 'INTEGRATION_DISABLED', 'WhatsApp webhook not configured');
  const sig = req.get('x-hub-signature-256') || '';
  const expected = `sha256=${crypto.createHmac('sha256', config.whatsapp.appSecret).update(req.rawBody || '').digest('hex')}`;
  if (!safeEqual(sig, expected)) throw ApiError.unauthorized('Invalid webhook signature', 'INVALID_SIGNATURE');
}

/** Extracts normalised text messages from a Cloud API payload. */
function parse(payload) {
  const out = [];
  for (const entry of payload?.entry || []) {
    for (const change of entry.changes || []) {
      const v = change.value || {};
      const names = Object.fromEntries((v.contacts || []).map((c) => [c.wa_id, c.profile?.name]));
      for (const msg of v.messages || []) {
        let body = null;
        if (msg.type === 'text') body = msg.text?.body;
        else if (msg.type === 'interactive') body = msg.interactive?.button_reply?.title || msg.interactive?.list_reply?.title;
        else if (['image', 'document', 'video', 'audio'].includes(msg.type)) body = msg[msg.type]?.caption || `[${msg.type} received]`;
        if (!body) continue;
        out.push({
          source: 'whatsapp',
          externalId: String(msg.id),
          sender: String(msg.from),
          senderName: names[msg.from] || null,
          recipient: v.metadata?.display_phone_number || v.metadata?.phone_number_id || null,
          body: String(body),
          receivedAt: msg.timestamp ? new Date(Number(msg.timestamp) * 1000) : new Date(),
          raw: { id: msg.id, type: msg.type, context: msg.context || null, phoneNumberId: v.metadata?.phone_number_id },
        });
      }
    }
  }
  return out;
}

async function receive(req, res) {
  verifySignature(req);
  const messages = parse(req.body);
  const results = [];
  for (const m of messages) {
    try {
      const r = await inbound.ingest(m);
      results.push({ externalId: m.externalId, messageId: r.message.message_id, drafted: !!r.draft, duplicate: !!r.duplicateDelivery });
    } catch (err) {
      logger.error('WhatsApp ingest failed', { externalId: m.externalId, err: err.message });
    }
  }
  // Always 200 for authenticated deliveries so Meta does not retry storms
  res.status(200).json({ received: messages.length, results });
}

module.exports = { verifyHandshake, receive, parse };
