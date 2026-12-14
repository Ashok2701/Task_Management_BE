'use strict';

/**
 * WhatsApp Business (Cloud API) delivery channel – configurable integration module.
 * Disabled unless WHATSAPP_ENABLED=true and phone number id + access token are set.
 *
 * NOTE: WhatsApp only allows free-form messages inside the 24h customer-service
 * window; business-initiated messages need an approved template. Configure
 * WHATSAPP_TEMPLATE_NAME to use a template with a single body parameter.
 */
const config = require('../../../config');

module.exports = {
  name: 'WHATSAPP',
  isEnabled: () => config.whatsapp.enabled && !!config.whatsapp.phoneNumberId && !!config.whatsapp.accessToken,
  async send(user, notification) {
    // tema_nexus.employees has no phone column; a phone can be supplied by a
    // custom lookup (e.g. HR system) via user.phone. Without it, delivery is skipped.
    if (!user?.phone) return { skipped: true, reason: 'No phone number on record' };
    const to = user.phone.replace(/[^0-9]/g, '');
    const template = process.env.WHATSAPP_TEMPLATE_NAME;
    const text = `${notification.title}\n${notification.body}`.slice(0, 1000);
    const payload = template
      ? {
          messaging_product: 'whatsapp',
          to,
          type: 'template',
          template: {
            name: template,
            language: { code: process.env.WHATSAPP_TEMPLATE_LANG || 'en' },
            components: [{ type: 'body', parameters: [{ type: 'text', text }] }],
          },
        }
      : { messaging_product: 'whatsapp', to, type: 'text', text: { body: text } };

    const res = await fetch(`${config.whatsapp.apiUrl}/${config.whatsapp.phoneNumberId}/messages`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${config.whatsapp.accessToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) throw new Error(`WhatsApp API ${res.status}: ${(await res.text()).slice(0, 300)}`);
    return undefined;
  },
};
