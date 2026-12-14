'use strict';

/**
 * The two intake tables share the same shape but differ in name, id column and
 * subject support. This adapter lets the rest of the code treat them uniformly.
 */
const SOURCES = {
  email: { model: 'incoming_emails', idField: 'incoming_email_id', work: 'Email', label: 'email', hasSubject: true },
  whatsapp: { model: 'incoming_whatsapp_messages', idField: 'incoming_whatsapp_id', work: 'WhatsApp', label: 'WhatsApp', hasSubject: false },
};

function source(key) {
  const s = SOURCES[String(key).toLowerCase()];
  if (!s) throw new Error(`Unknown intake source ${key}`);
  return s;
}

/** Adds `source` and a uniform `message_id` to a row. */
const shape = (key, row) => row && { source: key, message_id: row[SOURCES[key].idField], ...row };

module.exports = { SOURCES, source, shape };
