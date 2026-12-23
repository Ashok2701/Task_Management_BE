'use strict';

/**
 * Central RBAC definition.
 *
 * Permissions answer "may this role perform this kind of action at all?".
 * Row-level scoping (which tasks/clients/users a person can see) is handled
 * separately in src/utils/scope.js.
 */
const ROLES = Object.freeze({
  EMPLOYEE: 'EMPLOYEE',
  SCRUM_MASTER: 'SCRUM_MASTER',
  TEAM_LEAD: 'TEAM_LEAD',
  DEPARTMENT_HEAD: 'DEPARTMENT_HEAD',
  MANAGEMENT: 'MANAGEMENT',
  ADMIN: 'ADMIN',
  SUPER_ADMIN: 'SUPER_ADMIN',
});

// Higher number = broader authority. Used for "at least" checks.
const ROLE_RANK = Object.freeze({
  EMPLOYEE: 1,
  SCRUM_MASTER: 1.5, // sees more than an employee but, unlike a Team Lead, manages nothing
  TEAM_LEAD: 2,
  DEPARTMENT_HEAD: 3,
  MANAGEMENT: 4,
  ADMIN: 5,
  SUPER_ADMIN: 6,
});

const P = Object.freeze({
  USER_READ: 'user:read',
  USER_CREATE: 'user:create',
  USER_UPDATE: 'user:update',
  USER_DEACTIVATE: 'user:deactivate',
  USER_CHANGE_ROLE: 'user:change_role',
  DAILY_REPORTING_MANAGE: 'user:daily_reporting', // who must submit the daily work report

  ORG_MANAGE: 'org:manage', // teams & departments

  CLIENT_READ: 'client:read',
  CLIENT_READ_CONTACT: 'client:read_contact',
  CLIENT_WRITE: 'client:write',

  PROJECT_READ: 'project:read',
  PROJECT_WRITE: 'project:write',

  TASK_READ: 'task:read',
  TASK_CREATE: 'task:create',
  TASK_UPDATE: 'task:update',
  TASK_ASSIGN: 'task:assign',
  TASK_DELETE: 'task:delete',
  TASK_READ_ALL: 'task:read_all',

  DEPENDENCY_CREATE: 'dependency:create',
  DEPENDENCY_UPDATE: 'dependency:update',

  BLOCKER_WRITE: 'blocker:write',

  SUBMISSION_WRITE: 'submission:write',
  SUBMISSION_REVIEW: 'submission:review',

  MEETING_READ: 'meeting:read',
  MEETING_WRITE: 'meeting:write',

  ATTACHMENT_WRITE: 'attachment:write',
  COMMENT_WRITE: 'comment:write',

  REMINDER_SEND: 'reminder:send',
  CALENDAR_MANAGE: 'calendar:manage', // approved leave of managed teams; company holidays need full control

  REPORT_TEAM: 'report:team',
  REPORT_DEPARTMENT: 'report:department',
  REPORT_ORG: 'report:org',

  AUDIT_READ: 'audit:read',

  INTAKE_REVIEW: 'intake:review',

  SETTINGS_MANAGE: 'settings:manage',
  WORKING_DAYS_MANAGE: 'settings:working_days', // weekly days off
  REMINDER_CONFIGURE: 'settings:reminders', // automatic reminders; an Admin only when a Super Admin names them
});

const base = [
  P.USER_READ,
  P.CLIENT_READ,
  P.PROJECT_READ,
  P.TASK_READ,
  P.TASK_CREATE,
  P.TASK_UPDATE,
  P.DEPENDENCY_CREATE,
  P.DEPENDENCY_UPDATE,
  P.BLOCKER_WRITE,
  P.SUBMISSION_WRITE,
  P.MEETING_READ,
  P.MEETING_WRITE,
  P.ATTACHMENT_WRITE,
  P.COMMENT_WRITE,
  P.INTAKE_REVIEW, // employees can confirm drafts for themselves (service enforces scope)
];

// Scrum Master: read-only view of the teams given to them (scrum_master_teams), their daily
// reporting, blockers and reports, plus reminders. No assignment, administration or deletion.
const scrumMaster = [...base, P.SUBMISSION_REVIEW, P.REPORT_TEAM, P.REMINDER_SEND];

const teamLead = [
  ...base,
  P.TASK_ASSIGN,
  P.CLIENT_READ_CONTACT,
  P.SUBMISSION_REVIEW,
  P.REPORT_TEAM,
  P.REMINDER_SEND,
  P.CALENDAR_MANAGE,
];

const deptHead = [...teamLead, P.PROJECT_WRITE, P.CLIENT_WRITE, P.REPORT_DEPARTMENT, P.TASK_DELETE];

// Management: like Admin for day-to-day administration – full CRUD on clients, projects, tasks and
// employees (including activating/deactivating accounts) – plus org-wide reports.
// Teams/departments, application settings, the audit trail and granting Admin stay with Admin/Super Admin.
const management = [
  ...teamLead,
  P.CLIENT_WRITE,
  P.PROJECT_WRITE,
  P.TASK_READ_ALL,
  P.TASK_DELETE,
  P.USER_CREATE,
  P.USER_UPDATE,
  P.USER_DEACTIVATE,
  P.USER_CHANGE_ROLE,
  P.REPORT_DEPARTMENT,
  P.REPORT_ORG,
];

// Admin: runs the directory – employees, teams, clients, projects – and sees all work.
// Application settings (except weekly days off), the audit trail and granting Admin/Super Admin stay with Super Admin.
const ADMIN_EXCLUDED = new Set([P.SETTINGS_MANAGE, P.REMINDER_CONFIGURE, P.AUDIT_READ]);
const admin = Object.values(P).filter((p) => !ADMIN_EXCLUDED.has(p));

const superAdmin = Object.values(P);

const ROLE_PERMISSIONS = Object.freeze({
  EMPLOYEE: new Set(base),
  SCRUM_MASTER: new Set(scrumMaster),
  TEAM_LEAD: new Set(teamLead),
  DEPARTMENT_HEAD: new Set(deptHead),
  MANAGEMENT: new Set(management),
  ADMIN: new Set(admin),
  SUPER_ADMIN: new Set(superAdmin),
});

function hasPermission(role, permission) {
  return ROLE_PERMISSIONS[role]?.has(permission) ?? false;
}

/** Like hasPermission, plus what was granted to this person (user.grants, see middleware/auth). */
const userCan = (user, permission) => hasPermission(user.role, permission) || !!user.grants?.includes(permission);

/** Admin or Super Admin (the roles that administer the whole organisation). */
const isAdminRole = (role) => role === 'ADMIN' || role === 'SUPER_ADMIN';

function atLeast(role, minRole) {
  return (ROLE_RANK[role] || 0) >= (ROLE_RANK[minRole] || Infinity);
}

module.exports = { ROLES, ROLE_RANK, PERMISSIONS: P, ROLE_PERMISSIONS, hasPermission, userCan, atLeast, isAdminRole };
