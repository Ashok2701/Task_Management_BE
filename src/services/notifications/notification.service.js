'use strict';

/**
 * Notification engine on tema_nexus.notifications / notification_preferences.
 *
 * - In-app: one notifications row per recipient (status Unread).
 * - External: email / WhatsApp per notification_preferences(event_key) and only
 *   when the channel is enabled in config. Delivery runs after the surrounding
 *   transaction commits (tx.afterCommit from utils/db.withActor).
 *
 * NOTE: the database trigger trg_dependency_assignment_notify already notifies the
 * allocated employee and the team lead when a dependency is INSERTed, so the API
 * does not send those two notifications itself.
 */
const prisma = require('../../config/prisma');
const logger = require('../../config/logger');
const channels = require('./channels');

const EVENTS = Object.freeze({
  TASK_ASSIGNED: 'task.assigned',
  TASK_STATUS: 'task.status',
  TASK_UPDATED: 'task.updated',
  TASK_OVERDUE: 'task.overdue',
  TASK_VERIFICATION: 'task.verification',
  TASK_BLOCKED: 'task.blocked',
  DEPENDENCY_ASSIGNED: 'dependency.assigned',
  DEPENDENCY_STATUS: 'dependency.status',
  ISSUE_ASSIGNED: 'issue.assigned',
  ISSUE_STATUS: 'issue.status',
  MEETING_INVITE: 'meeting.invite',
  ACTION_ITEM_ASSIGNED: 'action_item.assigned',
  TASK_TRANSFERRED: 'task.transferred',
  TASK_COMMENT: 'task.comment',
  TASK_MENTION: 'task.mention',
  TASK_ESCALATED: 'task.escalated',
  SUBMISSION_MISSING: 'submission.missing',
  REMINDER: 'reminder',
  DRAFT_PENDING_REVIEW: 'intake.draft',
});

/**
 * @param {{userIds:string[], event:string, title:string, message:string, entityType?:string, entityId?:string, exclude?:string[]}} n
 * @param tx prisma client or transaction (from withActor)
 */
async function notify({ userIds, event, title, message, entityType, entityId, exclude = [] }, tx = prisma) {
  const skip = new Set(exclude.filter(Boolean));
  const ids = [...new Set(userIds.filter(Boolean))].filter((id) => !skip.has(id));
  if (!ids.length) return 0;
  const recipients = await tx.employees.findMany({
    where: { employee_id: { in: ids }, account_status: 'Active', deleted_at: null },
    select: {
      employee_id: true,
      email: true,
      employee_name: true,
      notification_preferences: { where: { event_key: event } },
    },
  });
  const enabled = channels.enabledChannels();
  for (const r of recipients) {
    const pref = r.notification_preferences[0];
    if (pref && !pref.in_app_enabled && !pref.email_enabled && !pref.whatsapp_enabled) continue;
    if (!pref || pref.in_app_enabled) {
      await tx.notifications.create({
        data: {
          employee_id: r.employee_id,
          title: title.slice(0, 250),
          message: message.slice(0, 4000),
          related_entity_type: entityType || null,
          related_entity_id: entityId || null,
        },
      });
    }
    const external = [];
    if (pref?.email_enabled && enabled.includes('EMAIL')) external.push('EMAIL');
    if (pref?.whatsapp_enabled && enabled.includes('WHATSAPP')) external.push('WHATSAPP');
    for (const ch of external) {
      const send = () =>
        channels
          .get(ch)
          .send(r, { title, body: message })
          .catch((err) => logger.warn('Notification delivery failed', { channel: ch, err: err.message }));
      if (typeof tx.afterCommit === 'function') tx.afterCommit(send);
      else send();
    }
  }
  return recipients.length;
}

async function teamLeadId(teamId, tx = prisma) {
  if (!teamId) return null;
  const t = await tx.teams.findUnique({ where: { team_id: teamId }, select: { team_lead_employee_id: true } });
  return t?.team_lead_employee_id || null;
}

async function list(employeeId, { status, page, pageSize }) {
  const where = { employee_id: employeeId, ...(status ? { status } : { status: { not: 'Archived' } }) };
  const [items, total, unread] = await prisma.$transaction([
    prisma.notifications.findMany({ where, orderBy: { created_at: 'desc' }, skip: (page - 1) * pageSize, take: pageSize }),
    prisma.notifications.count({ where }),
    prisma.notifications.count({ where: { employee_id: employeeId, status: 'Unread' } }),
  ]);
  return { data: items, meta: { page, pageSize, total, totalPages: Math.max(1, Math.ceil(total / pageSize)), unread } };
}

const unreadCount = (employeeId) => prisma.notifications.count({ where: { employee_id: employeeId, status: 'Unread' } });

async function setStatus(employeeId, ids, status) {
  const res = await prisma.notifications.updateMany({
    where: { employee_id: employeeId, notification_id: { in: ids }, ...(status === 'Read' ? { status: 'Unread' } : {}) },
    data: { status, ...(status === 'Read' ? { read_at: new Date() } : {}) },
  });
  return res.count;
}

async function markAllRead(employeeId) {
  const res = await prisma.notifications.updateMany({
    where: { employee_id: employeeId, status: 'Unread' },
    data: { status: 'Read', read_at: new Date() },
  });
  return res.count;
}

const getPreferences = (employeeId) =>
  prisma.notification_preferences.findMany({ where: { employee_id: employeeId }, orderBy: { event_key: 'asc' } });

async function setPreference(employeeId, eventKey, prefs) {
  return prisma.notification_preferences.upsert({
    where: { employee_id_event_key: { employee_id: employeeId, event_key: eventKey } },
    update: prefs,
    create: { employee_id: employeeId, event_key: eventKey, ...prefs },
  });
}

module.exports = { EVENTS, notify, teamLeadId, list, unreadCount, setStatus, markAllRead, getPreferences, setPreference };
