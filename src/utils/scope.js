'use strict';

/**
 * Row-level data scoping on tema_nexus tables.
 * req.user: { id, role, teamId, departmentId, managedTeamIds, viewTeamIds }
 * managedTeamIds = may change the team's work; viewTeamIds also includes a Scrum Master's teams (view-only).
 */
// Management, Admin and Super Admin see and edit every task.
const FULL_VISIBILITY = new Set(['SUPER_ADMIN', 'ADMIN', 'MANAGEMENT']);
const FULL_CONTROL = new Set(['SUPER_ADMIN', 'ADMIN', 'MANAGEMENT']);

const hasFullVisibility = (user) => FULL_VISIBILITY.has(user.role);
const hasFullControl = (user) => FULL_CONTROL.has(user.role);

function involvement(userId) {
  return [
    { created_by: userId },
    { assigned_to: userId },
    { reviewer_id: userId },
    { task_assignments: { some: { employee_id: userId, unassigned_at: null } } },
    { task_dependencies: { some: { OR: [{ allocated_employee_id: userId }, { assigned_by: userId }] } } },
  ];
}

/** Prisma `where` limiting tasks to what the user may see. */
function taskVisibilityWhere(user) {
  if (hasFullVisibility(user)) return { deleted_at: null };
  const or = involvement(user.id);
  if (user.teamId) or.push({ team_id: user.teamId });
  if (user.viewTeamIds?.length) {
    or.push({ team_id: { in: user.viewTeamIds } });
    or.push({ task_dependencies: { some: { dependency_team_id: { in: user.viewTeamIds } } } });
  }
  return { deleted_at: null, OR: or };
}

/** task must include task_assignments (active) and task_dependencies. */
function canViewTask(user, task) {
  if (!task || task.deleted_at) return false;
  if (hasFullVisibility(user)) return true;
  if (task.created_by === user.id || task.assigned_to === user.id || task.reviewer_id === user.id) return true;
  if (user.teamId && task.team_id === user.teamId) return true;
  if (task.team_id && user.viewTeamIds?.includes(task.team_id)) return true;
  if ((task.task_assignments || []).some((a) => a.employee_id === user.id && !a.unassigned_at)) return true;
  return (task.task_dependencies || []).some(
    (d) => d.allocated_employee_id === user.id || d.assigned_by === user.id || user.viewTeamIds?.includes(d.dependency_team_id)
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

/** Teams the user may create tasks for: their own and those they lead. null = every team. */
function taskCreateTeamIds(user) {
  if (hasFullControl(user)) return null;
  return [...new Set([user.teamId, ...(user.managedTeamIds || [])].filter(Boolean))];
}

/** May the user change this employee's records (work logs, leave)? employee: { employee_id, team_id } */
const managesEmployee = (user, employee) => employee.employee_id !== user.id && managesTeam(user, employee.team_id);

/** Employees whose work the user may see: themselves plus the teams they manage or are Scrum Master of. */
function employeeScopeWhere(user) {
  if (hasFullVisibility(user)) return {};
  const or = [{ employee_id: user.id }];
  if (user.viewTeamIds?.length) or.push({ team_id: { in: user.viewTeamIds } });
  return { OR: or };
}

/** Only the teams the person may report on: the same people and tasks as in /reports (view=reporting). */
const reportingTeams = (user) => (hasFullVisibility(user) ? {} : { team_id: { in: user.viewTeamIds || [] } });

module.exports = {
  reportingTasks: reportingTeams,
  reportingEmployees: reportingTeams,
  taskCreateTeamIds,
  managesEmployee,
  employeeScopeWhere, hasFullVisibility, hasFullControl, taskVisibilityWhere, canViewTask, canEditTask, canAssignTask, managesTeam };
