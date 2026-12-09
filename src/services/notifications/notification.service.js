'use strict';

/**
 * Notification engine.
 *
 * notify() always creates in-app notifications (one row per recipient) and then
 * queues delivery on every *enabled* external channel (email / WhatsApp).
 * Channels are pluggable integration modules – see ./channels.
 */
const prisma = require('../../config/prisma');
const logger = require('../../config/logger');
const channels = require('./channels');

/**
 * @param {object} n
 * @param {string[]} n.userIds      recipients (duplicates / falsy / excluded ids removed)
 * @param {string}   n.type         NotificationType enum value
 * @param {string}   n.title
 * @param {string}   n.body
 * @param {string}   [n.entityType] e.g. TASK, DEPENDENCY
 * @param {string}   [n.entityId]
 * @param {string[]} [n.exclude]    usually the actor – people aren't notified about their own actions
 * @param {object}   [tx]           prisma transaction client
 * @returns {Promise<number>} number of notifications created
 */
async function notify({ userIds, type, title, body, entityType, entityId, exclude = [] }, tx = prisma) {
  const skip = new Set(exclude.filter(Boolean));
  const recipients = [...new Set(userIds.filter(Boolean))].filter((id) => !skip.has(id));
  if (!recipients.length) return 0;

  const active = await tx.user.findMany({
    where: { id: { in: recipients }, status: 'ACTIVE' },
    select: { id: true },
  });
  const enabled = channels.enabledChannels();
  let created = 0;
  for (const { id: userId } of active) {
    await tx.notification.create({
      data: {
        userId,
        type,
        title: title.slice(0, 200),
        body: body.slice(0, 2000),
        entityType,
        entityId,
        deliveries: enabled.length ? { create: enabled.map((channel) => ({ channel })) } : undefined,
      },
    });
    created += 1;
  }
  return created;
}

/** Team lead id for a team (or null). */
async function teamLeadId(teamId, tx = prisma) {
  if (!teamId) return null;
  const team = await tx.team.findUnique({ where: { id: teamId }, select: { leadId: true } });
  return team?.leadId || null;
}

async function list(userId, { unreadOnly, page, pageSize }) {
  const where = { userId, ...(unreadOnly ? { readAt: null } : {}) };
  const [items, total, unread] = await prisma.$transaction([
    prisma.notification.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.notification.count({ where }),
    prisma.notification.count({ where: { userId, readAt: null } }),
  ]);
  return {
    data: items,
    meta: { page, pageSize, total, totalPages: Math.max(1, Math.ceil(total / pageSize)), unread },
  };
}

const unreadCount = (userId) => prisma.notification.count({ where: { userId, readAt: null } });

async function markRead(userId, ids) {
  const res = await prisma.notification.updateMany({
    where: { userId, id: { in: ids }, readAt: null },
    data: { readAt: new Date() },
  });
  return res.count;
}

async function markAllRead(userId) {
  const res = await prisma.notification.updateMany({ where: { userId, readAt: null }, data: { readAt: new Date() } });
  return res.count;
}

/** Process queued external deliveries (called by the background job). */
async function processDeliveries(limit = 50) {
  const pending = await prisma.notificationDelivery.findMany({
    where: { status: 'PENDING', attempts: { lt: 5 } },
    include: { notification: { include: { user: { select: { email: true, phone: true, name: true } } } } },
    take: limit,
    orderBy: { createdAt: 'asc' },
  });
  for (const d of pending) {
    const channel = channels.get(d.channel);
    try {
      if (!channel || !channel.isEnabled()) {
        await prisma.notificationDelivery.update({ where: { id: d.id }, data: { status: 'SKIPPED' } });
        continue;
      }
      const result = await channel.send(d.notification.user, d.notification);
      await prisma.notificationDelivery.update({
        where: { id: d.id },
        data: {
          status: result?.skipped ? 'SKIPPED' : 'SENT',
          sentAt: new Date(),
          attempts: { increment: 1 },
          error: result?.reason || null,
        },
      });
    } catch (err) {
      logger.warn('Notification delivery failed', { id: d.id, channel: d.channel, err: err.message });
      await prisma.notificationDelivery.update({
        where: { id: d.id },
        data: {
          attempts: { increment: 1 },
          error: String(err.message).slice(0, 500),
          status: d.attempts + 1 >= 5 ? 'FAILED' : 'PENDING',
        },
      });
    }
  }
  return pending.length;
}

module.exports = { notify, teamLeadId, list, unreadCount, markRead, markAllRead, processDeliveries };
