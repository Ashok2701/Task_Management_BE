'use strict';

const prisma = require('../../config/prisma');
const ApiError = require('../../utils/ApiError');
const audit = require('../../services/audit.service');
const notifications = require('../../services/notifications/notification.service');
const { toPrisma, envelope } = require('../../utils/pagination');
const { userMiniSelect } = require('../../utils/sanitize');
const { taskVisibilityWhere, canViewTask, canEditTask, managesTeam } = require('../../utils/scope');
const tasks = require('../tasks/tasks.service');

const include = {
  task: { select: { id: true, taskCode: true, title: true, status: true, teamId: true, clientId: true } },
  dependency: { select: { id: true, code: true, status: true } },
  raisedBy: { select: userMiniSelect },
  owner: { select: userMiniSelect },
  resolvedBy: { select: userMiniSelect },
};

/** Creates a blocker inside a transaction; marks the task BLOCKED and notifies stakeholders. */
async function createBlockerTx(tx, user, task, data) {
  const blocker = await tx.blocker.create({
    data: {
      taskId: task.id,
      dependencyId: data.dependencyId || null,
      raisedById: user.id,
      ownerId: data.ownerId || null,
      title: data.title,
      description: data.description,
      severity: data.severity || 'MEDIUM',
    },
    include,
  });
  if (!tasks.CLOSED.includes(task.status) && task.status !== 'BLOCKED') {
    await tx.task.update({ where: { id: task.id }, data: { status: 'BLOCKED' } });
    await tasks.activity(tx, task.id, user.id, 'STATUS_CHANGED', {
      field: 'status',
      oldValue: task.status,
      newValue: 'BLOCKED',
      meta: { reason: 'BLOCKER_RAISED', blockerId: blocker.id },
    });
  }
  await tasks.activity(tx, task.id, user.id, 'BLOCKER_RAISED', { newValue: data.title, meta: { blockerId: blocker.id } });
  const lead = await notifications.teamLeadId(task.teamId, tx);
  await notifications.notify(
    {
      userIds: [task.createdById, task.assignedToId, lead, data.ownerId],
      type: 'BLOCKER_RAISED',
      title: `Blocker on ${task.taskCode}: ${data.title}`,
      body: `${user.name} raised a ${data.severity || 'MEDIUM'} blocker${data.description ? `: ${data.description.slice(0, 300)}` : ''}`,
      entityType: 'TASK',
      entityId: task.id,
      exclude: [user.id],
    },
    tx
  );
  return blocker;
}

/** Resolves a blocker; when no open blockers remain a BLOCKED task returns to IN_PROGRESS. */
async function resolveBlockerTx(tx, user, blocker, resolution) {
  const updated = await tx.blocker.update({
    where: { id: blocker.id },
    data: { status: 'RESOLVED', resolution, resolvedById: user.id, resolvedAt: new Date() },
    include,
  });
  const task = await tx.task.findUnique({ where: { id: blocker.taskId } });
  await tasks.activity(tx, task.id, user.id, 'BLOCKER_RESOLVED', { oldValue: blocker.title, newValue: resolution });
  const remaining = await tx.blocker.count({ where: { taskId: task.id, status: 'OPEN' } });
  if (!remaining && task.status === 'BLOCKED') {
    await tx.task.update({ where: { id: task.id }, data: { status: 'IN_PROGRESS' } });
    await tasks.activity(tx, task.id, user.id, 'STATUS_CHANGED', {
      field: 'status',
      oldValue: 'BLOCKED',
      newValue: 'IN_PROGRESS',
      meta: { reason: 'ALL_BLOCKERS_RESOLVED' },
    });
  }
  await notifications.notify(
    {
      userIds: [task.createdById, task.assignedToId, blocker.raisedById, blocker.ownerId],
      type: 'BLOCKER_RESOLVED',
      title: `Blocker resolved on ${task.taskCode}`,
      body: `${user.name} resolved "${blocker.title}": ${resolution.slice(0, 300)}`,
      entityType: 'TASK',
      entityId: task.id,
      exclude: [user.id],
    },
    tx
  );
  return updated;
}

async function create(user, taskId, data, ctx) {
  const task = await tasks.getVisibleTask(user, taskId);
  if (tasks.CLOSED.includes(task.status)) throw ApiError.conflict('Cannot raise a blocker on a closed task');
  if (data.dependencyId && !task.dependencies.some((d) => d.id === data.dependencyId)) {
    throw ApiError.badRequest('Dependency does not belong to this task');
  }
  const blocker = await prisma.$transaction((tx) => createBlockerTx(tx, user, task, data));
  await audit.record(ctx, { action: 'BLOCKER_CREATE', entityType: 'BLOCKER', entityId: blocker.id, after: data });
  return blocker;
}

async function resolve(user, id, { resolution }, ctx) {
  const blocker = await prisma.blocker.findUnique({ where: { id } });
  if (!blocker) throw ApiError.notFound('Blocker');
  if (blocker.status === 'RESOLVED') throw ApiError.conflict('Blocker already resolved');
  const task = await tasks.loadTask(blocker.taskId);
  if (!canViewTask(user, task)) throw ApiError.notFound('Blocker');
  const allowed =
    blocker.raisedById === user.id || blocker.ownerId === user.id || canEditTask(user, task) || managesTeam(user, task.teamId);
  if (!allowed) throw ApiError.forbidden('You cannot resolve this blocker');
  const updated = await prisma.$transaction((tx) => resolveBlockerTx(tx, user, blocker, resolution));
  await audit.record(ctx, { action: 'BLOCKER_RESOLVE', entityType: 'BLOCKER', entityId: id, after: { resolution } });
  return updated;
}

async function listForTask(user, taskId) {
  await tasks.getVisibleTask(user, taskId);
  return prisma.blocker.findMany({ where: { taskId }, include, orderBy: { createdAt: 'desc' } });
}

async function list(user, q) {
  const taskWhere = { AND: [taskVisibilityWhere(user)] };
  if (q.teamId) taskWhere.AND.push({ teamId: q.teamId });
  if (q.clientId) taskWhere.AND.push({ clientId: q.clientId });
  const where = { task: taskWhere, ...(q.status && { status: q.status }), ...(q.severity && { severity: q.severity }) };
  const [items, total] = await prisma.$transaction([
    prisma.blocker.findMany({ where, include, orderBy: [{ status: 'asc' }, { createdAt: 'desc' }], ...toPrisma(q) }),
    prisma.blocker.count({ where }),
  ]);
  return envelope(items, total, q);
}

module.exports = { createBlockerTx, resolveBlockerTx, create, resolve, list, listForTask };
