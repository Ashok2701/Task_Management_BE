'use strict';

/**
 * Cross-team dependency workflow.
 *
 *  John (Full Stack) owns task T. He allocates a dependency on Paul (X3 team):
 *   → Paul and the X3 Team Lead are notified automatically
 *   → it appears in Paul's assigned list (scope=assigned) and the X3 lead's team list (scope=team)
 *   → John keeps visibility (requester + task owner); Management sees everything
 *  Paul moves it through ASSIGNED → ACKNOWLEDGED → IN_PROGRESS → (BLOCKED) → COMPLETED.
 *  Completing a dependency NEVER closes T – John is asked to verify and close T himself.
 */
const prisma = require('../../config/prisma');
const ApiError = require('../../utils/ApiError');
const audit = require('../../services/audit.service');
const notifications = require('../../services/notifications/notification.service');
const { nextDependencyCode } = require('../../utils/sequence');
const { toPrisma, envelope } = require('../../utils/pagination');
const { userMiniSelect } = require('../../utils/sanitize');
const { canViewTask, canEditTask, managesTeam, hasFullVisibility, taskVisibilityWhere } = require('../../utils/scope');
const tasks = require('../tasks/tasks.service');
const blockers = require('../blockers/blockers.service');

const OPEN = ['ASSIGNED', 'ACKNOWLEDGED', 'IN_PROGRESS', 'BLOCKED'];

const TRANSITIONS = {
  ASSIGNED: ['ACKNOWLEDGED', 'IN_PROGRESS', 'BLOCKED', 'COMPLETED', 'CANCELLED'],
  ACKNOWLEDGED: ['IN_PROGRESS', 'BLOCKED', 'COMPLETED', 'CANCELLED'],
  IN_PROGRESS: ['BLOCKED', 'COMPLETED', 'CANCELLED'],
  BLOCKED: ['IN_PROGRESS', 'COMPLETED', 'CANCELLED'],
  COMPLETED: ['IN_PROGRESS'], // requester reopens if the result is not acceptable
  CANCELLED: [],
};

// Statuses the dependency assignee side (assignee / their team lead) drives
const ASSIGNEE_SIDE = new Set(['ACKNOWLEDGED', 'IN_PROGRESS', 'BLOCKED', 'COMPLETED']);

const include = {
  task: {
    select: {
      id: true,
      taskCode: true,
      title: true,
      status: true,
      priority: true,
      dueDate: true,
      createdById: true,
      assignedToId: true,
      client: { select: { id: true, name: true, code: true } },
      team: { select: { id: true, name: true, code: true } },
    },
  },
  assignee: { select: userMiniSelect },
  requestedBy: { select: userMiniSelect },
  team: { select: { id: true, name: true, code: true, leadId: true } },
  blockers: { where: { status: 'OPEN' }, select: { id: true, title: true, severity: true } },
};

async function requiresLeadAcceptance(teamId) {
  const s = await prisma.systemSetting.findUnique({ where: { key: 'dependency.requireLeadAcceptance' } });
  const v = s?.value;
  if (v === true) return true;
  if (v && typeof v === 'object' && Array.isArray(v.teamIds)) return v.teamIds.includes(teamId);
  return false;
}

async function load(id) {
  const dep = await prisma.taskDependency.findUnique({ where: { id }, include });
  if (!dep) throw ApiError.notFound('Dependency');
  return dep;
}

async function loadVisible(user, id) {
  const dep = await load(id);
  const task = await tasks.loadTask(dep.taskId).catch(() => null);
  if (!task || !canViewTask(user, task)) throw ApiError.notFound('Dependency');
  return { dep, task };
}

function isAssigneeSide(user, dep) {
  return dep.assigneeId === user.id || managesTeam(user, dep.teamId) || user.role === 'ADMIN';
}
function isRequesterSide(user, dep, task) {
  return dep.requestedById === user.id || canEditTask(user, task) || user.role === 'ADMIN';
}

// ───────────────────────── create ─────────────────────────

async function create(user, taskId, body, ctx) {
  const task = await tasks.getVisibleTask(user, taskId);
  const isTaskAssignee = task.assignedToId === user.id || task.assignments.some((a) => a.assigneeId === user.id);
  if (!canEditTask(user, task) && !isTaskAssignee) throw ApiError.forbidden('You cannot add dependencies to this task');
  if (tasks.CLOSED.includes(task.status)) throw ApiError.conflict('Cannot add a dependency to a closed task');

  const assignee = await prisma.user.findUnique({
    where: { id: body.assigneeId },
    select: { id: true, name: true, status: true, teamId: true, ledTeams: { select: { id: true } } },
  });
  if (!assignee || assignee.status !== 'ACTIVE') throw ApiError.badRequest('Dependency assignee must be an active user');
  const teamId = body.teamId || assignee.teamId;
  if (!teamId) throw ApiError.badRequest('Assignee has no team; specify teamId');
  if (body.teamId && assignee.teamId !== body.teamId && !assignee.ledTeams.some((t) => t.id === body.teamId)) {
    throw ApiError.badRequest('Assignee is not a member or lead of the given team');
  }
  const team = await prisma.team.findUnique({ where: { id: teamId }, select: { id: true, name: true, leadId: true } });
  if (!team) throw ApiError.badRequest('Team not found');

  const needsAcceptance = await requiresLeadAcceptance(teamId);

  const dep = await prisma.$transaction(async (tx) => {
    const code = await nextDependencyCode(tx);
    const d = await tx.taskDependency.create({
      data: {
        code,
        taskId,
        requestedById: user.id,
        assigneeId: assignee.id,
        teamId,
        description: body.description,
        dueDate: body.dueDate ?? null,
        requiresLeadAcceptance: needsAcceptance,
      },
      include,
    });
    await tasks.activity(tx, taskId, user.id, 'DEPENDENCY_ADDED', {
      newValue: `${code} → ${assignee.name} (${team.name})`,
      meta: { dependencyId: d.id },
    });
    // 1) the dependency assignee
    await notifications.notify(
      {
        userIds: [assignee.id],
        type: 'DEPENDENCY_ASSIGNED',
        title: `Dependency ${code} assigned to you (${task.taskCode})`,
        body: `${user.name} needs: ${body.description.slice(0, 300)}${
          needsAcceptance ? ' – awaiting your Team Lead’s acceptance' : ''
        }`,
        entityType: 'DEPENDENCY',
        entityId: d.id,
        exclude: [user.id],
      },
      tx
    );
    // 2) the assignee team's lead
    await notifications.notify(
      {
        userIds: [team.leadId],
        type: 'DEPENDENCY_ASSIGNED',
        title: `${team.name}: new dependency ${code} for ${assignee.name}`,
        body: `${user.name} (${task.taskCode} – ${task.title}) allocated a dependency to ${assignee.name}${
          needsAcceptance ? '. Your acceptance is required.' : '.'
        }`,
        entityType: 'DEPENDENCY',
        entityId: d.id,
        exclude: [user.id, assignee.id],
      },
      tx
    );
    return d;
  });
  await audit.record(ctx, { action: 'DEPENDENCY_CREATE', entityType: 'DEPENDENCY', entityId: dep.id, after: dep });
  return dep;
}

// ───────────────────────── read ─────────────────────────

async function list(user, q) {
  const and = [];
  switch (q.scope) {
    case 'assigned':
      and.push({ assigneeId: user.id });
      break;
    case 'requested':
      and.push({ requestedById: user.id });
      break;
    case 'team': {
      const teams = hasFullVisibility(user) ? null : user.managedTeamIds || [];
      if (teams && !teams.length) throw ApiError.forbidden('You do not manage a team');
      if (q.teamId && teams && !teams.includes(q.teamId)) throw ApiError.forbidden('You do not manage this team');
      if (q.teamId) and.push({ teamId: q.teamId });
      else if (teams) and.push({ teamId: { in: teams } });
      break;
    }
    default: // all visible
      if (!hasFullVisibility(user)) {
        and.push({
          OR: [
            { assigneeId: user.id },
            { requestedById: user.id },
            { teamId: { in: user.managedTeamIds || [] } },
            { task: taskVisibilityWhere(user) },
          ],
        });
      }
      if (q.teamId) and.push({ teamId: q.teamId });
  }
  if (q.status) and.push({ status: { in: q.status } });
  if (q.open === 'true') and.push({ status: { in: OPEN } });
  and.push({ task: { deletedAt: null } });

  const where = { AND: and };
  const [items, total] = await prisma.$transaction([
    prisma.taskDependency.findMany({ where, include, orderBy: [{ dueDate: { sort: 'asc', nulls: 'last' } }, { createdAt: 'desc' }], ...toPrisma(q) }),
    prisma.taskDependency.count({ where }),
  ]);
  const now = Date.now();
  return envelope(
    items.map((d) => ({ ...d, isOverdue: !!d.dueDate && d.dueDate.getTime() < now && OPEN.includes(d.status) })),
    total,
    q
  );
}

async function get(user, id) {
  return (await loadVisible(user, id)).dep;
}

async function listForTask(user, taskId) {
  await tasks.getVisibleTask(user, taskId);
  return prisma.taskDependency.findMany({ where: { taskId }, include, orderBy: { createdAt: 'asc' } });
}

// ───────────────────────── changes ─────────────────────────

async function accept(user, id, ctx) {
  const { dep } = await loadVisible(user, id);
  if (!dep.requiresLeadAcceptance) throw ApiError.conflict('This dependency does not require Team Lead acceptance');
  if (dep.leadAcceptedAt) throw ApiError.conflict('Already accepted');
  if (!managesTeam(user, dep.teamId) && user.role !== 'ADMIN') throw ApiError.forbidden('Only the Team Lead can accept');
  const updated = await prisma.$transaction(async (tx) => {
    const d = await tx.taskDependency.update({
      where: { id },
      data: { leadAcceptedAt: new Date(), leadAcceptedById: user.id },
      include,
    });
    await tasks.activity(tx, dep.taskId, user.id, 'DEPENDENCY_ACCEPTED', { newValue: dep.code });
    await notifications.notify(
      {
        userIds: [dep.assigneeId, dep.requestedById],
        type: 'DEPENDENCY_STATUS',
        title: `${dep.code} accepted by ${user.name}`,
        body: `Team Lead accepted dependency ${dep.code}; work can start.`,
        entityType: 'DEPENDENCY',
        entityId: id,
        exclude: [user.id],
      },
      tx
    );
    return d;
  });
  await audit.record(ctx, { action: 'DEPENDENCY_ACCEPT', entityType: 'DEPENDENCY', entityId: id });
  return updated;
}

async function changeStatus(user, id, { status, note }, ctx) {
  const { dep, task } = await loadVisible(user, id);
  if (!TRANSITIONS[dep.status].includes(status)) {
    throw ApiError.conflict(`Cannot move dependency from ${dep.status} to ${status}`, {
      allowed: TRANSITIONS[dep.status],
    });
  }
  const reopening = dep.status === 'COMPLETED';
  if (status === 'CANCELLED' || reopening) {
    if (!isRequesterSide(user, dep, task)) throw ApiError.forbidden('Only the requester or task owner can do this');
  } else if (ASSIGNEE_SIDE.has(status)) {
    if (!isAssigneeSide(user, dep)) throw ApiError.forbidden('Only the dependency assignee or their Team Lead can do this');
    if (dep.requiresLeadAcceptance && !dep.leadAcceptedAt) {
      throw ApiError.conflict('Team Lead acceptance is required before work can start', undefined, 'LEAD_ACCEPTANCE_REQUIRED');
    }
  }

  const now = new Date();
  const patch = { status };
  if (status === 'ACKNOWLEDGED') patch.acknowledgedAt = now;
  if (status === 'IN_PROGRESS') {
    patch.startedAt = dep.startedAt || now;
    if (!dep.acknowledgedAt) patch.acknowledgedAt = now;
    if (reopening) patch.completedAt = null;
  }
  if (status === 'COMPLETED') Object.assign(patch, { completedAt: now, resolutionNote: note ?? dep.resolutionNote });
  if (status === 'CANCELLED') Object.assign(patch, { cancelledAt: now, resolutionNote: note ?? dep.resolutionNote });

  const updated = await prisma.$transaction(async (tx) => {
    const d = await tx.taskDependency.update({ where: { id }, data: patch, include });
    await tasks.activity(tx, dep.taskId, user.id, 'DEPENDENCY_STATUS', {
      field: dep.code,
      oldValue: dep.status,
      newValue: status,
      meta: { dependencyId: id, note },
    });

    // Blocked dependency → raise a linked blocker on the main task; unblocking resolves it
    if (status === 'BLOCKED') {
      await blockers.createBlockerTx(tx, user, task, {
        title: `Dependency ${dep.code} blocked`,
        description: note,
        severity: 'HIGH',
        dependencyId: id,
        ownerId: dep.assigneeId,
      });
    } else if (dep.status === 'BLOCKED') {
      const open = await tx.blocker.findMany({ where: { dependencyId: id, status: 'OPEN' } });
      for (const b of open) {
        await blockers.resolveBlockerTx(tx, user, b, note || `Dependency ${dep.code} moved to ${status}`);
      }
    }

    const lead = dep.team?.leadId;
    if (status === 'COMPLETED') {
      // Do NOT close the main task – ask the owner to verify.
      await notifications.notify(
        {
          userIds: [dep.requestedById, task.createdById, task.assignedToId],
          type: 'TASK_VERIFICATION',
          title: `${dep.code} completed – please verify ${task.taskCode}`,
          body: `${user.name} completed the dependency${note ? `: ${note.slice(0, 300)}` : ''}. The main task stays open until its owner verifies and closes it.`,
          entityType: 'TASK',
          entityId: task.id,
          exclude: [user.id],
        },
        tx
      );
      await notifications.notify(
        {
          userIds: [lead],
          type: 'DEPENDENCY_STATUS',
          title: `${dep.code} completed`,
          body: `${user.name} completed ${dep.code} for ${task.taskCode}`,
          entityType: 'DEPENDENCY',
          entityId: id,
          exclude: [user.id, dep.requestedById, task.createdById],
        },
        tx
      );
    } else if (status !== 'BLOCKED') {
      // (BLOCKED notifications are sent by the blocker module)
      const recipients =
        status === 'CANCELLED' || reopening ? [dep.assigneeId, lead] : [dep.requestedById, task.createdById];
      await notifications.notify(
        {
          userIds: recipients,
          type: 'DEPENDENCY_STATUS',
          title: `${dep.code} is now ${status.replace('_', ' ').toLowerCase()}`,
          body: `${user.name} moved ${dep.code} (${task.taskCode}) from ${dep.status} to ${status}${note ? `: ${note.slice(0, 300)}` : ''}`,
          entityType: 'DEPENDENCY',
          entityId: id,
          exclude: [user.id],
        },
        tx
      );
    }
    return d;
  });
  await audit.record(ctx, {
    action: 'DEPENDENCY_STATUS',
    entityType: 'DEPENDENCY',
    entityId: id,
    before: { status: dep.status },
    after: { status, note },
  });
  return updated;
}

async function update(user, id, body, ctx) {
  const { dep, task } = await loadVisible(user, id);
  if (!OPEN.includes(dep.status)) throw ApiError.conflict('Only open dependencies can be edited');
  const requester = isRequesterSide(user, dep, task);
  const teamLead = managesTeam(user, dep.teamId);
  if (!requester && !teamLead) throw ApiError.forbidden();

  const patch = {};
  if (body.description !== undefined) patch.description = body.description;
  if (body.dueDate !== undefined) patch.dueDate = body.dueDate;
  let newAssignee;
  if (body.assigneeId && body.assigneeId !== dep.assigneeId) {
    newAssignee = await prisma.user.findUnique({
      where: { id: body.assigneeId },
      select: { id: true, name: true, status: true, teamId: true },
    });
    if (!newAssignee || newAssignee.status !== 'ACTIVE') throw ApiError.badRequest('Assignee must be an active user');
    // Reassigning within the same team is the Team Lead's call; moving to another team re-targets the dependency
    patch.assigneeId = newAssignee.id;
    if (newAssignee.teamId && newAssignee.teamId !== dep.teamId) {
      if (!requester) throw ApiError.forbidden('Only the requester can move a dependency to another team');
      patch.teamId = newAssignee.teamId;
    }
    patch.status = 'ASSIGNED';
    patch.acknowledgedAt = null;
    patch.startedAt = null;
  }

  const updated = await prisma.$transaction(async (tx) => {
    const d = await tx.taskDependency.update({ where: { id }, data: patch, include });
    await tasks.activity(tx, dep.taskId, user.id, 'DEPENDENCY_UPDATED', { field: dep.code, meta: body });
    if (newAssignee) {
      await notifications.notify(
        {
          userIds: [newAssignee.id, d.team.leadId],
          type: 'DEPENDENCY_ASSIGNED',
          title: `Dependency ${dep.code} assigned to ${newAssignee.name}`,
          body: `${user.name} reassigned ${dep.code} (${task.taskCode}): ${d.description.slice(0, 300)}`,
          entityType: 'DEPENDENCY',
          entityId: id,
          exclude: [user.id],
        },
        tx
      );
      await notifications.notify(
        {
          userIds: [dep.assigneeId],
          type: 'DEPENDENCY_STATUS',
          title: `${dep.code} reassigned`,
          body: `${user.name} reassigned ${dep.code} to ${newAssignee.name}`,
          entityType: 'DEPENDENCY',
          entityId: id,
          exclude: [user.id],
        },
        tx
      );
    }
    return d;
  });
  await audit.record(ctx, { action: 'DEPENDENCY_UPDATE', entityType: 'DEPENDENCY', entityId: id, before: dep, after: patch });
  return updated;
}

module.exports = { TRANSITIONS, OPEN, create, list, get, listForTask, accept, changeStatus, update };
