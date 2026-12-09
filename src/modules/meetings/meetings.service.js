'use strict';

const prisma = require('../../config/prisma');
const ApiError = require('../../utils/ApiError');
const audit = require('../../services/audit.service');
const notifications = require('../../services/notifications/notification.service');
const { toPrisma, envelope } = require('../../utils/pagination');
const { userMiniSelect } = require('../../utils/sanitize');
const { hasFullVisibility } = require('../../utils/scope');
const tasks = require('../tasks/tasks.service');

const include = {
  client: { select: { id: true, name: true, code: true } },
  project: { select: { id: true, name: true, code: true } },
  organizer: { select: userMiniSelect },
  participants: { include: { user: { select: userMiniSelect } } },
  actionItems: {
    include: { owner: { select: userMiniSelect }, task: { select: { id: true, taskCode: true, status: true } } },
    orderBy: { createdAt: 'asc' },
  },
};

function visibilityWhere(user) {
  if (hasFullVisibility(user)) return {};
  return {
    OR: [
      { organizerId: user.id },
      { participants: { some: { userId: user.id } } },
      { actionItems: { some: { ownerId: user.id } } },
      ...(user.managedTeamIds?.length ? [{ organizer: { teamId: { in: user.managedTeamIds } } }] : []),
    ],
  };
}

async function loadVisible(user, id) {
  const m = await prisma.meeting.findFirst({ where: { id, ...visibilityWhere(user) }, include });
  if (!m) throw ApiError.notFound('Meeting');
  return m;
}

function canManage(user, m) {
  return m.organizerId === user.id || hasFullVisibility(user);
}

async function list(user, q) {
  const and = [visibilityWhere(user)];
  if (q.from || q.to) and.push({ scheduledAt: { ...(q.from && { gte: q.from }), ...(q.to && { lte: q.to }) } });
  if (q.clientId) and.push({ clientId: q.clientId });
  if (q.projectId) and.push({ projectId: q.projectId });
  if (q.status) and.push({ status: q.status });
  if (q.mine === 'true') and.push({ OR: [{ organizerId: user.id }, { participants: { some: { userId: user.id } } }] });
  const where = { AND: and };
  const [items, total] = await prisma.$transaction([
    prisma.meeting.findMany({
      where,
      include: {
        client: include.client,
        organizer: include.organizer,
        _count: { select: { participants: true, actionItems: true } },
      },
      orderBy: { scheduledAt: 'desc' },
      ...toPrisma(q),
    }),
    prisma.meeting.count({ where }),
  ]);
  return envelope(items, total, q);
}

async function notifyActionItem(tx, user, meeting, item) {
  if (!item.ownerId) return;
  await notifications.notify(
    {
      userIds: [item.ownerId],
      type: 'ACTION_ITEM_ASSIGNED',
      title: `Action item from "${meeting.title}"`,
      body: `${user.name}: ${item.description.slice(0, 300)}`,
      entityType: 'MEETING',
      entityId: meeting.id,
      exclude: [user.id],
    },
    tx
  );
}

async function create(user, body, ctx) {
  const { participantIds, actionItems = [], ...data } = body;
  if (data.projectId || data.clientId) Object.assign(data, await tasks.resolveClientProject(data));
  const ids = [...new Set(participantIds)];
  const meeting = await prisma.$transaction(async (tx) => {
    const m = await tx.meeting.create({
      data: {
        ...data,
        organizerId: user.id,
        participants: { create: ids.map((userId) => ({ userId })) },
        actionItems: { create: actionItems },
      },
      include,
    });
    await notifications.notify(
      {
        userIds: ids,
        type: 'MEETING_INVITE',
        title: `${data.type === 'CALL' ? 'Call' : 'Meeting'}: ${data.title}`,
        body: `${user.name} invited you for ${data.scheduledAt.toISOString()} (${data.durationMins} min)`,
        entityType: 'MEETING',
        entityId: m.id,
        exclude: [user.id],
      },
      tx
    );
    for (const ai of m.actionItems) await notifyActionItem(tx, user, m, ai);
    return m;
  });
  await audit.record(ctx, { action: 'MEETING_CREATE', entityType: 'MEETING', entityId: meeting.id, after: body });
  return meeting;
}

async function update(user, id, body, ctx) {
  const m = await loadVisible(user, id);
  if (!canManage(user, m)) throw ApiError.forbidden('Only the organizer can edit this meeting');
  const { participantIds, ...data } = body;
  if (data.projectId !== undefined || data.clientId !== undefined) Object.assign(data, await tasks.resolveClientProject(data, m));
  const updated = await prisma.$transaction(async (tx) => {
    if (participantIds) {
      const ids = [...new Set(participantIds)];
      const existing = new Set(m.participants.map((p) => p.userId));
      await tx.meetingParticipant.deleteMany({ where: { meetingId: id, userId: { notIn: ids } } });
      const added = ids.filter((u) => !existing.has(u));
      if (added.length) await tx.meetingParticipant.createMany({ data: added.map((userId) => ({ meetingId: id, userId })) });
      await notifications.notify(
        {
          userIds: added,
          type: 'MEETING_INVITE',
          title: `Meeting: ${m.title}`,
          body: `${user.name} added you to a meeting`,
          entityType: 'MEETING',
          entityId: id,
          exclude: [user.id],
        },
        tx
      );
    }
    return tx.meeting.update({ where: { id }, data, include });
  });
  await audit.record(ctx, { action: 'MEETING_UPDATE', entityType: 'MEETING', entityId: id, after: body });
  return updated;
}

async function recordAttendance(user, id, { attendees }, ctx) {
  const m = await loadVisible(user, id);
  if (!canManage(user, m)) throw ApiError.forbidden();
  await prisma.$transaction(
    attendees.map((a) =>
      prisma.meetingParticipant.upsert({
        where: { meetingId_userId: { meetingId: id, userId: a.userId } },
        update: { attended: a.attended },
        create: { meetingId: id, userId: a.userId, attended: a.attended },
      })
    )
  );
  await audit.record(ctx, { action: 'MEETING_ATTENDANCE', entityType: 'MEETING', entityId: id, after: attendees });
  return loadVisible(user, id);
}

async function addActionItem(user, meetingId, body, ctx) {
  const m = await loadVisible(user, meetingId);
  const isParticipant = m.participants.some((p) => p.userId === user.id);
  if (!canManage(user, m) && !isParticipant) throw ApiError.forbidden();
  const item = await prisma.$transaction(async (tx) => {
    const ai = await tx.meetingActionItem.create({ data: { ...body, meetingId }, include: include.actionItems.include });
    await notifyActionItem(tx, user, m, ai);
    return ai;
  });
  await audit.record(ctx, { action: 'ACTION_ITEM_CREATE', entityType: 'ACTION_ITEM', entityId: item.id, after: body });
  return item;
}

async function loadActionItem(user, id) {
  const ai = await prisma.meetingActionItem.findUnique({ where: { id }, include: { meeting: true } });
  if (!ai) throw ApiError.notFound('Action item');
  const m = await loadVisible(user, ai.meetingId).catch(() => null);
  if (!m) throw ApiError.notFound('Action item');
  return { ai, m };
}

async function updateActionItem(user, id, body, ctx) {
  const { ai, m } = await loadActionItem(user, id);
  if (!canManage(user, m) && ai.ownerId !== user.id) throw ApiError.forbidden();
  if (ai.ownerId === user.id && !canManage(user, m)) {
    const illegal = Object.keys(body).filter((k) => k !== 'status');
    if (illegal.length) throw ApiError.forbidden('Action item owners may only update status');
  }
  const updated = await prisma.$transaction(async (tx) => {
    const u = await tx.meetingActionItem.update({ where: { id }, data: body, include: include.actionItems.include });
    if (body.ownerId && body.ownerId !== ai.ownerId) await notifyActionItem(tx, user, m, u);
    return u;
  });
  await audit.record(ctx, { action: 'ACTION_ITEM_UPDATE', entityType: 'ACTION_ITEM', entityId: id, before: ai, after: body });
  return updated;
}

/** Converts a meeting action item into a main task (with duplicate protection). */
async function convertToTask(user, id, body, ctx) {
  const { ai, m } = await loadActionItem(user, id);
  if (!canManage(user, m) && ai.ownerId !== user.id) throw ApiError.forbidden();
  if (ai.taskId) throw ApiError.conflict('Action item already linked to a task', { taskId: ai.taskId });
  const data = {
    title: body.title || ai.description.slice(0, 200),
    description: `${ai.description}\n\nFrom ${m.type === 'CALL' ? 'call' : 'meeting'} "${m.title}" on ${m.scheduledAt.toISOString().slice(0, 10)}`,
    clientId: m.clientId,
    projectId: m.projectId,
    assignedToId: ai.ownerId,
    teamId: body.teamId,
    priority: body.priority,
    dueDate: ai.dueDate,
  };
  if (data.assignedToId && data.assignedToId !== user.id) {
    const owner = await prisma.user.findUnique({ where: { id: data.assignedToId }, select: { status: true } });
    if (owner?.status !== 'ACTIVE') data.assignedToId = null;
  }
  const candidates = await tasks.findDuplicateCandidates(user, data);
  if (candidates.length && !body.confirmDuplicate) {
    throw ApiError.conflict('Possible duplicate task found', { candidates }, 'DUPLICATE_SUSPECTED');
  }
  const task = await prisma.$transaction(async (tx) => {
    const t = await tasks.createTaskTx(tx, user, data, { source: 'MEETING', sourceReference: `action-item:${id}`, ctx });
    await tx.meetingActionItem.update({ where: { id }, data: { taskId: t.id, status: 'IN_PROGRESS' } });
    return t;
  });
  return tasks.get(user, task.id);
}

async function myActionItems(user, q) {
  const where = { ownerId: user.id, ...(q.status ? { status: q.status } : { status: { in: ['OPEN', 'IN_PROGRESS'] } }) };
  const [items, total] = await prisma.$transaction([
    prisma.meetingActionItem.findMany({
      where,
      include: { meeting: { select: { id: true, title: true, scheduledAt: true } }, task: { select: { id: true, taskCode: true } } },
      orderBy: [{ dueDate: { sort: 'asc', nulls: 'last' } }],
      ...toPrisma(q),
    }),
    prisma.meetingActionItem.count({ where }),
  ]);
  return envelope(items, total, q);
}

module.exports = {
  list,
  get: loadVisible,
  create,
  update,
  recordAttendance,
  addActionItem,
  updateActionItem,
  convertToTask,
  myActionItems,
};
