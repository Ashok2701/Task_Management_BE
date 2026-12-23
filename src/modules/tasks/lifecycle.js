'use strict';

/**
 * Task lifecycle – the single source for status transitions and task-level permissions.
 * Enforced by tasks.service.changeStatus, returned on tasks as `permissions`, and published
 * for the frontend at GET /meta/task-lifecycle.
 */
const { canEditTask, canAssignTask, hasFullControl, managesTeam } = require('../../utils/scope');
const { hasPermission, PERMISSIONS: P } = require('../../config/permissions');
const { label } = require('../../utils/enums');

const CLOSED = ['Completed', 'Cancelled'];
const OPEN_DEP = ['Assigned', 'Acknowledged', 'In_Progress', 'Blocked'];
const VERIFYING = ['Ready_for_Testing', 'Testing'];
const REOPEN_TO = ['Reopened', 'In_Progress', 'Assigned', 'New'];

const TRANSITIONS = Object.freeze({
  Draft: ['New', 'Assigned', 'In_Progress', 'Cancelled'],
  New: ['Assigned', 'In_Progress', 'On_Hold', 'Blocked', 'Ready_for_Testing', 'Testing', 'Completed', 'Cancelled'],
  Assigned: ['In_Progress', 'On_Hold', 'Blocked', 'Ready_for_Testing', 'Testing', 'Completed', 'Cancelled'],
  In_Progress: ['Assigned', 'On_Hold', 'Blocked', 'Ready_for_Testing', 'Testing', 'Completed', 'Cancelled'],
  On_Hold: ['Assigned', 'In_Progress', 'Blocked', 'Ready_for_Testing', 'Testing', 'Completed', 'Cancelled'],
  Blocked: ['Assigned', 'In_Progress', 'On_Hold', 'Ready_for_Testing', 'Testing', 'Completed', 'Cancelled'],
  Ready_for_Testing: ['Testing', 'In_Progress', 'Reopened', 'On_Hold', 'Blocked', 'Completed', 'Cancelled'],
  Testing: ['Ready_for_Testing', 'In_Progress', 'Reopened', 'On_Hold', 'Blocked', 'Completed', 'Cancelled'],
  Reopened: ['Assigned', 'In_Progress', 'On_Hold', 'Blocked', 'Ready_for_Testing', 'Testing', 'Completed', 'Cancelled'],
  Completed: REOPEN_TO,
  Cancelled: REOPEN_TO,
});

const isAssignee = (user, task) =>
  task.assigned_to === user.id || (task.task_assignments || []).some((a) => a.employee_id === user.id && !a.unassigned_at);

/** The reviewer's authority lapses while they are the task's owner: nobody signs off their own work that way. */
const isReviewer = (user, task) => !!task.reviewer_id && task.reviewer_id === user.id && task.assigned_to !== user.id;

/** Verify, complete and reopen: the creator, the named reviewer, or Management/Admin. */
const canClose = (user, task) => hasFullControl(user) || task.created_by === user.id || isReviewer(user, task);

/** Move work along: everyone who may edit the task, its assignees and its reviewer. */
const canChangeStatus = (user, task) => canEditTask(user, task) || isAssignee(user, task) || isReviewer(user, task);

const canCancel = (user, task) => canClose(user, task) || (!!task.team_id && managesTeam(user, task.team_id));

const openDependencies = (task) => (task.task_dependencies || []).filter((d) => OPEN_DEP.includes(d.status));

/** Why the user may not make this move, or null when they may. Shared by the check and the button list. */
function refusal(user, task, status) {
  if (!canChangeStatus(user, task)) return { type: 'forbidden', message: 'You cannot change the status of this task' };
  if (!TRANSITIONS[task.status].includes(status)) {
    return {
      type: 'transition',
      message: CLOSED.includes(task.status)
        ? 'A closed task can only be reopened (Reopened, In Progress, Assigned or New)'
        : `A task cannot move from ${label(task.status)} to ${label(status)}`,
    };
  }
  if (CLOSED.includes(task.status) && !canClose(user, task)) return { type: 'forbidden', message: 'Only the task owner can reopen this task' };
  if (status === 'Completed') {
    if (!canClose(user, task)) {
      return {
        type: 'forbidden',
        message: 'Only the original task owner or the reviewer can verify and close the main task. Set status to Ready for Testing instead.',
      };
    }
    if (openDependencies(task).length) return { type: 'dependencies', message: 'Task has open cross-team dependencies. Complete or cancel them before closing the task.' };
  }
  if (status === 'Cancelled' && !canCancel(user, task)) {
    return { type: 'forbidden', message: 'Only the task owner, team lead or management can cancel a task' };
  }
  return null;
}

const claimableStatus = (status) => !CLOSED.includes(status) && status !== 'Draft';

/** Open, unassigned, and in a team the user belongs to or leads. */
const isClaimable = (user, task) =>
  !task.assigned_to && claimableStatus(task.status) && !!task.team_id && (task.team_id === user.teamId || !!user.managedTeamIds?.includes(task.team_id));

/** What the signed-in user can do with this task. Needs task_assignments (active) and task_dependencies. */
function permissionsFor(user, task, { claimEnabled = true } = {}) {
  const closed = CLOSED.includes(task.status);
  const edit = canEditTask(user, task);
  const assignee = isAssignee(user, task);
  const allowed = TRANSITIONS[task.status].filter((s) => !refusal(user, task, s));
  return {
    can_edit: edit,
    can_assign: canAssignTask(user, task),
    can_close: canClose(user, task),
    can_change_status: canChangeStatus(user, task),
    can_reopen: closed && canClose(user, task),
    can_cancel: !closed && canCancel(user, task),
    can_verify: VERIFYING.includes(task.status) && canClose(user, task),
    can_claim: claimEnabled && isClaimable(user, task),
    can_transfer: !closed && edit,
    // without this a transfer goes to the receiving team's queue, and a task can be given only to oneself
    can_assign_others: !closed && canAssignTask(user, task) && hasPermission(user.role, P.TASK_ASSIGN),
    can_transfer_to_employee: !closed && edit && hasPermission(user.role, P.TASK_ASSIGN),
    can_set_reviewer: !closed && canAssignTask(user, task),
    can_plan: edit || assignee,
    can_raise_dependency: !closed && (edit || assignee),
    can_log_work: hasPermission(user.role, P.TASK_UPDATE),
    can_comment: hasPermission(user.role, P.COMMENT_WRITE),
    can_attach: hasPermission(user.role, P.ATTACHMENT_WRITE),
    can_escalate: !closed && (edit || assignee || !!user.viewTeamIds?.includes(task.team_id)),
    can_delete: hasPermission(user.role, P.TASK_DELETE),
    allowed_transitions: allowed.map((status) => ({ status, label: label(status), requires_reason: status === 'Blocked' })),
    blocking_dependencies: openDependencies(task).length,
  };
}

const RULES = {
  Draft: 'Not yet released; not claimable and left out of workload numbers.',
  New: 'Released, nobody assigned.',
  Assigned: 'Has an owner, not started. Set automatically when a New or Draft task is assigned or claimed.',
  In_Progress: 'Being worked on. Set automatically by the first work log with progress above 0.',
  On_Hold: 'Paused on purpose.',
  Blocked: 'Cannot continue. A reason is required and is cleared when the task leaves Blocked.',
  Ready_for_Testing: 'Handed back for verification. Notifies the creator and the reviewer.',
  Testing: 'Being verified. Records tested_by and tested_at.',
  Reopened: 'Rejected in verification, or reopened after closing.',
  Completed: 'Verified and closed. Sets 100 %, closed_by, closed_at and completed_at. Not possible with open dependencies.',
  Cancelled: 'Stopped without completion.',
};

const CHANGE_BY = {
  default: 'Task owner (assignee), contributors, creator, reviewer, Team Lead of the task team, Management, Admin',
  Completed: 'Creator, reviewer (unless they are also the assignee), Management, Admin',
  Cancelled: 'Creator, reviewer, Team Lead of the task team, Management, Admin',
  reopen: 'Creator, reviewer (unless they are also the assignee), Management, Admin',
};

/** GET /meta/task-lifecycle */
function describe() {
  return {
    statuses: Object.keys(TRANSITIONS).map((status) => ({
      status,
      label: label(status),
      closed: CLOSED.includes(status),
      meaning: RULES[status],
      next: TRANSITIONS[status],
      set_by: CHANGE_BY[status] || CHANGE_BY.default,
      ...(CLOSED.includes(status) ? { reopened_by: CHANGE_BY.reopen } : {}),
      requires_reason: status === 'Blocked',
      blocked_by_open_dependencies: status === 'Completed',
    })),
  };
}

module.exports = { VERIFYING, CLOSED, OPEN_DEP, TRANSITIONS, isAssignee, isReviewer, canClose, refusal, isClaimable, claimableStatus, openDependencies, permissionsFor, describe };
