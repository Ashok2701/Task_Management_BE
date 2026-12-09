'use strict';

/**
 * Row-level data scoping.
 *
 * req.user (populated by middleware/auth.js) contains:
 *   id, role, teamId, departmentId,
 *   managedTeamIds  – teams this person leads, or (for Department Heads) all teams in their departments
 */

const FULL_VISIBILITY = new Set(['ADMIN', 'MANAGEMENT']);

function hasFullVisibility(user) {
  return FULL_VISIBILITY.has(user.role);
}

function involvementFilter(userId) {
  return [
    { createdById: userId },
    { assignedToId: userId },
    { assignments: { some: { assigneeId: userId, active: true } } },
    { dependencies: { some: { OR: [{ assigneeId: userId }, { requestedById: userId }] } } },
  ];
}

/** Prisma `where` fragment limiting tasks to what the user may see. */
function taskVisibilityWhere(user) {
  if (hasFullVisibility(user)) return { deletedAt: null };
  const or = involvementFilter(user.id);
  if (user.teamId) or.push({ teamId: user.teamId });
  if (user.managedTeamIds?.length) {
    or.push({ teamId: { in: user.managedTeamIds } });
    // Team Leads / Dept Heads see tasks that depend on their teams
    or.push({ dependencies: { some: { teamId: { in: user.managedTeamIds } } } });
  }
  return { deletedAt: null, OR: or };
}

/** Can the user see this specific (already loaded) task? Needs task.dependencies & task.assignments loaded. */
function canViewTask(user, task) {
  if (!task || task.deletedAt) return false;
  if (hasFullVisibility(user)) return true;
  if (task.createdById === user.id || task.assignedToId === user.id) return true;
  if (user.teamId && task.teamId === user.teamId) return true;
  if (task.teamId && user.managedTeamIds?.includes(task.teamId)) return true;
  if ((task.assignments || []).some((a) => a.assigneeId === user.id && a.active)) return true;
  if (
    (task.dependencies || []).some(
      (d) =>
        d.assigneeId === user.id ||
        d.requestedById === user.id ||
        user.managedTeamIds?.includes(d.teamId)
    )
  )
    return true;
  return false;
}

/** Can the user modify the main task record (fields, status, closure)? */
function canEditTask(user, task) {
  if (!task || task.deletedAt) return false;
  if (hasFullVisibility(user)) return true;
  if (task.createdById === user.id || task.assignedToId === user.id) return true;
  if (task.teamId && user.managedTeamIds?.includes(task.teamId)) return true;
  return false;
}

/** Can the user (re)assign this task to someone? */
function canAssignTask(user, task) {
  if (hasFullVisibility(user)) return true;
  if (task.teamId && user.managedTeamIds?.includes(task.teamId)) return true;
  // Creators may assign the tasks they raised
  return task.createdById === user.id;
}

/** Is `user` allowed to manage records belonging to the given team? */
function managesTeam(user, teamId) {
  if (hasFullVisibility(user)) return true;
  return !!teamId && !!user.managedTeamIds?.includes(teamId);
}

module.exports = {
  hasFullVisibility,
  taskVisibilityWhere,
  canViewTask,
  canEditTask,
  canAssignTask,
  managesTeam,
};
