'use strict';

/**
 * Meetings on tema_nexus.meetings + meeting_participants, meeting_minutes
 * (one per meeting) and meeting_action_items (completed_at, optional task link).
 */
const prisma = require('../../config/prisma');
const ApiError = require('../../utils/ApiError');
const audit = require('../../services/audit.service');
const notifications = require('../../services/notifications/notification.service');
const { withActor } = require('../../utils/db');
const { toPrisma, envelope } = require('../../utils/pagination');
const { employeeMini, clientMini, projectMini } = require('../../utils/sanitize');
const { hasFullVisibility, hasFullControl } = require('../../utils/scope');
const tasks = require('../tasks/tasks.service');

const { EVENTS } = notifications;

const include = {
  client: { select: clientMini },
  project: { select: projectMini },
  organizer: { select: employeeMini },
  meeting_participants: { include: { employee: { select: employeeMini } } },
  meeting_minutes: { include: { recorder: { select: employeeMini } } },
  meeting_action_items: {
    include: { assignee: { select: employeeMini }, task: { select: { task_id: true, task_number: true, status: true } } },
    orderBy: { created_at: 'asc' },
  },
};

function visibilityWhere(user) {
  if (hasFullVisibility(user)) return {};
  return {
    OR: [
      { organizer_id: user.id },
      { meeting_participants: { some: { employee_id: user.id } } },
      { meeting_action_items: { some: { assigned_to: user.id } } },
      ...(user.managedTeamIds?.length ? [{ organizer: { team_id: { in: user.managedTeamIds } } }] : []),
    ],
  };
}

async function loadVisible(user, id) {
  const m = await prisma.meetings.findFirst({ where: { meeting_id: id, ...visibilityWhere(user) }, include });
  if (!m) throw ApiError.notFound('Meeting');
  return m;
}

const canManage = (user, m) => m.organizer_id === user.id || hasFullControl(user);

async function activeIds(ids, tx = prisma) {
  if (!ids?.length) return [];
  const rows = await tx.employees.findMany({
    where: { employee_id: { in: ids }, account_status: 'Active', deleted_at: null },
    select: { employee_id: true },
  });
  if (rows.length !== new Set(ids).size) throw ApiError.badRequest('All participants must be active employees');
  return rows.map((r) => r.employee_id);
}

async function list(user, q) {
  const and = [visibilityWhere(user)];
  if (q.from || q.to) and.push({ starts_at: { ...(q.from && { gte: q.from }), ...(q.to && { lte: q.to }) } });
  if (q.client_id) and.push({ client_id: q.client_id });
  if (q.project_id) and.push({ project_id: q.project_id });
  if (q.mine === 'true') and.push({ OR: [{ organizer_id: user.id }, { meeting_participants: { some: { employee_id: user.id } } }] });
  const where = { AND: and };
  const [items, total] = await prisma.$transaction([
    prisma.meetings.findMany({
      where,
      include: {
        client: include.client,
        organizer: include.organizer,
        _count: { select: { meeting_participants: true, meeting_action_items: true } },
      },
      orderBy: { starts_at: 'desc' },
      ...toPrisma(q),
    }),
    prisma.meetings.count({ where }),
  ]);
  return envelope(items, total, q);
}

const get = (user, id) => loadVisible(user, id);

async function notifyActionItem(tx, user, m, ai) {
  if (!ai.assigned_to) return;
  await notifications.notify(
    {
      userIds: [ai.assigned_to],
      event: EVENTS.ACTION_ITEM_ASSIGNED,
      title: `Action item from "${m.subject}"`,
      message: `${user.name}: ${ai.action_description.slice(0, 300)}`,
      entityType: 'meeting_action_item',
      entityId: ai.action_item_id,
      exclude: [user.id],
    },
    tx
  );
}

async function create(user, body, ctx) {
  const { participant_ids: participantIds = [], action_items: actionItems = [], minutes_text: minutes, ...data } = body;
  if (data.client_id !== undefined || data.project_id !== undefined) Object.assign(data, await tasks.resolveClientProject(data));
  const ids = await activeIds([...new Set(participantIds)]);
  const meeting = await withActor(user, async (tx) => {
    const m = await tx.meetings.create({ data: { ...data, organizer_id: user.id } });
    const all = [...new Set([user.id, ...ids])];
    await tx.meeting_participants.createMany({
      data: all.map((employee_id) => ({ meeting_id: m.meeting_id, employee_id, attendance_status: employee_id === user.id ? 'Accepted' : 'Invited' })),
    });
    if (minutes) await tx.meeting_minutes.create({ data: { meeting_id: m.meeting_id, minutes_text: minutes, recorded_by: user.id } });
    for (const ai of actionItems) {
      const row = await tx.meeting_action_items.create({ data: { ...ai, meeting_id: m.meeting_id } });
      await notifyActionItem(tx, user, m, row);
    }
    await notifications.notify(
      {
        userIds: ids,
        event: EVENTS.MEETING_INVITE,
        title: `Meeting: ${m.subject}`,
        message: `${user.name} invited you – ${m.starts_at.toISOString()}${m.meeting_location ? ` @ ${m.meeting_location}` : ''}`,
        entityType: 'meeting',
        entityId: m.meeting_id,
        exclude: [user.id],
      },
      tx
    );
    await audit.record(ctx, { action: 'MEETING_CREATE', entityType: 'meeting', entityId: m.meeting_id, after: body }, tx);
    return m;
  });
  return get(user, meeting.meeting_id);
}

async function update(user, id, body, ctx) {
  const m = await loadVisible(user, id);
  if (!canManage(user, m)) throw ApiError.forbidden('Only the organizer can edit this meeting');
  const { participant_ids: participantIds, ...data } = body;
  if (data.client_id !== undefined || data.project_id !== undefined) Object.assign(data, await tasks.resolveClientProject(data, m));
  if (data.ends_at && !data.starts_at && data.ends_at < m.starts_at) throw ApiError.badRequest('ends_at must be after starts_at');
  await withActor(user, async (tx) => {
    if (Object.keys(data).length) await tx.meetings.update({ where: { meeting_id: id }, data });
    if (participantIds) {
      const ids = await activeIds([...new Set(participantIds)], tx);
      const keep = new Set([m.organizer_id, ...ids].filter(Boolean));
      await tx.meeting_participants.deleteMany({ where: { meeting_id: id, employee_id: { notIn: [...keep] } } });
      const existing = new Set(m.meeting_participants.map((p) => p.employee_id));
      const added = ids.filter((x) => !existing.has(x));
      if (added.length) {
        await tx.meeting_participants.createMany({ data: added.map((employee_id) => ({ meeting_id: id, employee_id })), skipDuplicates: true });
        await notifications.notify(
          {
            userIds: added,
            event: EVENTS.MEETING_INVITE,
            title: `Meeting: ${data.subject || m.subject}`,
            message: `${user.name} invited you – ${(data.starts_at || m.starts_at).toISOString()}`,
            entityType: 'meeting',
            entityId: id,
            exclude: [user.id],
          },
          tx
        );
      }
    }
    await audit.record(ctx, { action: 'MEETING_UPDATE', entityType: 'meeting', entityId: id, after: body }, tx);
  });
  return get(user, id);
}

async function remove(user, id, ctx) {
  const m = await loadVisible(user, id);
  if (!canManage(user, m)) throw ApiError.forbidden('Only the organizer can delete this meeting');
  if (m.meeting_action_items.some((a) => a.task_id)) throw ApiError.conflict('Meeting has action items linked to tasks and cannot be deleted');
  await prisma.meetings.delete({ where: { meeting_id: id } });
  await audit.record(ctx, { action: 'MEETING_DELETE', entityType: 'meeting', entityId: id, before: { subject: m.subject, starts_at: m.starts_at } });
}

async function setMinutes(user, id, { minutes_text: text }, ctx) {
  const m = await loadVisible(user, id);
  const isParticipant = m.meeting_participants.some((p) => p.employee_id === user.id);
  if (!canManage(user, m) && !isParticipant) throw ApiError.forbidden();
  await prisma.meeting_minutes.upsert({
    where: { meeting_id: id },
    update: { minutes_text: text, recorded_by: user.id, recorded_at: new Date() },
    create: { meeting_id: id, minutes_text: text, recorded_by: user.id },
  });
  await audit.record(ctx, { action: 'MEETING_MINUTES', entityType: 'meeting', entityId: id });
  return get(user, id);
}

async function attendance(user, id, { attendees }, ctx) {
  const m = await loadVisible(user, id);
  const selfOnly = !canManage(user, m);
  if (selfOnly && attendees.some((a) => a.employee_id !== user.id)) throw ApiError.forbidden('You can only set your own attendance');
  const ids = await activeIds(attendees.map((a) => a.employee_id));
  await prisma.$transaction(
    attendees
      .filter((a) => ids.includes(a.employee_id))
      .map((a) =>
        prisma.meeting_participants.upsert({
          where: { meeting_id_employee_id: { meeting_id: id, employee_id: a.employee_id } },
          update: { attendance_status: a.attendance_status },
          create: { meeting_id: id, employee_id: a.employee_id, attendance_status: a.attendance_status },
        })
      )
  );
  await audit.record(ctx, { action: 'MEETING_ATTENDANCE', entityType: 'meeting', entityId: id, after: { attendees } });
  return get(user, id);
}

async function addActionItem(user, id, body, ctx) {
  const m = await loadVisible(user, id);
  if (body.assigned_to) await activeIds([body.assigned_to]);
  const ai = await withActor(user, async (tx) => {
    const row = await tx.meeting_action_items.create({ data: { ...body, meeting_id: id } });
    await notifyActionItem(tx, user, m, row);
    await audit.record(ctx, { action: 'ACTION_ITEM_CREATE', entityType: 'meeting_action_item', entityId: row.action_item_id, after: body }, tx);
    return row;
  });
  return ai;
}

async function loadActionItem(user, id) {
  const ai = await prisma.meeting_action_items.findUnique({ where: { action_item_id: id } });
  if (!ai) throw ApiError.notFound('Action item');
  if (ai.assigned_to === user.id) {
    const m = await prisma.meetings.findUnique({ where: { meeting_id: ai.meeting_id }, include });
    return { ai, m };
  }
  const m = await loadVisible(user, ai.meeting_id).catch(() => {
    throw ApiError.notFound('Action item');
  });
  return { ai, m };
}

async function updateActionItem(user, id, body, ctx) {
  const { ai, m } = await loadActionItem(user, id);
  if (!canManage(user, m) && ai.assigned_to !== user.id) throw ApiError.forbidden();
  const { completed, ...data } = body;
  if (completed !== undefined) data.completed_at = completed ? ai.completed_at || new Date() : null;
  if (data.assigned_to && data.assigned_to !== ai.assigned_to) await activeIds([data.assigned_to]);
  const updated = await withActor(user, async (tx) => {
    const row = await tx.meeting_action_items.update({ where: { action_item_id: id }, data });
    if (data.assigned_to && data.assigned_to !== ai.assigned_to) await notifyActionItem(tx, user, m, row);
    await audit.record(ctx, { action: 'ACTION_ITEM_UPDATE', entityType: 'meeting_action_item', entityId: id, before: ai, after: data }, tx);
    return row;
  });
  return updated;
}

async function convertToTask(user, id, body, ctx) {
  const { ai, m } = await loadActionItem(user, id);
  if (!canManage(user, m) && ai.assigned_to !== user.id) throw ApiError.forbidden();
  if (ai.task_id) throw ApiError.conflict('Action item already linked to a task', { task_id: ai.task_id });
  const data = {
    task_title: body.task_title || ai.action_description.slice(0, 300),
    task_description: `${ai.action_description}\n\nFrom meeting "${m.subject}" on ${m.starts_at.toISOString().slice(0, 10)}`,
    task_category: body.task_category,
    client_id: m.client_id,
    project_id: m.project_id,
    assigned_to: ai.assigned_to,
    team_id: body.team_id,
    priority: body.priority,
    due_date: ai.due_date,
  };
  if (data.assigned_to) {
    const e = await prisma.employees.findUnique({ where: { employee_id: data.assigned_to }, select: { account_status: true, deleted_at: true } });
    if (!e || e.deleted_at || e.account_status !== 'Active') data.assigned_to = null;
  }
  const candidates = await tasks.findDuplicateCandidates(user, data);
  if (candidates.length && !body.confirm_duplicate) throw ApiError.conflict('Possible duplicate task found', { candidates }, 'DUPLICATE_SUSPECTED');
  const task = await withActor(user, async (tx) => {
    const t = await tasks.createTaskTx(tx, user, data, {
      source: 'Meeting',
      ctx,
      duplicateOf: candidates.length ? candidates.map((c) => c.task_number) : undefined,
    });
    await tx.meeting_action_items.update({ where: { action_item_id: id }, data: { task_id: t.task_id } });
    return t;
  });
  return tasks.get(user, task.task_id);
}

async function myActionItems(user, q) {
  const where = { assigned_to: user.id, ...(q.open === 'true' ? { completed_at: null } : {}) };
  const [items, total] = await prisma.$transaction([
    prisma.meeting_action_items.findMany({
      where,
      include: {
        meeting: { select: { meeting_id: true, subject: true, starts_at: true } },
        task: { select: { task_id: true, task_number: true, status: true } },
      },
      orderBy: [{ due_date: { sort: 'asc', nulls: 'last' } }, { created_at: 'desc' }],
      ...toPrisma(q),
    }),
    prisma.meeting_action_items.count({ where }),
  ]);
  return envelope(items, total, q);
}

module.exports = {
  list,
  get,
  create,
  update,
  remove,
  setMinutes,
  attendance,
  addActionItem,
  updateActionItem,
  convertToTask,
  myActionItems,
};
