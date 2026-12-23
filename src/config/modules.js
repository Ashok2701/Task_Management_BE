'use strict';

/**
 * Frontend module catalogue.
 *
 * GET /me/modules (and the `modules` field of GET /auth/me) tells a client which
 * screens to load for the signed-in employee, the data scope each screen covers and
 * which buttons to show. The API still enforces every permission on its own; this
 * list only keeps the menu in step with it.
 *
 * Role summary
 *   SUPER_ADMIN      everything, including settings, audit trail and granting Admin
 *   ADMIN            employees, teams, clients, projects, weekly days off; sees and manages all work
 *   MANAGEMENT       sees all work; full CRUD on clients, projects, tasks and employees (incl. activate/deactivate)
 *   DEPARTMENT_HEAD  the teams of their department; can maintain clients and projects
 *   SCRUM_MASTER     view-only: work, daily reporting, blockers and reports of the teams given to them; sends reminders
 *   TEAM_LEAD        their own team's tasks, work status and daily updates
 *   EMPLOYEE         their own tasks and the work they are involved in
 */
const { PERMISSIONS: P, hasPermission, atLeast } = require('./permissions');
const settings = require('../services/settings.service');

const SCOPE_BY_ROLE = {
  EMPLOYEE: 'own',
  SCRUM_MASTER: 'team',
  TEAM_LEAD: 'team',
  DEPARTMENT_HEAD: 'department',
  MANAGEMENT: 'organisation',
  ADMIN: 'organisation',
  SUPER_ADMIN: 'organisation',
};

const DASHBOARD_BY_SCOPE = {
  own: '/dashboards/me',
  team: '/dashboards/team',
  department: '/dashboards/department',
  organisation: '/dashboards/management',
};

const can = (role, p) => hasPermission(role, p);
// Directory screens (clients, projects, employees) are for people who run or oversee the organisation.
const seesDirectory = (role) => can(role, P.TASK_READ_ALL) || can(role, P.CLIENT_WRITE) || can(role, P.USER_CREATE);

/**
 * Each entry: key, label, api (base path), group, show(role) and actions(role).
 * Order is the suggested menu order.
 */
const MODULES = [
  {
    key: 'dashboard',
    label: 'Dashboard',
    group: 'Work',
    api: (scope) => DASHBOARD_BY_SCOPE[scope],
    show: () => true,
    actions: () => ['view'],
  },
  {
    key: 'tasks',
    label: 'Tasks',
    group: 'Work',
    api: '/tasks',
    show: (r) => can(r, P.TASK_READ),
    actions: (r) => [
      'view',
      can(r, P.TASK_CREATE) && 'create',
      can(r, P.TASK_UPDATE) && 'update',
      can(r, P.TASK_ASSIGN) && 'assign',
      can(r, P.TASK_DELETE) && 'delete',
    ],
  },
  {
    key: 'queues',
    label: 'My queues',
    group: 'Work',
    api: '/queues',
    show: (r) => can(r, P.TASK_READ),
    actions: (r) => ['view', can(r, P.TASK_UPDATE) && 'claim'],
  },
  {
    key: 'work_logs',
    label: 'Work logs',
    group: 'Work',
    api: '/work-logs',
    show: (r) => can(r, P.SUBMISSION_WRITE),
    actions: () => ['view', 'create', 'correct'],
  },
  {
    key: 'team_status',
    label: 'Team work status',
    group: 'Work',
    api: '/dashboards/team',
    show: (r) => can(r, P.REPORT_TEAM),
    actions: () => ['view'],
  },
  {
    key: 'dependencies',
    label: 'Dependencies',
    group: 'Work',
    api: '/dependencies',
    show: (r) => can(r, P.DEPENDENCY_CREATE),
    actions: (r) => ['view', 'create', can(r, P.DEPENDENCY_UPDATE) && 'update', atLeast(r, 'TEAM_LEAD') && 'allocate'],
  },
  {
    key: 'issues',
    label: 'Issues',
    group: 'Work',
    api: '/issues',
    show: (r) => can(r, P.BLOCKER_WRITE),
    actions: () => ['view', 'create', 'update'],
  },
  {
    key: 'daily_updates',
    label: 'Daily updates',
    group: 'Work',
    api: '/submissions',
    show: (r) => can(r, P.SUBMISSION_WRITE),
    actions: (r) => ['view', 'create', can(r, P.SUBMISSION_REVIEW) && 'review'],
  },
  {
    key: 'meetings',
    label: 'Meetings',
    group: 'Work',
    api: '/meetings',
    show: (r) => can(r, P.MEETING_READ),
    actions: (r) => ['view', can(r, P.MEETING_WRITE) && 'create'],
  },
  {
    key: 'calls',
    label: 'Client calls',
    group: 'Work',
    api: '/calls',
    show: (r) => can(r, P.MEETING_READ),
    actions: (r) => ['view', can(r, P.MEETING_WRITE) && 'create', can(r, P.TASK_CREATE) && 'convert_to_task'],
  },
  {
    key: 'intake',
    label: 'WhatsApp & email intake',
    group: 'Work',
    api: '/intake/messages',
    show: (r) => can(r, P.INTAKE_REVIEW) && atLeast(r, 'TEAM_LEAD'),
    actions: () => ['view', 'confirm', 'ignore'],
  },
  {
    key: 'clients',
    label: 'Clients',
    group: 'Directory',
    api: '/clients',
    show: seesDirectory,
    actions: (r) => ['view', can(r, P.CLIENT_WRITE) && 'create', can(r, P.CLIENT_WRITE) && 'update'],
  },
  {
    key: 'projects',
    label: 'Projects',
    group: 'Directory',
    api: '/projects',
    show: seesDirectory,
    actions: (r) => ['view', can(r, P.PROJECT_WRITE) && 'create', can(r, P.PROJECT_WRITE) && 'update'],
  },
  {
    key: 'employees',
    label: 'Employees',
    group: 'Directory',
    api: '/employees',
    show: seesDirectory,
    actions: (r) => [
      'view',
      can(r, P.USER_CREATE) && 'create',
      can(r, P.USER_UPDATE) && 'update',
      can(r, P.USER_CHANGE_ROLE) && 'change_role',
      can(r, P.DAILY_REPORTING_MANAGE) && 'manage_daily_reporting',
      can(r, P.USER_DEACTIVATE) && 'deactivate',
    ],
  },
  {
    key: 'teams',
    label: 'Teams & departments',
    group: 'Directory',
    api: '/teams',
    show: (r) => can(r, P.ORG_MANAGE) || seesDirectory(r),
    actions: (r) => ['view', can(r, P.ORG_MANAGE) && 'create', can(r, P.ORG_MANAGE) && 'update'],
  },
  {
    key: 'reminders',
    label: 'Reminders',
    group: 'Insights',
    api: '/reminders',
    show: (r) => can(r, P.REMINDER_SEND),
    actions: () => ['view', 'send'],
  },
  {
    key: 'calendar',
    label: 'Leave & holidays',
    group: 'Directory',
    api: '/calendar',
    show: (r) => can(r, P.CALENDAR_MANAGE),
    actions: (r) => ['view', 'manage_leave', 'manage_exemptions', can(r, P.TASK_READ_ALL) && 'manage_holidays', can(r, P.WORKING_DAYS_MANAGE) && 'manage_working_days'],
  },
  {
    key: 'reports',
    label: 'Reports',
    group: 'Insights',
    api: '/reports',
    show: (r) => can(r, P.REPORT_TEAM) || can(r, P.REPORT_ORG),
    actions: () => ['view', 'export'],
  },
  {
    key: 'notifications',
    label: 'Notifications',
    group: 'Account',
    api: '/notifications',
    show: () => true,
    actions: () => ['view'],
  },
  {
    key: 'audit',
    label: 'Audit trail',
    group: 'Administration',
    api: '/audit-logs',
    show: (r) => can(r, P.AUDIT_READ),
    actions: () => ['view'],
  },
  {
    key: 'settings',
    label: 'Settings',
    group: 'Administration',
    api: '/settings',
    show: (r) => can(r, P.SETTINGS_MANAGE) || can(r, P.WORKING_DAYS_MANAGE), // GET /settings lists only what the person may see
    actions: () => ['view', 'update'],
  },
];

// Always visible, whatever modules.hiddenByRole says
const FIXED = new Set(['dashboard', 'notifications']);

/** Modules for an authenticated user, minus those a Super Admin has hidden for the role. */
async function modulesFor(user) {
  const hidden = user.role === 'SUPER_ADMIN' ? [] : (await settings.get('modules.hiddenByRole'))[user.role] || [];
  return roleModules(user.role).filter((m) => FIXED.has(m.key) || !hidden.includes(m.key));
}

/** Everything the role's permissions allow, before any hiding. */
function roleModules(role) {
  const scope = SCOPE_BY_ROLE[role] || 'own';
  return MODULES.filter((m) => m.show(role)).map((m) => ({
    key: m.key,
    label: m.label,
    group: m.group,
    api: typeof m.api === 'function' ? m.api(scope) : m.api,
    scope: m.key === 'notifications' ? 'own' : scope,
    actions: m.actions(role).filter(Boolean),
  }));
}

const MODULE_KEYS = MODULES.map((m) => m.key);

module.exports = { modulesFor, roleModules, MODULE_KEYS, SCOPE_BY_ROLE };
