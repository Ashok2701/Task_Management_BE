'use strict';

/**
 * Registry of external delivery channels. Each channel module exports:
 *   name: 'EMAIL' | 'WHATSAPP'
 *   isEnabled(): boolean
 *   send(user, notification): Promise<{ skipped?: boolean, reason?: string } | void>
 *
 * To add a channel (e.g. Teams, Slack) create a module and register it here,
 * then add the enum value to DeliveryChannel in prisma/schema.prisma.
 */
const email = require('./email.channel');
const whatsapp = require('./whatsapp.channel');

const registry = new Map([
  [email.name, email],
  [whatsapp.name, whatsapp],
]);

module.exports = {
  get: (name) => registry.get(name),
  enabledChannels: () => [...registry.values()].filter((c) => c.isEnabled()).map((c) => c.name),
  register: (channel) => registry.set(channel.name, channel),
};
