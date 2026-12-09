'use strict';

/**
 * Email delivery channel (configurable integration module).
 *
 * Disabled unless EMAIL_ENABLED=true. Uses nodemailer if it is installed
 * (`npm i nodemailer`); otherwise logs the message, which keeps the core API
 * free of a hard SMTP dependency.
 */
const config = require('../../../config');
const logger = require('../../../config/logger');

let transport;
function getTransport() {
  if (transport !== undefined) return transport;
  try {
    // eslint-disable-next-line global-require, import/no-unresolved
    const nodemailer = require('nodemailer');
    transport = nodemailer.createTransport({
      host: config.email.host,
      port: config.email.port || 587,
      secure: (config.email.port || 587) === 465,
      auth: config.email.user ? { user: config.email.user, pass: config.email.pass } : undefined,
    });
  } catch {
    transport = null;
  }
  return transport;
}

module.exports = {
  name: 'EMAIL',
  isEnabled: () => config.email.enabled && !!config.email.host,
  async send(user, notification) {
    if (!user?.email) return { skipped: true, reason: 'User has no email' };
    const t = getTransport();
    if (!t) {
      logger.info('EMAIL (nodemailer not installed – logged only)', { to: user.email, subject: notification.title });
      return { skipped: true, reason: 'nodemailer not installed' };
    }
    await t.sendMail({
      from: config.email.from,
      to: user.email,
      subject: `[TEMA NEXUS] ${notification.title}`,
      text: `${notification.body}\n\n— TEMA NEXUS`,
    });
    return undefined;
  },
};
