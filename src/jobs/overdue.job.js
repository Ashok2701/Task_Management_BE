'use strict';

/**
 * Overdue reminders: notifies the assignee, creator and Team Lead for tasks past
 * their due date, and the assignee + requester for overdue dependencies.
 * Re-notifies at most once per OVERDUE_RENOTIFY_HOURS per task.
 */
const prisma = require('../config/prisma');
const config = require('../config');
const notifications = require('../services/notifications/notification.service');

async function runOverdueCheck(now = new Date()) {
  const cutoff = new Date(now.getTime() - config.jobs.overdueRenotifyHours * 3600 * 1000);
  const overdue = await prisma.task.findMany({
    where: {
      deletedAt: null,
      dueDate: { lt: now },
      status: { notIn: ['COMPLETED', 'CANCELLED'] },
      OR: [{ lastOverdueNotifiedAt: null }, { lastOverdueNotifiedAt: { lt: cutoff } }],
    },
    select: { id: true, taskCode: true, title: true, dueDate: true, assignedToId: true, createdById: true, team: { select: { leadId: true } } },
    take: 500,
  });
  for (const t of overdue) {
    await prisma.$transaction(async (tx) => {
      await notifications.notify(
        {
          userIds: [t.assignedToId, t.createdById, t.team?.leadId],
          type: 'TASK_OVERDUE',
          title: `${t.taskCode} is overdue`,
          body: `"${t.title}" was due ${t.dueDate.toISOString().slice(0, 10)}`,
          entityType: 'TASK',
          entityId: t.id,
        },
        tx
      );
      await tx.task.update({ where: { id: t.id }, data: { lastOverdueNotifiedAt: now } });
    });
  }

  // Overdue dependencies – notified once per day using notification history as the marker
  const deps = await prisma.taskDependency.findMany({
    where: { dueDate: { lt: now }, status: { in: ['ASSIGNED', 'ACKNOWLEDGED', 'IN_PROGRESS', 'BLOCKED'] }, task: { deletedAt: null } },
    select: { id: true, code: true, assigneeId: true, requestedById: true, dueDate: true, team: { select: { leadId: true } } },
    take: 500,
  });
  let depCount = 0;
  for (const d of deps) {
    const recent = await prisma.notification.findFirst({
      where: { entityType: 'DEPENDENCY', entityId: d.id, type: 'TASK_OVERDUE', createdAt: { gt: cutoff } },
      select: { id: true },
    });
    if (recent) continue;
    depCount += 1;
    await notifications.notify({
      userIds: [d.assigneeId, d.requestedById, d.team?.leadId],
      type: 'TASK_OVERDUE',
      title: `Dependency ${d.code} is overdue`,
      body: `Due ${d.dueDate.toISOString().slice(0, 10)}`,
      entityType: 'DEPENDENCY',
      entityId: d.id,
    });
  }
  return { tasks: overdue.length, dependencies: depCount };
}

module.exports = { runOverdueCheck };
