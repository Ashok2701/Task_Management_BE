'use strict';

/**
 * Overdue reminders (off until the setting reminders.overdue is enabled): notifies the assignee, creator and Team Lead for tasks past
 * their due date, and the allocated employee + requester + lead for overdue dependencies.
 * tema_nexus has no "last notified" column, so earlier overdue notifications are the
 * marker: each item is re-notified at most once per OVERDUE_RENOTIFY_HOURS.
 */
const prisma = require('../config/prisma');
const config = require('../config');
const settings = require('../services/settings.service');
const notifications = require('../services/notifications/notification.service');

const { notReminded, dayInfo } = require('../modules/calendar/calendar.service');
const { businessDate } = require('../utils/dates');

const OVERDUE_TITLE = 'is overdue';

async function recentlyNotified(entityType, entityId, cutoff) {
  const n = await prisma.notifications.findFirst({
    where: { related_entity_type: entityType, related_entity_id: entityId, title: { endsWith: OVERDUE_TITLE }, created_at: { gt: cutoff } },
    select: { notification_id: true },
  });
  return !!n;
}

async function runOverdueCheck(now = new Date()) {
  const cutoff = new Date(now.getTime() - config.jobs.overdueRenotifyHours * 3600 * 1000);
  const today = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));

  const away = await notReminded(businessDate(now)); // people on leave or exempt are not chased
  const present = (ids) => ids.filter((id) => id && !away.has(id));

  const overdue = await prisma.tasks.findMany({
    where: { deleted_at: null, due_date: { lt: today }, status: { notIn: ['Completed', 'Cancelled'] } },
    select: {
      task_id: true,
      task_number: true,
      task_title: true,
      due_date: true,
      assigned_to: true,
      created_by: true,
      team: { select: { team_lead_employee_id: true } },
    },
    orderBy: { due_date: 'asc' },
    take: 1000,
  });
  let taskCount = 0;
  for (const t of overdue) {
    if (await recentlyNotified('task', t.task_id, cutoff)) continue;
    taskCount += 1;
    await notifications.notify({
      userIds: present([t.assigned_to, t.created_by, t.team?.team_lead_employee_id]),
      event: notifications.EVENTS.TASK_OVERDUE,
      title: `${t.task_number} ${OVERDUE_TITLE}`,
      message: `"${t.task_title}" was due ${t.due_date.toISOString().slice(0, 10)}`,
      entityType: 'task',
      entityId: t.task_id,
    });
  }

  const deps = await prisma.task_dependencies.findMany({
    where: {
      due_date: { lt: today },
      status: { in: ['Assigned', 'Acknowledged', 'In_Progress', 'Blocked'] },
      main_task: { deleted_at: null },
    },
    select: {
      dependency_id: true,
      allocated_employee_id: true,
      assigned_by: true,
      due_date: true,
      main_task: { select: { task_number: true } },
      dependency_team: { select: { team_name: true, team_lead_employee_id: true } },
    },
    take: 1000,
  });
  let depCount = 0;
  for (const d of deps) {
    if (await recentlyNotified('task_dependency', d.dependency_id, cutoff)) continue;
    depCount += 1;
    await notifications.notify({
      userIds: present([d.allocated_employee_id, d.assigned_by, d.dependency_team?.team_lead_employee_id]),
      event: notifications.EVENTS.TASK_OVERDUE,
      title: `Dependency for ${d.main_task.task_number} (${d.dependency_team.team_name}) ${OVERDUE_TITLE}`,
      message: `Due ${d.due_date.toISOString().slice(0, 10)}`,
      entityType: 'task_dependency',
      entityId: d.dependency_id,
    });
  }
  return { tasks: taskCount, dependencies: depCount };
}

/** What the scheduler runs: nothing while switched off, on weekly days off and on holidays. */
async function runScheduledOverdueCheck(now = new Date()) {
  if (!(await settings.get('reminders.overdue')).enabled) return 'off';
  if (!(await dayInfo(businessDate(now))).is_working_day) return 'non-working day';
  return runOverdueCheck(now);
}

module.exports = { runOverdueCheck, runScheduledOverdueCheck };
