'use strict';

/**
 * Issues / blockers on tema_nexus.issues (+ issue_updates).
 * An issue may stand alone (client/project problem) or hang off a task. Raising it
 * with block_task=true also flags the task as blocked until the issue is resolved.
 */
const prisma = require('../../config/prisma');
const ApiError = require('../../utils/ApiError');
const audit = require('../../services/audit.service');
const notifications = require('../../services/notifications/notification.service');
const { withActor } = require('../../utils/db');
const { nextIssueNumber } = require('../../utils/sequence');
const { toPrisma, envelope } = require('../../utils/pagination');
const { employeeMini, clientMini, projectMini } = require('../../utils/sanitize');
const { hasFullVisibility, hasFullControl, taskVisibilityWhere, canViewTask, canEditTask } = require('../../utils/scope');
const { atLeast } = require('../../config/permissions');
const { label } = require('../../utils/enums');
const tasks = require('../tasks/tasks.service');

const { EVENTS } = notifications;
const OPEN = tasks.OPEN_ISSUE;
const DONE = ['Resolved', 'Closed'];

const include = {
  task: { select: { task_id: true, task_number: true, task_title: true, status: true, team_id: true } },
  client: { select: clientMini },
  project: { select: projectMini },
  reporter: { select: employeeMini },
  assignee: { select: employeeMini },
};

const blockReason = (issue) => `Issue ${issue.issue_number}: ${issue.title}`.slice(0, 4000);

function visibilityWhere(user) {
  if (hasFullVisibility(user)) return {};
  const or = [{ reported_by: user.id }, { assigned_to: user.id }, { task: taskVisibilityWhere(user) }];
  if (atLeast(user.role, 'TEAM_LEAD')) or.push({ task_id: null });
  return { OR: or };
}

async function loadVisible(user, id) {
  const issue = await prisma.issues.findUnique({ where: { issue_id: id }, include });
  if (!issue) throw ApiError.notFound('Issue');
  if (hasFullVisibility(user) || issue.reported_by === user.id || issue.assigned_to === user.id) return issue;
  if (issue.task_id) {
    const task = await tasks.loadTask(issue.task_id).catch(() => null);
    if (task && canViewTask(user, task)) return issue;
  } else if (atLeast(user.role, 'TEAM_LEAD')) return issue;
  throw ApiError.notFound('Issue');
}

async function canEdit(user, issue) {
  if (hasFullControl(user) || issue.reported_by === user.id || issue.assigned_to === user.id) return true;
  if (issue.task_id) {
    const task = await tasks.loadTask(issue.task_id).catch(() => null);
    return !!task && canEditTask(user, task);
  }
  return atLeast(user.role, 'TEAM_LEAD');
}

async function create(user, body, ctx) {
  const { block_task: blockTask, ...data } = body;
  let task = null;
  if (data.task_id) {
    task = await tasks.getVisibleTask(user, data.task_id);
    data.client_id = data.client_id ?? task.client_id;
    data.project_id = data.project_id ?? task.project_id;
  } else if (blockTask) throw ApiError.badRequest('block_task needs a task');
  if (data.client_id !== undefined || data.project_id !== undefined) Object.assign(data, await tasks.resolveClientProject(data));
  if (data.assigned_to) await tasks.activeEmployee(data.assigned_to, 'Assignee');

  const issue = await withActor(user, async (tx) => {
    const i = await tx.issues.create({
      data: { ...data, issue_number: await nextIssueNumber(tx), reported_by: user.id },
      include,
    });
    await tx.issue_updates.create({ data: { issue_id: i.issue_id, employee_id: user.id, update_text: 'Issue raised', new_status: 'Open' } });
    if (blockTask && task && !task.is_blocked) {
      await tx.tasks.update({ where: { task_id: task.task_id }, data: { is_blocked: true, blocker_reason: blockReason(i) } });
    }
    const lead = task ? await notifications.teamLeadId(task.team_id, tx) : null;
    await notifications.notify(
      {
        userIds: [data.assigned_to, task?.created_by, task?.assigned_to, lead],
        event: data.assigned_to ? EVENTS.ISSUE_ASSIGNED : EVENTS.TASK_BLOCKED,
        title: `${i.issue_number} raised${task ? ` on ${task.task_number}` : ''}`,
        message: `${user.name}: ${i.title}`,
        entityType: 'issue',
        entityId: i.issue_id,
        exclude: [user.id],
      },
      tx
    );
    await audit.record(ctx, { action: 'ISSUE_CREATE', entityType: 'issue', entityId: i.issue_id, after: { ...data, block_task: blockTask } }, tx);
    return i;
  });
  return get(user, issue.issue_id);
}

async function list(user, q) {
  const and = [visibilityWhere(user)];
  if (q.status) and.push({ status: { in: q.status } });
  if (q.open === 'true') and.push({ status: { in: OPEN } });
  if (q.priority) and.push({ priority: { in: q.priority } });
  for (const f of ['task_id', 'client_id', 'project_id', 'assigned_to', 'reported_by']) if (q[f]) and.push({ [f]: q[f] });
  if (q.mine === 'true') and.push({ OR: [{ assigned_to: user.id }, { reported_by: user.id }] });
  if (q.q) {
    and.push({
      OR: [
        { title: { contains: q.q, mode: 'insensitive' } },
        { description: { contains: q.q, mode: 'insensitive' } },
        { issue_number: { contains: q.q, mode: 'insensitive' } },
      ],
    });
  }
  const where = { AND: and };
  const [items, total] = await prisma.$transaction([
    prisma.issues.findMany({ where, include, orderBy: [{ created_at: 'desc' }], ...toPrisma(q) }),
    prisma.issues.count({ where }),
  ]);
  return envelope(items, total, q);
}

async function get(user, id) {
  const issue = await loadVisible(user, id);
  const updates = await prisma.issue_updates.findMany({
    where: { issue_id: id },
    include: { employee: { select: employeeMini } },
    orderBy: { created_at: 'asc' },
  });
  return { ...issue, issue_updates: updates, permissions: { can_edit: await canEdit(user, issue) } };
}

async function listForTask(user, taskId) {
  await tasks.getVisibleTask(user, taskId);
  return prisma.issues.findMany({ where: { task_id: taskId }, include, orderBy: { created_at: 'desc' } });
}

async function update(user, id, data, ctx) {
  const issue = await loadVisible(user, id);
  if (!(await canEdit(user, issue))) throw ApiError.forbidden();
  if (data.client_id !== undefined || data.project_id !== undefined) Object.assign(data, await tasks.resolveClientProject(data, issue));
  if (data.assigned_to) await tasks.activeEmployee(data.assigned_to, 'Assignee');
  await withActor(user, async (tx) => {
    await tx.issues.update({ where: { issue_id: id }, data });
    if (data.assigned_to && data.assigned_to !== issue.assigned_to) {
      await notifications.notify(
        {
          userIds: [data.assigned_to],
          event: EVENTS.ISSUE_ASSIGNED,
          title: `${issue.issue_number} assigned to you`,
          message: `${user.name} assigned you "${issue.title}"`,
          entityType: 'issue',
          entityId: id,
          exclude: [user.id],
        },
        tx
      );
    }
    await audit.record(ctx, { action: 'ISSUE_UPDATE', entityType: 'issue', entityId: id, before: issue, after: data }, tx);
  });
  return get(user, id);
}

async function changeStatus(user, id, { status, note }, ctx) {
  const issue = await loadVisible(user, id);
  if (!(await canEdit(user, issue))) throw ApiError.forbidden();
  if (issue.status === status) throw ApiError.conflict(`Issue is already ${label(status)}`);
  const patch = { status };
  if (DONE.includes(status) && !issue.resolved_at) patch.resolved_at = new Date();
  if (!DONE.includes(status)) patch.resolved_at = null;

  await withActor(user, async (tx) => {
    await tx.issues.update({ where: { issue_id: id }, data: patch });
    await tx.issue_updates.create({
      data: { issue_id: id, employee_id: user.id, update_text: note || `${label(issue.status)} → ${label(status)}`, old_status: issue.status, new_status: status },
    });
    // resolving the issue lifts the block it put on the task
    if (DONE.includes(status) && issue.task_id) {
      const t = await tx.tasks.findUnique({ where: { task_id: issue.task_id }, select: { is_blocked: true, blocker_reason: true, status: true } });
      if (t?.is_blocked && t.status !== 'Blocked' && t.blocker_reason === blockReason(issue)) {
        await tx.tasks.update({ where: { task_id: issue.task_id }, data: { is_blocked: false, blocker_reason: null } });
      }
    }
    await notifications.notify(
      {
        userIds: [issue.reported_by, issue.assigned_to, issue.task ? (await tx.tasks.findUnique({ where: { task_id: issue.task_id }, select: { created_by: true } }))?.created_by : null],
        event: EVENTS.ISSUE_STATUS,
        title: `${issue.issue_number} is now ${label(status)}`,
        message: `${user.name}: ${note || issue.title}`,
        entityType: 'issue',
        entityId: id,
        exclude: [user.id],
      },
      tx
    );
    await audit.record(ctx, { action: 'ISSUE_STATUS', entityType: 'issue', entityId: id, before: { status: issue.status }, after: { status, note } }, tx);
  });
  return get(user, id);
}

async function addUpdate(user, id, { update_text: text }, ctx) {
  const issue = await loadVisible(user, id);
  const u = await prisma.issue_updates.create({
    data: { issue_id: id, employee_id: user.id, update_text: text },
    include: { employee: { select: employeeMini } },
  });
  await notifications.notify({
    userIds: [issue.reported_by, issue.assigned_to],
    event: EVENTS.ISSUE_STATUS,
    title: `New comment on ${issue.issue_number}`,
    message: `${user.name}: ${text.slice(0, 300)}`,
    entityType: 'issue',
    entityId: id,
    exclude: [user.id],
  });
  await audit.record(ctx, { action: 'ISSUE_UPDATE_ADD', entityType: 'issue', entityId: id, after: { issue_update_id: u.issue_update_id } });
  return u;
}

module.exports = { OPEN, list, get, listForTask, create, update, changeStatus, addUpdate };
