'use strict';

/**
 * Who owns a task: handing it to another team, and claiming it from the team queue.
 * (Assigning a named employee is tasks.service.assign.) The task_id and task_number never change.
 */
const prisma = require('../../config/prisma');
const ApiError = require('../../utils/ApiError');
const audit = require('../../services/audit.service');
const settings = require('../../services/settings.service');
const notifications = require('../../services/notifications/notification.service');
const { withActor } = require('../../utils/db');
const { hasPermission, PERMISSIONS } = require('../../config/permissions');
const { canEditTask } = require('../../utils/scope');
const { label } = require('../../utils/enums');
const lifecycle = require('./lifecycle');
const tasks = require('./tasks.service');

const { CLOSED } = lifecycle;

/**
 * Hands the task to another team. History, creator and dependencies stay with it. The previous
 * owner's assignment ends (or continues as contributor), and the task waits unassigned for the
 * receiving team unless assigned_to names one of its members, which needs task:assign.
 */
async function transfer(user, id, { team_id: teamId, reason, assigned_to: assignTo, keep_previous_owner: keep }, ctx) {
  await tasks.getVisibleTask(user, id);
  const toTeam = await tasks.activeTeam(teamId);
  const assignee = assignTo ? await tasks.activeEmployee(assignTo, 'Assignee') : null;
  if (assignee && assignee.team_id !== teamId && toTeam.team_lead_employee_id !== assignTo) {
    throw ApiError.badRequest('assigned_to must be a member or the lead of the receiving team');
  }
  await withActor(user, async (tx) => {
    await tasks.lockTask(tx, id);
    const task = await tasks.getVisibleTask(user, id, tx);
    if (!canEditTask(user, task)) throw ApiError.forbidden('You cannot transfer this task');
    if (assignTo && assignTo !== user.id && !hasPermission(user.role, PERMISSIONS.TASK_ASSIGN)) {
      throw new ApiError(403, 'ASSIGNEE_OUT_OF_SCOPE', 'You can transfer this task only to the receiving team, not to a person. Leave the assignee empty; their Team Lead decides who takes it.');
    }
    if (CLOSED.includes(task.status)) throw ApiError.conflict('Closed tasks cannot be transferred; reopen the task first');
    if (task.team_id === teamId) throw ApiError.conflict(`The task already belongs to ${toTeam.team_name}`);

    if (task.assigned_to && task.assigned_to !== assignTo && !keep) {
      await tx.task_assignments.updateMany({
        where: { task_id: id, employee_id: task.assigned_to, unassigned_at: null },
        data: { unassigned_at: new Date() },
      });
    }
    let status = null;
    if (assignee && ['New', 'Draft'].includes(task.status)) status = 'Assigned';
    if (!assignee && task.status === 'Assigned') status = 'New';
    await tx.tasks.update({
      where: { task_id: id },
      data: { team_id: teamId, assigned_to: assignTo ?? null, assigned_by: assignee ? user.id : null, ...(status ? { status } : {}) },
    });
    if (status) await tasks.annotateLatestHistory(tx, id, `Transferred to ${toTeam.team_name}`);
    if (assignee && !task.task_assignments.some((a) => a.employee_id === assignTo)) {
      await tx.task_assignments.create({
        data: { task_id: id, employee_id: assignTo, team_id: assignee.team_id, assigned_by: user.id, assignment_note: `Transfer: ${reason}` },
      });
    }
    await tasks.recordTransfer(tx, user, task, { toTeam, toEmployeeId: assignTo, reason });
    if (assignee) await tasks.notifyAssignment(tx, user, { ...task, team_id: teamId }, assignee, reason);
    await audit.record(
      ctx,
      {
        action: 'TASK_TRANSFER',
        entityType: 'task',
        entityId: id,
        before: { team_id: task.team_id, assigned_to: task.assigned_to },
        after: { team_id: teamId, assigned_to: assignTo ?? null, reason },
      },
      tx
    );
  });
  // whoever handed the task over may no longer be allowed to see it
  return tasks.get(user, id).catch((err) => {
    if (err.status !== 404) throw err;
    return { task_id: id, team_id: teamId, assigned_to: assignTo ?? null, still_visible: false };
  });
}

async function listTransfers(user, id) {
  await tasks.getVisibleTask(user, id);
  return prisma.task_team_transfers.findMany({ where: { task_id: id }, include: tasks.transferInclude, orderBy: { transferred_at: 'asc' } });
}

/**
 * An employee takes an open, unassigned task of their own team. The update only succeeds while
 * assigned_to is still empty, so when several people claim at once exactly one gets the task.
 */
async function claim(user, id, ctx) {
  if (!(await settings.get('task.claimEnabled'))) throw ApiError.forbidden('Claiming tasks is switched off');
  const task = await tasks.getVisibleTask(user, id);
  const taken = () => ApiError.conflict('Someone else has already taken this task', undefined, 'ALREADY_CLAIMED');
  if (task.assigned_to === user.id) throw ApiError.conflict('You already own this task');
  if (task.assigned_to) throw taken();
  if (!lifecycle.claimableStatus(task.status)) throw ApiError.conflict(`A task in status ${label(task.status)} cannot be claimed`);
  if (!lifecycle.isClaimable(user, task)) throw ApiError.forbidden('You can only claim tasks of your own team');

  await withActor(user, async (tx) => {
    const { count } = await tx.tasks.updateMany({
      where: { task_id: id, assigned_to: null, team_id: task.team_id, status: task.status, deleted_at: null },
      data: { assigned_to: user.id, assigned_by: user.id, ...(task.status === 'New' ? { status: 'Assigned' } : {}) },
    });
    if (!count) throw taken();
    if (task.status === 'New') await tasks.annotateLatestHistory(tx, id, `Claimed by ${user.name}`);
    if (!task.task_assignments.some((a) => a.employee_id === user.id)) {
      await tx.task_assignments.create({
        data: { task_id: id, employee_id: user.id, team_id: user.teamId, assigned_by: user.id, assignment_note: 'Claimed from the team queue' },
      });
    }
    await notifications.notify(
      {
        userIds: [task.created_by, await notifications.teamLeadId(task.team_id, tx)],
        event: notifications.EVENTS.TASK_ASSIGNED,
        title: `${task.task_number} was claimed`,
        message: `${user.name} took "${task.task_title}"`,
        entityType: 'task',
        entityId: id,
        exclude: [user.id],
      },
      tx
    );
    await audit.record(ctx, { action: 'TASK_CLAIM', entityType: 'task', entityId: id, before: { assigned_to: null }, after: { assigned_to: user.id } }, tx);
  });
  return tasks.get(user, id);
}

module.exports = { transfer, listTransfers, claim };
