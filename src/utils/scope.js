'use strict';

/**
 * Row-level data scoping on tema_nexus tables.
 * req.user: { id, role, teamId, departmentId, managedTeamIds }
 */
// Management sees everything but only edits work it is involved in; Admin/Super Admin can do both.
const FULL_VISIBILITY = new Set(['SUPER_ADMIN', 'ADMIN', 'MANAGEMENT']);
const FULL_CONTROL = new Set(['SUPER_ADMIN', 'ADMIN']);

const hasFullVisibility = (user) => FULL_VISIBILITY.has(user.role);
const hasFullControl = (user) => FULL_CONTROL.has(user.role);

function involvement(userId) {
  return [
    { created_by: userId },
    { assigned_to: userId },
    { task_assignments: { some: { employee_id: userId, unassigned_at: null } } },
    { task_dependencies: { some: { OR: [{ allocated_employee_id: userId }, { assigned_by: userId }] } } },
  ];
}

/** Prisma `where` limiting tasks to what the user may see. */
function taskVisibilityWhere(user) {
  if (hasFullVisibility(user)) return { deleted_at: null };
  const or = involvement(user.id);
  if (user.teamId) or.push({ team_id: user.teamId });
  if (user.managedTeamIds?.length) {
    or.push({ team_id: { in: user.managedTeamIds } });
    or.push({ task_dependencies: { some: { dependency_team_id: { in: user.managedTeamIds } } } });
  }
  return { deleted_at: null, OR: or };
}

/** task must include task_assignments (active) and task_dependencies. */
function canViewTask(user, task) {
  if (!task || task.deleted_at) return false;
  if (hasFullVisibility(user)) return true;
  if (task.created_by === user.id || task.assigned_to === user.id) return true;
  if (user.teamId && task.team_id === user.teamId) return true;
  if (task.team_id && user.managedTeamIds?.includes(task.team_id)) return true;
  if ((task.task_assignments || []).some((a) => a.employee_id === user.id && !a.unassigned_at)) return true;
  return (task.task_dependencies || []).some(
    (d) => d.allocated_employee_id === user.id || d.assigned_by === user.id || user.managedTeamIds?.includes(d.dependency_team_id)
  );
}

function canEditTask(user, task) {
  if (!task || task.deleted_at) return false;
  if (hasFullControl(user)) return true;
  if (task.created_by === user.id || task.assigned_to === user.id) return true;
  return !!task.team_id && !!user.managedTeamIds?.includes(task.team_id);
}

function canAssignTask(user, task) {
  if (hasFullControl(user)) return true;
  if (task.team_id && user.managedTeamIds?.includes(task.team_id)) return true;
  return task.created_by === user.id;
}

function managesTeam(user, teamId) {
  if (hasFullControl(user)) return true;
  return !!teamId && !!user.managedTeamIds?.includes(teamId);
}

module.exports = { hasFullVisibility, hasFullControl, taskVisibilityWhere, canViewTask, canEditTask, canAssignTask, managesTeam };
