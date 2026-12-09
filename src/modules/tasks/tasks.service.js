'use strict';

const prisma = require('../../config/prisma');
const ApiError = require('../../utils/ApiError');
const audit = require('../../services/audit.service');
const notifications = require('../../services/notifications/notification.service');
const { nextTaskCode } = require('../../utils/sequence');
const { fingerprint, similarity } = require('../../utils/text');
const { toPrisma, envelope } = require('../../utils/pagination');
const { userMiniSelect } = require('../../utils/sanitize');
const { taskVisibilityWhere, canViewTask, canEditTask, canAssignTask, hasFullVisibility } = require('../../utils/scope');

const CLOSED = ['COMPLETED', 'CANCELLED'];
const OPEN_DEP = ['ASSIGNED', 'ACKNOWLEDGED', 'IN_PROGRESS', 'BLOCKED'];
const PRIORITY_ORDER = { CRITICAL: 4, HIGH: 3, MEDIUM: 2, LOW: 1 };

const listInclude = {
  client: { select: { id: true, code: true, name: true } },
  project: { select: { id: true, code: true, name: true } },
  team: { select: { id: true, code: true, name: true } },
  createdBy: { select: userMiniSelect },
  assignedTo: { select: userMiniSelect },
  _count: {
    select: {
      dependencies: { where: { status: { in: OPEN_DEP } } },
      blockers: { where: { status: 'OPEN' } },
      attachments: { where: { deletedAt: null } },
      updates: true,
    },
  },
};

const detailInclude = {
  ...listInclude,
  assignments: {
    where: { active: true },
    include: { assignee: { select: userMiniSelect }, assignedBy: { select: userMiniSelect } },
    orderBy: { assignedAt: 'asc' },
  },
  dependencies: {
    include: {
      assignee: { select: userMiniSelect },
      requestedBy: { select: userMiniSelect },
      team: { select: { id: true, code: true, name: true, leadId: true } },
    },
    orderBy: { createdAt: 'asc' },
  },
  blockers: {
    include: { raisedBy: { select: userMiniSelect }, owner: { select: userMiniSelect } },
    orderBy: { createdAt: 'desc' },
  },
  attachments: {
    where: { deletedAt: null },
    select: { id: true, originalName: true, mimeType: true, sizeBytes: true, createdAt: true, uploadedById: true },
  },
};

// ───────────────────────── helpers ─────────────────────────

function activity(tx, taskId, actorId, action, extra = {}) {
  return tx.taskActivity.create({
    data: {
      taskId,
      actorId,
      action,
      field: extra.field,
      oldValue: extra.oldValue == null ? null : String(extra.oldValue),
      newValue: extra.newValue == null ? null : String(extra.newValue),
      meta: extra.meta,
    },
  });
}

/** Loads a task with what is needed for authorisation checks. */
async function loadTask(id, tx = prisma) {
  const task = await tx.task.findUnique({
    where: { id },
    include: {
      assignments: { where: { active: true }, select: { assigneeId: true, active: true, role: true, id: true } },
      dependencies: { select: { id: true, assigneeId: true, requestedById: true, teamId: true, status: true } },
    },
  });
  if (!task || task.deletedAt) throw ApiError.notFound('Task');
  return task;
}

async function getVisibleTask(user, id) {
  const task = await loadTask(id);
  if (!canViewTask(user, task)) throw ApiError.notFound('Task'); // don't reveal existence
  return task;
}

async function resolveClientProject(data, current = {}) {
  const projectId = data.projectId !== undefined ? data.projectId : current.projectId;
  let clientId = data.clientId !== undefined ? data.clientId : current.clientId;
  if (projectId) {
    const project = await prisma.project.findUnique({ where: { id: projectId }, select: { clientId: true } });
    if (!project) throw ApiError.badRequest('Project not found');
    if (clientId && clientId !== project.clientId) throw ApiError.badRequest('Project does not belong to the given client');
    clientId = project.clientId;
  }
  if (clientId && data.clientId) {
    const c = await prisma.client.findUnique({ where: { id: clientId }, select: { status: true } });
    if (!c) throw ApiError.badRequest('Client not found');
  }
  return { clientId: clientId ?? null, projectId: projectId ?? null };
}

async function activeUser(id, label = 'User') {
  const u = await prisma.user.findUnique({ where: { id }, select: { id: true, status: true, teamId: true, name: true } });
  if (!u || u.status !== 'ACTIVE') throw ApiError.badRequest(`${label} must be an active user`);
  return u;
}

// ───────────────────────── duplicates ─────────────────────────

/**
 * Finds open main tasks that look like the same work item.
 * Same client/project → lower threshold. Non-visible matches are masked.
 */
async function findDuplicateCandidates(user, { title, description = '', clientId, projectId, excludeId }) {
  const fp = fingerprint(title, description);
  const since = new Date(Date.now() - 180 * 24 * 3600 * 1000);
  const rows = await prisma.task.findMany({
    where: {
      deletedAt: null,
      status: { notIn: CLOSED },
      createdAt: { gte: since },
      ...(excludeId ? { id: { not: excludeId } } : {}),
      ...(clientId ? { clientId } : {}),
    },
    select: {
      id: true,
      taskCode: true,
      title: true,
      status: true,
      fingerprint: true,
      clientId: true,
      projectId: true,
      teamId: true,
      createdById: true,
      assignedToId: true,
      deletedAt: true,
      assignments: { where: { active: true }, select: { assigneeId: true, active: true } },
      dependencies: { select: { assigneeId: true, requestedById: true, teamId: true } },
      team: { select: { name: true } },
    },
    orderBy: { createdAt: 'desc' },
    take: 2000,
  });
  const titleFp = fingerprint(title);
  const out = [];
  for (const t of rows) {
    let score = Math.max(similarity(fp, t.fingerprint), similarity(titleFp, fingerprint(t.title)));
    if (t.title.trim().toLowerCase() === title.trim().toLowerCase()) score = 1;
    const sameScope = (clientId && t.clientId === clientId) || (projectId && t.projectId === projectId);
    const threshold = sameScope ? 0.5 : 0.7;
    if (score >= threshold) {
      const visible = canViewTask(user, t);
      out.push({
        taskId: visible ? t.id : undefined,
        taskCode: t.taskCode,
        title: visible ? t.title : undefined,
        status: t.status,
        team: t.team?.name,
        score: Math.round(score * 100) / 100,
        visible,
      });
    }
  }
  return out.sort((a, b) => b.score - a.score).slice(0, 10);
}

// ───────────────────────── create ─────────────────────────

/**
 * Core task creation – shared by the REST API, meeting action items and intake drafts.
 * Runs inside the supplied transaction; caller is responsible for audit/notifications
 * unless `notify` is true.
 */
async function createTaskTx(tx, user, data, { source = 'MANUAL', sourceReference, ctx } = {}) {
  const taskCode = await nextTaskCode(tx);
  const assignedToId = data.assignedToId || null;
  let teamId = data.teamId;
  if (teamId === undefined || teamId === null) {
    if (assignedToId) teamId = (await tx.user.findUnique({ where: { id: assignedToId }, select: { teamId: true } }))?.teamId;
    teamId = teamId || user.teamId || null;
  }

  const task = await tx.task.create({
    data: {
      taskCode,
      title: data.title,
      description: data.description,
      clientId: data.clientId ?? null,
      projectId: data.projectId ?? null,
      createdById: user.id,
      assignedToId,
      teamId,
      priority: data.priority || 'MEDIUM',
      dueDate: data.dueDate ?? null,
      notes: data.notes ?? null,
      percentComplete: data.percentComplete ?? 0,
      status: 'OPEN',
      source,
      sourceReference: sourceReference ?? null,
      fingerprint: fingerprint(data.title, data.description),
    },
  });
  await activity(tx, task.id, user.id, 'CREATED', {
    meta: { source, sourceReference, duplicateConfirmed: data.duplicateConfirmedAgainst || undefined },
  });
  if (assignedToId) {
    await tx.taskAssignment.create({
      data: { taskId: task.id, assigneeId: assignedToId, assignedById: user.id, role: 'OWNER' },
    });
    await activity(tx, task.id, user.id, 'ASSIGNED', { field: 'assignedToId', newValue: assignedToId });
    const lead = await notifications.teamLeadId(teamId, tx);
    await notifications.notify(
      {
        userIds: [assignedToId],
        type: 'TASK_ASSIGNED',
        title: `New task ${taskCode} assigned to you`,
        body: `${user.name} assigned you "${data.title}"`,
        entityType: 'TASK',
        entityId: task.id,
        exclude: [user.id],
      },
      tx
    );
    await notifications.notify(
      {
        userIds: [lead],
        type: 'TASK_ASSIGNED',
        title: `Task ${taskCode} assigned in your team`,
        body: `${user.name} created "${data.title}" for your team`,
        entityType: 'TASK',
        entityId: task.id,
        exclude: [user.id, assignedToId],
      },
      tx
    );
  }
  await audit.record(ctx, { action: 'TASK_CREATE', entityType: 'TASK', entityId: task.id, after: task }, tx);
  return task;
}

async function create(user, body, ctx) {
  const { confirmDuplicate, ...data } = body;
  Object.assign(data, await resolveClientProject(data));
  if (data.assignedToId) await activeUser(data.assignedToId, 'Assignee');

  const candidates = await findDuplicateCandidates(user, data);
  if (candidates.length && !confirmDuplicate) {
    throw ApiError.conflict(
      'Possible duplicate task found. Review the candidates, add an update to the existing task, or resubmit with confirmDuplicate=true.',
      { candidates },
      'DUPLICATE_SUSPECTED'
    );
  }
  if (candidates.length) data.duplicateConfirmedAgainst = candidates.map((c) => c.taskCode);

  const task = await prisma.$transaction((tx) => createTaskTx(tx, user, data, { ctx }));
  return get(user, task.id);
}

// ───────────────────────── read ─────────────────────────

async function list(user, q) {
  const and = [taskVisibilityWhere(user)];
  if (q.status) and.push({ status: { in: q.status } });
  if (q.priority) and.push({ priority: { in: q.priority } });
  for (const f of ['clientId', 'projectId', 'teamId', 'assignedToId', 'createdById']) if (q[f]) and.push({ [f]: q[f] });
  if (q.q) {
    and.push({
      OR: [
        { title: { contains: q.q, mode: 'insensitive' } },
        { description: { contains: q.q, mode: 'insensitive' } },
        { taskCode: { contains: q.q, mode: 'insensitive' } },
      ],
    });
  }
  switch (q.view) {
    case 'assigned':
      and.push({ OR: [{ assignedToId: user.id }, { assignments: { some: { assigneeId: user.id, active: true } } }] });
      break;
    case 'created':
      and.push({ createdById: user.id });
      break;
    case 'team':
      and.push({ teamId: { in: [user.teamId, ...(user.managedTeamIds || [])].filter(Boolean) } });
      break;
    case 'dependencies':
      and.push({ dependencies: { some: { OR: [{ assigneeId: user.id }, { requestedById: user.id }] } } });
      break;
    default:
  }
  if (q.overdue === 'true') and.push({ dueDate: { lt: new Date() }, status: { notIn: CLOSED } });
  if (q.dueFrom || q.dueTo) and.push({ dueDate: { ...(q.dueFrom && { gte: q.dueFrom }), ...(q.dueTo && { lte: q.dueTo }) } });

  const where = { AND: and };
  const orderBy =
    q.sort === 'priority'
      ? [{ priority: q.order }, { createdAt: 'desc' }]
      : [{ [q.sort]: q.sort === 'dueDate' ? { sort: q.order, nulls: 'last' } : q.order }];

  const [items, total] = await prisma.$transaction([
    prisma.task.findMany({ where, include: listInclude, orderBy, ...toPrisma(q) }),
    prisma.task.count({ where }),
  ]);
  const now = Date.now();
  return envelope(
    items.map((t) => ({ ...t, isOverdue: !!t.dueDate && t.dueDate.getTime() < now && !CLOSED.includes(t.status) })),
    total,
    q
  );
}

async function get(user, id) {
  await getVisibleTask(user, id);
  const task = await prisma.task.findUnique({ where: { id }, include: detailInclude });
  const recentUpdates = await prisma.taskUpdate.findMany({
    where: { taskId: id },
    include: { author: { select: userMiniSelect } },
    orderBy: { createdAt: 'desc' },
    take: 10,
  });
  return {
    ...task,
    isOverdue: !!task.dueDate && task.dueDate < new Date() && !CLOSED.includes(task.status),
    recentUpdates,
    permissions: {
      canEdit: canEditTask(user, task),
      canAssign: canAssignTask(user, task),
      canClose: canClose(user, task),
    },
  };
}

/** Merged timeline of system activity + user updates. */
async function history(user, id) {
  await getVisibleTask(user, id);
  const [acts, updates] = await prisma.$transaction([
    prisma.taskActivity.findMany({ where: { taskId: id }, include: { actor: { select: userMiniSelect } } }),
    prisma.taskUpdate.findMany({ where: { taskId: id }, include: { author: { select: userMiniSelect } } }),
  ]);
  return [
    ...acts.map((a) => ({ kind: 'ACTIVITY', ...a })),
    ...updates.map((u) => ({ kind: 'UPDATE', ...u })),
  ].sort((a, b) => a.createdAt - b.createdAt);
}

// ───────────────────────── update ─────────────────────────

const TRACKED = ['title', 'description', 'clientId', 'projectId', 'teamId', 'priority', 'dueDate', 'notes', 'percentComplete'];

async function update(user, id, data, ctx) {
  const task = await getVisibleTask(user, id);
  if (!canEditTask(user, task)) throw ApiError.forbidden('You cannot edit this task');
  if (CLOSED.includes(task.status)) throw ApiError.conflict('Closed tasks cannot be edited; reopen the task first');

  if (data.assignedToId !== undefined) {
    throw ApiError.badRequest('Use POST /tasks/:id/assign to change the assignee');
  }
  if (data.clientId !== undefined || data.projectId !== undefined) {
    Object.assign(data, await resolveClientProject(data, task));
  }

  const changes = TRACKED.filter((f) => data[f] !== undefined && String(data[f] ?? '') !== String(task[f] ?? ''));
  if (!changes.length) return get(user, id);

  const patch = Object.fromEntries(changes.map((f) => [f, data[f]]));
  if (patch.title || patch.description) {
    patch.fingerprint = fingerprint(patch.title ?? task.title, patch.description ?? task.description);
  }
  if (patch.dueDate !== undefined) patch.lastOverdueNotifiedAt = null;

  await prisma.$transaction(async (tx) => {
    await tx.task.update({ where: { id }, data: patch });
    for (const f of changes) {
      const fmt = (v) => (v instanceof Date ? v.toISOString() : v);
      await activity(tx, id, user.id, 'UPDATED', { field: f, oldValue: fmt(task[f]), newValue: fmt(data[f]) });
    }
    await notifications.notify(
      {
        userIds: [task.createdById, task.assignedToId],
        type: 'TASK_UPDATED',
        title: `${task.taskCode} updated`,
        body: `${user.name} changed ${changes.join(', ')}`,
        entityType: 'TASK',
        entityId: id,
        exclude: [user.id],
      },
      tx
    );
  });
  await audit.record(ctx, { action: 'TASK_UPDATE', entityType: 'TASK', entityId: id, before: task, after: patch });
  return get(user, id);
}

// ───────────────────────── status & closure workflow ─────────────────────────

/**
 * Only the original task owner (creator) may verify & close the main task.
 * Admin/PMO may close administratively. Team Lead of the task's team may close
 * when the creator is no longer active.
 */
function canClose(user, task) {
  if (user.role === 'ADMIN') return true;
  return task.createdById === user.id;
}

async function changeStatus(user, id, { status, note }, ctx) {
  const task = await getVisibleTask(user, id);
  const isAssignee = task.assignedToId === user.id || task.assignments.some((a) => a.assigneeId === user.id);
  if (!canEditTask(user, task) && !isAssignee) throw ApiError.forbidden('You cannot change the status of this task');
  if (task.status === status) throw ApiError.conflict(`Task is already ${status}`);

  // Reopening
  if (CLOSED.includes(task.status)) {
    if (!['OPEN', 'IN_PROGRESS'].includes(status)) throw ApiError.conflict('Closed tasks can only be reopened to OPEN or IN_PROGRESS');
    if (!canClose(user, task) && !hasFullVisibility(user)) throw ApiError.forbidden('Only the task owner can reopen this task');
  }

  if (status === 'COMPLETED') {
    if (!canClose(user, task)) {
      throw ApiError.forbidden(
        'Only the original task owner can verify and close the main task. Set status to PENDING_VERIFICATION instead.'
      );
    }
    const openDeps = task.dependencies.filter((d) => OPEN_DEP.includes(d.status));
    const openBlockers = await prisma.blocker.count({ where: { taskId: id, status: 'OPEN' } });
    if (openDeps.length || openBlockers) {
      throw ApiError.conflict(
        'Task has open dependencies or blockers. Complete or cancel them before closing the task.',
        { openDependencies: openDeps.map((d) => d.id), openBlockers },
        'TASK_HAS_OPEN_ITEMS'
      );
    }
  }
  if (status === 'CANCELLED' && !(canClose(user, task) || hasFullVisibility(user) || user.managedTeamIds?.includes(task.teamId))) {
    throw ApiError.forbidden('Only the task owner, team lead or management can cancel a task');
  }

  const patch = { status };
  if (status === 'COMPLETED') Object.assign(patch, { completedAt: new Date(), percentComplete: 100 });
  if (CLOSED.includes(task.status)) patch.completedAt = null;

  await prisma.$transaction(async (tx) => {
    await tx.task.update({ where: { id }, data: patch });
    await tx.taskUpdate.create({
      data: {
        taskId: id,
        authorId: user.id,
        type: 'STATUS_CHANGE',
        message: note || `Status changed from ${task.status} to ${status}`,
        oldStatus: task.status,
        newStatus: status,
      },
    });
    await activity(tx, id, user.id, status === 'COMPLETED' ? 'CLOSED' : 'STATUS_CHANGED', {
      field: 'status',
      oldValue: task.status,
      newValue: status,
    });
    const lead = await notifications.teamLeadId(task.teamId, tx);
    const recipients =
      status === 'PENDING_VERIFICATION' ? [task.createdById] : [task.createdById, task.assignedToId, lead];
    await notifications.notify(
      {
        userIds: recipients,
        type: status === 'PENDING_VERIFICATION' ? 'TASK_VERIFICATION' : 'TASK_STATUS',
        title:
          status === 'PENDING_VERIFICATION'
            ? `${task.taskCode} is ready for your verification`
            : `${task.taskCode} is now ${status}`,
        body: `${user.name}: ${note || `status ${task.status} → ${status}`}`,
        entityType: 'TASK',
        entityId: id,
        exclude: [user.id],
      },
      tx
    );
  });
  await audit.record(ctx, {
    action: status === 'COMPLETED' ? 'TASK_CLOSE' : 'TASK_STATUS_CHANGE',
    entityType: 'TASK',
    entityId: id,
    before: { status: task.status },
    after: { status },
  });
  return get(user, id);
}

// ───────────────────────── updates ─────────────────────────

async function addUpdate(user, id, body, ctx) {
  const task = await getVisibleTask(user, id);
  if (CLOSED.includes(task.status) && body.type === 'PROGRESS') throw ApiError.conflict('Task is closed');
  const isParticipant = canEditTask(user, task) || canViewTask(user, task);
  if (!isParticipant) throw ApiError.forbidden();

  const upd = await prisma.$transaction(async (tx) => {
    const u = await tx.taskUpdate.create({
      data: {
        taskId: id,
        authorId: user.id,
        type: body.type,
        message: body.message,
        percentComplete: body.percentComplete,
        hoursSpent: body.hoursSpent,
      },
      include: { author: { select: userMiniSelect } },
    });
    if (body.type === 'PROGRESS' && body.percentComplete !== undefined) {
      const data = { percentComplete: body.percentComplete };
      if (task.status === 'OPEN' && body.percentComplete > 0) data.status = 'IN_PROGRESS';
      await tx.task.update({ where: { id }, data });
      await activity(tx, id, user.id, 'PROGRESS', {
        field: 'percentComplete',
        oldValue: task.percentComplete,
        newValue: body.percentComplete,
      });
    }
    await notifications.notify(
      {
        userIds: [task.createdById, task.assignedToId, ...task.assignments.map((a) => a.assigneeId)],
        type: 'TASK_UPDATED',
        title: `New ${body.type.toLowerCase()} on ${task.taskCode}`,
        body: `${user.name}: ${body.message.slice(0, 300)}`,
        entityType: 'TASK',
        entityId: id,
        exclude: [user.id],
      },
      tx
    );
    return u;
  });
  await audit.record(ctx, { action: 'TASK_UPDATE_ADD', entityType: 'TASK', entityId: id, after: { updateId: upd.id, type: body.type } });
  return upd;
}

async function listUpdates(user, id, q) {
  await getVisibleTask(user, id);
  const where = { taskId: id };
  const [items, total] = await prisma.$transaction([
    prisma.taskUpdate.findMany({
      where,
      include: { author: { select: userMiniSelect } },
      orderBy: { createdAt: 'desc' },
      ...toPrisma(q),
    }),
    prisma.taskUpdate.count({ where }),
  ]);
  return envelope(items, total, q);
}

// ───────────────────────── assignments ─────────────────────────

async function assign(user, id, { assigneeId, role, note }, ctx) {
  const task = await getVisibleTask(user, id);
  if (!canAssignTask(user, task)) throw ApiError.forbidden('You cannot assign this task');
  if (CLOSED.includes(task.status)) throw ApiError.conflict('Closed tasks cannot be reassigned');
  const assignee = await activeUser(assigneeId, 'Assignee');

  const result = await prisma.$transaction(async (tx) => {
    if (role === 'OWNER') {
      await tx.taskAssignment.updateMany({
        where: { taskId: id, role: 'OWNER', active: true },
        data: { active: false, endedAt: new Date() },
      });
      await tx.task.update({ where: { id }, data: { assignedToId: assigneeId } });
      await activity(tx, id, user.id, 'REASSIGNED', { field: 'assignedToId', oldValue: task.assignedToId, newValue: assigneeId });
    } else {
      const existing = await tx.taskAssignment.findFirst({ where: { taskId: id, assigneeId, role, active: true } });
      if (existing) throw ApiError.conflict('User already has this assignment');
      await activity(tx, id, user.id, 'ASSIGNED', { field: role, newValue: assigneeId });
    }
    const a = await tx.taskAssignment.create({
      data: { taskId: id, assigneeId, assignedById: user.id, role, note },
      include: { assignee: { select: userMiniSelect } },
    });
    const lead = await notifications.teamLeadId(assignee.teamId, tx);
    await notifications.notify(
      {
        userIds: [assigneeId],
        type: 'TASK_ASSIGNED',
        title: `${task.taskCode} assigned to you (${role.toLowerCase()})`,
        body: `${user.name} assigned you "${task.title}"${note ? `: ${note}` : ''}`,
        entityType: 'TASK',
        entityId: id,
        exclude: [user.id],
      },
      tx
    );
    await notifications.notify(
      {
        userIds: [lead],
        type: 'TASK_ASSIGNED',
        title: `${assignee.name} was assigned ${task.taskCode}`,
        body: `${user.name} assigned "${task.title}" to ${assignee.name}`,
        entityType: 'TASK',
        entityId: id,
        exclude: [user.id, assigneeId],
      },
      tx
    );
    return a;
  });
  await audit.record(ctx, { action: 'TASK_ASSIGN', entityType: 'TASK', entityId: id, after: { assigneeId, role } });
  return result;
}

async function listAssignments(user, id) {
  await getVisibleTask(user, id);
  return prisma.taskAssignment.findMany({
    where: { taskId: id },
    include: { assignee: { select: userMiniSelect }, assignedBy: { select: userMiniSelect } },
    orderBy: { assignedAt: 'asc' },
  });
}

async function endAssignment(user, id, assignmentId, ctx) {
  const task = await getVisibleTask(user, id);
  if (!canAssignTask(user, task)) throw ApiError.forbidden();
  const a = await prisma.taskAssignment.findFirst({ where: { id: assignmentId, taskId: id, active: true } });
  if (!a) throw ApiError.notFound('Assignment');
  await prisma.$transaction(async (tx) => {
    await tx.taskAssignment.update({ where: { id: assignmentId }, data: { active: false, endedAt: new Date() } });
    if (a.role === 'OWNER') await tx.task.update({ where: { id }, data: { assignedToId: null } });
    await activity(tx, id, user.id, 'UNASSIGNED', { field: a.role, oldValue: a.assigneeId });
  });
  await audit.record(ctx, { action: 'TASK_UNASSIGN', entityType: 'TASK', entityId: id, before: a });
}

async function remove(user, id, ctx) {
  const task = await loadTask(id);
  await prisma.$transaction(async (tx) => {
    await tx.task.update({ where: { id }, data: { deletedAt: new Date() } });
    await activity(tx, id, user.id, 'DELETED');
  });
  await audit.record(ctx, { action: 'TASK_DELETE', entityType: 'TASK', entityId: id, before: task });
}

module.exports = {
  CLOSED,
  OPEN_DEP,
  PRIORITY_ORDER,
  activity,
  loadTask,
  getVisibleTask,
  createTaskTx,
  findDuplicateCandidates,
  resolveClientProject,
  create,
  list,
  get,
  history,
  update,
  changeStatus,
  canClose,
  addUpdate,
  listUpdates,
  assign,
  listAssignments,
  endAssignment,
  remove,
};
