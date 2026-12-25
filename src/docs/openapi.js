'use strict';

/**
 * OpenAPI 3.1 document, generated from the same zod schemas the API validates
 * with – so request docs never drift from the implementation.
 *
 *   GET /api/docs               Swagger UI
 *   GET /api/docs/openapi.json  raw spec (import into Postman / generate a React client)
 *   npm run docs:export         writes docs/openapi.json
 */
const { z } = require('zod');
const pkg = require('../../package.json');
const config = require('../config');
const captured = require('./examples.json'); // real requests and responses, see scripts/export-examples.js

const V = {
  auth: require('../modules/auth/auth.validation'),
  users: require('../modules/users/users.validation'),
  org: require('../modules/org/org.validation'),
  clients: require('../modules/clients/clients.validation'),
  projects: require('../modules/projects/projects.validation'),
  tasks: require('../modules/tasks/tasks.validation'),
  deps: require('../modules/dependencies/dependencies.validation'),
  issues: require('../modules/issues/issues.validation'),
  worklogs: require('../modules/worklogs/worklogs.validation'),
  talk: require('../modules/tasks/discussion.validation'),
  reminders: require('../modules/reminders/reminders.validation'),
  calendar: require('../modules/calendar/calendar.validation'),
  subs: require('../modules/submissions/submissions.validation'),
  meetings: require('../modules/meetings/meetings.validation'),
  calls: require('../modules/calls/calls.validation'),
  notifications: require('../modules/notifications/notifications.validation'),
  attachments: require('../modules/attachments/attachments.validation'),
  reports: require('../modules/reports/reports.validation'),
  intake: require('../modules/intake/intake.validation'),
};
const settingKey = { params: z.object({ key: z.string() }), body: z.object({ value: z.any() }) };

function clean(schema) {
  if (Array.isArray(schema)) return schema.map(clean);
  if (!schema || typeof schema !== 'object') return schema;
  const out = {};
  for (const [k, v] of Object.entries(schema)) {
    if (k === '$schema') continue;
    if (k === 'pattern' && schema.format === 'uuid') continue;
    if (k === 'maximum' && v === Number.MAX_SAFE_INTEGER) continue;
    if (k === 'minimum' && v === Number.MIN_SAFE_INTEGER) continue;
    out[k] = clean(v);
  }
  return out;
}

const toSchema = (s) => {
  const zs = s instanceof z.ZodType ? s : z.object(s);
  return clean(z.toJSONSchema(zs, { io: 'input', unrepresentable: 'any' }));
};

function parameters(def, path) {
  const params = [];
  const pathNames = [...path.matchAll(/\{(\w+)\}/g)].map((m) => m[1]);
  for (const name of pathNames) {
    params.push({ name, in: 'path', required: true, schema: { type: 'string', ...(name.endsWith('id') || name.endsWith('Id') ? { format: 'uuid' } : {}) } });
  }
  if (def?.query) {
    const js = toSchema(def.query);
    for (const [name, { description, ...schema }] of Object.entries(js.properties || {})) {
      params.push({ name, in: 'query', ...(description && { description }), required: (js.required || []).includes(name) && schema.default === undefined, schema });
    }
  }
  return params;
}

const ERR = (description) => ({ description, content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } });

/**
 * Route table: [method, path, tag, summary, { v: validation def, auth, perm, desc, ok, example, multipart, produces }]
 * perm documents the RBAC permission / role rule enforced by the route.
 */
// Said once here, repeated in every report
const REPORT = 'Covers only the teams you may report on; filters can narrow that, never widen it. sort and order apply to all filtered rows before paging; without page all rows are returned. format=csv returns every filtered row in the same order. Rows carry drilldown: links to the records behind a count. ';
const CREATED = 'from / to: the day the task was created. ';

const R = [
  // Auth
  ['post', '/auth/login', 'Auth', 'Sign in with email & password', { v: V.auth.login, auth: false, ok: 200, example: 'login', desc: 'Only failed attempts are limited: per account and address, and per address for all accounts together. Locks the account (423 ACCOUNT_LOCKED) after LOGIN_MAX_FAILED wrong passwords. Returns tokens, the employee, the mapped API role, managed team ids and the permission list for UI gating.' }],
  ['post', '/auth/refresh', 'Auth', 'Rotate refresh token', { v: V.auth.refresh, auth: false, desc: 'Has its own rate limit per address, in which only failed renewals count. On 429 keep the session and retry after Retry-After seconds. Each refresh token is single-use. Re-using a rotated token revokes all sessions (TOKEN_REUSED).' }],
  ['post', '/auth/logout', 'Auth', 'Revoke a refresh token (or all sessions when omitted)', { v: V.auth.logout, ok: 204 }],
  ['get', '/auth/me', 'Auth', 'Current employee, role, managed teams, permissions and modules', {}],
  ['get', '/me/modules', 'Auth', 'Modules the frontend should load for this employee: path, scope (own/team/department/organisation) and allowed actions', {}],
  ['post', '/auth/change-password', 'Auth', 'Change own password (invalidates existing tokens)', { v: V.auth.changePassword, ok: 204 }],
  ['get', '/meta/task-lifecycle', 'Auth', 'Task statuses, allowed transitions, who may set each one and which need a reason', {}],
  ['get', '/meta/role-permissions', 'Auth', 'Role and permission matrix: permissions, data scope and modules per role', {}],
  ['get', '/meta/enums', 'Auth', 'Enum values with display labels ("In_Progress" → "In Progress")', {}],

  // Directory
  ['get', '/employees', 'Directory', 'Search employee directory', { v: V.users.list, perm: 'user:read (all roles). Inactive employees visible to Admin only.' }],
  ['post', '/employees', 'Directory', 'Create employee (optionally with login + roles)', { v: V.users.create, perm: 'user:create (Management, Admin). daily_reporting_required: user:daily_reporting (Admin)', ok: 201, desc: 'daily_reporting_required as for PATCH /employees/{id}.' }],
  ['get', '/employees/{id}', 'Directory', 'Get employee', { v: V.users.byId }],
  ['patch', '/employees/{id}', 'Directory', 'Update employee', { v: V.users.update, perm: 'Management, Admin: any field. daily_reporting_required: user:daily_reporting (Admin). Others: own employee_name only.', desc: 'daily_reporting_required: true or false sets it for this person, null returns to the rule of the role (required for Employee, Scrum Master, Team Lead and Department Head; optional for Management, Administrator and SuperAdmin; the highest role decides). Responses have the value in force and daily_reporting { setting, role_default, source }. The value also applies to past days. Audited.' }],
  ['delete', '/employees/{id}', 'Directory', 'Soft-delete employee (sets deleted_at, revokes sessions)', { v: V.users.byId, perm: 'user:deactivate (Admin)', ok: 204 }],
  ['put', '/employees/{id}/roles', 'Directory', 'Change the roles of an employee (tema_nexus.roles ids)', { v: V.users.setRoles, perm: 'user:change_role (Management, Admin; audited). Granting SuperAdmin or Administrator: Super Admin', desc: 'role_ids are added; the primary role is replaced when it is not among them; with empty role_ids it stays. An employee always keeps at least one role (400 ROLE_REQUIRED), and one active Super Admin with a login must remain (409 LAST_SUPER_ADMIN). Taking the Scrum Master role away also removes the person\'s Scrum Master teams. Every other role the employee holds is kept and returned in kept_roles. To take a secondary role away name it in remove_role_ids. primary_role_id chooses the primary role; it is a label, access follows all roles together.' }],
  ['get', '/employees/{id}/scrum-teams', 'Directory', 'Teams a Scrum Master may view', { v: V.users.byId, perm: 'user:change_role (Management, Admin)' }],
  ['put', '/employees/{id}/scrum-teams', 'Directory', 'Replace the teams a Scrum Master may view', { v: V.users.setScrumTeams, perm: 'user:change_role (Management, Admin); never your own', desc: 'Only has effect while the employee holds the Scrum Master role, and is cleared when that role is taken away.' }],
  ['post', '/employees/{id}/password', 'Directory', 'Set / reset an employee login password', { v: V.users.setPassword, perm: 'user:update (Admin)', ok: 204 }],
  ['get', '/roles', 'Directory', 'Roles with the API role each maps to', {}],
  ['get', '/teams', 'Directory', 'List teams', { v: V.org.listQuery }],
  ['post', '/teams', 'Directory', 'Create team', { v: V.org.createTeam, desc: 'Without department_id (or with null) the team gets the default department, ERP. Any other active department can be chosen.', perm: 'org:manage (Admin)', ok: 201 }],
  ['get', '/teams/{id}', 'Directory', 'Team with lead and members', { v: V.org.byId }],
  ['patch', '/teams/{id}', 'Directory', 'Update team / set Team Lead', { v: V.org.updateTeam, perm: 'org:manage (Admin)' }],
  ['post', '/teams/{id}/members', 'Directory', 'Move employees into team', { v: V.org.members, perm: 'org:manage (Admin)' }],
  ['get', '/departments', 'Directory', 'List departments with teams', { v: V.org.listQuery, desc: 'is_default marks the department to preselect for a new team.' }],
  ['post', '/departments', 'Directory', 'Create department', { v: V.org.createDepartment, perm: 'org:manage (Admin)', ok: 201 }],
  ['patch', '/departments/{id}', 'Directory', 'Update department', { v: V.org.updateDepartment, perm: 'org:manage (Admin)' }],

  // Clients & projects
  ['get', '/clients', 'Clients', 'List clients', { v: V.clients.list, perm: 'client:read. Contact fields hidden unless client:read_contact (Team Lead+).' }],
  ['post', '/clients', 'Clients', 'Create client', { v: V.clients.create, perm: 'client:write (Department Head+)', ok: 201 }],
  ['get', '/clients/{id}', 'Clients', 'Get client with projects', { v: V.clients.byId }],
  ['patch', '/clients/{id}', 'Clients', 'Update client', { v: V.clients.update, perm: 'client:write (Department Head+)' }],
  ['delete', '/clients/{id}', 'Clients', 'Soft-delete client', { v: V.clients.byId, perm: 'client:write (Department Head+)', ok: 204 }],
  ['get', '/projects', 'Projects', 'List projects', { v: V.projects.list }],
  ['post', '/projects', 'Projects', 'Create project', { v: V.projects.create, perm: 'project:write (Department Head+)', ok: 201 }],
  ['get', '/projects/{id}', 'Projects', 'Project with milestones and task summary', { v: V.projects.byId }],
  ['patch', '/projects/{id}', 'Projects', 'Update project', { v: V.projects.update, perm: 'project:write or the project manager (who cannot change client/manager)' }],
  ['delete', '/projects/{id}', 'Projects', 'Soft-delete project', { v: V.projects.byId, perm: 'project:write', ok: 204 }],
  ['post', '/projects/{id}/milestones', 'Projects', 'Add milestone', { v: V.projects.createMilestone, ok: 201 }],
  ['patch', '/projects/{id}/milestones/{milestoneId}', 'Projects', 'Update milestone', { v: V.projects.updateMilestone }],
  ['delete', '/projects/{id}/milestones/{milestoneId}', 'Projects', 'Delete milestone', { v: V.projects.milestoneParams, ok: 204 }],

  // Tasks
  ['get', '/tasks', 'Tasks', 'List / search tasks visible to you', { v: V.tasks.list, desc: 'view=assigned|created|team|team_open|team_unassigned|claimable|dependencies|incoming_dependencies|verification. include_permissions=true adds the task-level permissions to every row. completed_from / completed_to filter on the completion date (completed_at); sort=closed_at sorts by it. Enum filters accept identifiers or labels, comma separated. Dashboard drill-down: bucket=all|open|completed|in_progress|new|on_hold|blocked|overdue plus team_id / client_id / project_id / department_id / assigned_to lists exactly the tasks behind a dashboard count (each dashboard row carries task_filter and drilldown). unassigned, no_project, no_client, no_team, no_estimate and no_effort (each true) list tasks where that value is missing; worked_from / worked_to: tasks with work logged in the period; view=reporting: only the teams your reports cover, as used by the drilldown links of reports. Each task has latest_update, overdue_days, days_since_last_update, planning and expected_completion_date.' }],
  ['post', '/tasks', 'Tasks', 'Create a main task', { v: V.tasks.create, ok: 201, example: 'task', desc: 'Without task:assign you create tasks only for yourself, or unassigned, in your own team; a Team Lead also for people and teams they lead; Management and above for everyone. Otherwise 403 TEAM_OUT_OF_SCOPE or ASSIGNEE_OUT_OF_SCOPE. One main task per work item: likely duplicates return 409 DUPLICATE_SUSPECTED with candidates. Resubmit with confirm_duplicate=true only after checking. task_number comes from the database sequence.' }],
  ['post', '/tasks/check-duplicates', 'Tasks', 'Preview duplicate candidates', { v: V.tasks.checkDuplicates }],
  ['get', '/tasks/{id}', 'Tasks', 'Task detail (assignments, dependencies, open issues, attachments, recent updates, permissions)', { v: V.tasks.byId }],
  ['patch', '/tasks/{id}', 'Tasks', 'Update task fields (audited)', { v: V.tasks.update }],
  ['delete', '/tasks/{id}', 'Tasks', 'Soft-delete task', { v: V.tasks.byId, perm: 'task:delete (Department Head+)', ok: 204 }],
  ['post', '/tasks/{id}/status', 'Tasks', 'Change status / verify & close / reopen', { v: V.tasks.changeStatus, desc: 'Only the transitions in GET /meta/task-lifecycle are accepted (409 INVALID_TRANSITION); permissions.allowed_transitions on the task lists those open to you. Completed only by the creator, the reviewer, Management or Admin, and only with no open dependencies (409 TASK_HAS_OPEN_ITEMS). Assignees hand back with Ready_for_Testing. Blocked needs blocker_reason. Reopening a closed task → Reopened. History is written by the database trigger.' }],
  ['get', '/tasks/{id}/status-history', 'Tasks', 'Status history (task_status_history)', { v: V.tasks.byId }],
  ['get', '/tasks/{id}/history', 'Tasks', 'Raw history: status changes, updates, audited edits (kept for existing screens; new screens use /timeline)', { v: V.tasks.byId }],
  ['put', '/tasks/{id}/planning', 'Tasks', 'Set estimate, remaining hours, expected completion date and next action', { v: V.tasks.planning }],
  ['get', '/tasks/{id}/timeline', 'Collaboration', 'One chronological timeline: creation, assignments, transfers, dependencies, status, work, comments, files, verification', { v: V.talk.timeline, desc: 'Every entry has { id, type, event, at, actor, title, text, data }. types filters by a comma separated list; meta.counts has the number per type.' }],
  ['get', '/tasks/{id}/comments', 'Collaboration', 'Comments with their replies', { v: V.talk.list }],
  ['post', '/tasks/{id}/comments', 'Collaboration', 'Comment or reply (parent_comment_id), with mentions', { v: V.talk.create, ok: 201, perm: 'Everyone who can see the task', desc: 'mentions holds employee ids. People who cannot see the task are refused (400), so a mention never reveals a task.' }],
  ['patch', '/tasks/{id}/comments/{commentId}', 'Collaboration', 'Edit your own comment', { v: V.talk.update, perm: 'Author' }],
  ['delete', '/tasks/{id}/comments/{commentId}', 'Collaboration', 'Delete a comment (its place in the thread stays)', { v: V.talk.byId, ok: 204, perm: 'Author, Management, Admin' }],
  ['get', '/tasks/{id}/mentionable', 'Collaboration', 'Employees to offer after typing @', { v: V.talk.mentionable }],
  ['post', '/tasks/{id}/transfer', 'Collaboration', 'Transfer the task to another team', { v: V.tasks.transfer, perm: 'Task owner, creator, Team Lead of the task team, Management, Admin', desc: 'task_id, task_number, creator and history stay. Without assigned_to the task waits unassigned in the queue of the receiving team, and its Team Lead is notified. Naming somebody else in assigned_to needs task:assign (permissions.can_transfer_to_employee on the task); otherwise 403 ASSIGNEE_OUT_OF_SCOPE and nothing is changed. keep_previous_owner=true keeps the old owner as contributor. If you can no longer see the task afterwards the answer has still_visible=false.' }],
  ['get', '/tasks/{id}/transfers', 'Collaboration', 'Transfer history', { v: V.tasks.byId }],
  ['post', '/tasks/{id}/claim', 'Queues', 'Take an unassigned task of your own team', { v: V.tasks.byId, desc: '409 ALREADY_CLAIMED when someone else was faster. Switched off with setting task.claimEnabled.' }],
  ['post', '/tasks/{id}/escalate', 'Reminders', 'Escalate to the Team Lead, the assignee\'s manager and the project manager', { v: V.reminders.escalate, perm: 'permissions.can_escalate on the task', desc: 'Once per person, task and day (409 ALREADY_ESCALATED).' }],
  ['get', '/tasks/{id}/assignments', 'Tasks', 'Assignment history', { v: V.tasks.byId }],
  ['post', '/tasks/{id}/assign', 'Tasks', 'Assign owner (primary) or add contributor', { v: V.tasks.assign, perm: 'Team Lead of the task team, creator, or Management/Admin', ok: 201, desc: 'A creator without task:assign can make only themselves the owner and add contributors only from their own team. Otherwise 403 ASSIGNEE_OUT_OF_SCOPE.' }],
  ['delete', '/tasks/{id}/assignments/{assignmentId}', 'Tasks', 'End an assignment', { v: V.tasks.endAssignment, ok: 204 }],

  // Dependencies
  ['get', '/tasks/{id}/dependencies', 'Dependencies', 'Dependencies of a task', { v: V.tasks.byId }],
  ['post', '/tasks/{id}/dependencies', 'Dependencies', 'Raise a cross-team dependency', { v: V.deps.create, ok: 201, example: 'dependency', desc: 'The database trigger notifies the allocated employee and the dependency team lead. With setting dependency.requireLeadAcceptance on, the dependency starts unallocated until the lead accepts.' }],
  ['get', '/dependencies', 'Dependencies', 'Dependencies: assigned to me / my team / requested by me / all visible', { v: V.deps.list, desc: 'team_id and department_id are those of the receiving team; client_id, project_id and priority those of the main task. created_from / created_to take a day or an exact time.' }],
  ['get', '/dependencies/{id}', 'Dependencies', 'Get dependency', { v: V.deps.byId }],
  ['patch', '/dependencies/{id}', 'Dependencies', 'Edit / reallocate / move team', { v: V.deps.update }],
  ['post', '/dependencies/{id}/status', 'Dependencies', 'Move through Assigned → Acknowledged → In Progress → Blocked → Completed / Cancelled', { v: V.deps.changeStatus, desc: 'Completing a dependency never closes the main task; its owner is asked to verify. Blocked flags the main task as blocked until resolved.' }],
  ['post', '/dependencies/{id}/accept', 'Dependencies', 'Team Lead accepts by allocating an employee', { v: V.deps.accept }],

  // Issues
  ['get', '/issues', 'Issues', 'Issues & blockers', { v: V.issues.list }],
  ['post', '/issues', 'Issues', 'Raise an issue (ISS- number)', { v: V.issues.create, ok: 201 }],
  ['get', '/issues/{id}', 'Issues', 'Issue with updates', { v: V.issues.byId }],
  ['patch', '/issues/{id}', 'Issues', 'Update issue', { v: V.issues.update }],
  ['post', '/issues/{id}/status', 'Issues', 'Change issue status (resolving lifts its task block)', { v: V.issues.changeStatus }],
  ['post', '/issues/{id}/updates', 'Issues', 'Comment on an issue', { v: V.issues.addUpdate, ok: 201 }],
  ['get', '/tasks/{id}/issues', 'Issues', 'Issues on a task', { v: V.tasks.byId }],
  ['post', '/tasks/{id}/issues', 'Issues', 'Raise an issue on a task (block_task=true flags the task blocked)', { v: V.issues.createForTask, ok: 201 }],

  // Queues, work logs
  ['get', '/queues', 'Queues', 'All task queues of the signed-in employee with their counts and the request that lists each one', {}],
  ['get', '/tasks/{id}/updates', 'Work logs', 'Work entries and system notes of a task', { v: V.worklogs.listForTask, desc: 'work_logs_only=true leaves out system notes.' }],
  ['post', '/tasks/{id}/updates', 'Work logs', 'Add a work entry', { v: V.worklogs.add, ok: 201, desc: 'work_date defaults to today. Send a new client_entry_id (UUID) per form: repeating the request returns the first entry instead of adding a second. An employee cannot exceed 24 hours a day (409 DAILY_HOURS_EXCEEDED).' }],
  ['patch', '/tasks/{id}/updates/{updateId}', 'Work logs', 'Correct a work entry (before and after are kept)', { v: V.worklogs.correct, perm: 'Author within worklog.correctionWindowDays; their Team Lead, Management, Admin' }],
  ['delete', '/tasks/{id}/updates/{updateId}', 'Work logs', 'Void a work entry (kept, but no longer counted)', { v: V.worklogs.voidEntry, ok: 204, perm: 'As for corrections' }],
  ['get', '/tasks/{id}/updates/{updateId}/history', 'Work logs', 'Corrections of a work entry', { v: V.worklogs.corrections }],
  ['get', '/work-logs', 'Work logs', 'Work entries across tasks: own, and those of your teams', { v: V.worklogs.list, desc: 'from / to filter on work_date. meta.total_hours is the sum over all pages. team_id and department_id are those of the employee; client, project, status and priority those of the task. format=csv returns every filtered entry in the same order.' }],
  ['get', '/work-logs/summary', 'Work logs', 'Hours per employee, team, task, client, project or day', { v: V.worklogs.summary, desc: 'Same filters and scope as GET /work-logs. sort and order apply to all rows before paging. format=csv is the Hours Logged export: every filtered row, columns key, label, hours, entries, entries_without_hours, tasks, employees, days. drilldown.entries on a row lists its entries. At most 366 days.' }],

  // Daily submissions
  ['post', '/submissions', 'Daily submissions', 'Submit (or replace) the daily work submission', { v: V.subs.upsert, ok: 201, desc: 'One per employee per day; sending the day again edits it. task_updates holds the work entries of the day and is saved to the same table as POST /tasks/{id}/updates, so hours count once. By default the list replaces the entries of this submission: changed lines are corrected, missing lines are voided, and work logged from the task page is recognised and never removed. task_updates_mode=append only adds. Without task_updates, or with an empty list, only the summary changes; to remove all entries send [] with task_updates_mode=replace.' }],
  ['get', '/submissions', 'Daily submissions', 'List submissions (own; Team Leads: their teams)', { v: V.subs.list }],
  ['get', '/submissions/missing', 'Daily submissions', 'Employees without a submission for a date', { v: V.subs.missing, perm: 'submission:review (Scrum Master, Team Lead and above)', desc: 'count and employees: everybody who should have submitted and has not. missing_count are those with status Missing (a past day), pending_count those with Pending or InProgress (today, still open). The list is empty on weekly days off and holidays (is_working_day=false). People on leave are listed under on_leave, exempt people under exempt, and people who do not have to report daily under not_required. Inactive accounts are never listed.' }],
  ['get', '/submissions/{id}', 'Daily submissions', 'Get submission with the work entries of the day', { v: V.subs.byId }],
  ['get', '/submissions/day', 'Daily submissions', 'One day: submission (or null), work entries, total hours and status', { v: V.subs.day, desc: 'Defaults to today and yourself.' }],
  ['get', '/submissions/status', 'Daily submissions', 'Status per employee and day', { v: V.subs.status, desc: 'Submitted, Late, Pending (today, nothing yet), InProgress (today, work logged but not submitted), Missing (a past working day that was not submitted, with or without work logged), OnLeave, Exempt, Holiday, NonWorkingDay, NotRequired. Pending and InProgress exist only for today, Missing only for past days; the day ends at midnight in the business time zone. People who do not have to report daily are included as NotRequired, with every filter. Days to come show only leave, holidays, exemptions and days off. meta.counts has the totals over all pages. sort and order apply to all rows before paging. format=csv is the Day-by-day Status export: every filtered row, columns date, employee_name, team_name, status, submitted_at, hours_logged, entry_count, tasks_worked. client_id and project_id: people with a task or work for them. At most 92 days, or 3660 for one employee_id.' }],

  // Reminders & calendar
  ['post', '/reminders', 'Reminders', 'Remind one person, a team or all your teams', { v: V.reminders.send, perm: 'reminder:send (Scrum Master, Team Lead, Department Head, Management, Admin), own teams only', desc: 'The same reminder reaches a person once a day, whoever sends it. skipped gives a reason per person: ALREADY_SUBMITTED, ON_LEAVE, EXEMPT, NON_WORKING_DAY, NOT_REQUIRED, ALREADY_REMINDED, OUT_OF_SCOPE, INACTIVE, NOT_EXPECTED. dry_run=true previews without sending.' }],
  ['get', '/reminders', 'Reminders', 'Reminders sent', { v: V.reminders.list, perm: 'reminder:send' }],
  ['get', '/calendar', 'Calendar', 'Holidays, and leave and exemptions of the people you can see', { v: V.calendar.list }],
  ['post', '/calendar', 'Calendar', 'Add a holiday, approved leave or a reminder exemption', { v: V.calendar.create, ok: 201, desc: 'entry_type Exemption: no daily submission is expected from employee_id on these days, and no reminder is sent.', perm: 'Leave and exemptions: Team Lead of the employee, Management, Admin. Holidays: Management, Admin' }],
  ['delete', '/calendar/{id}', 'Calendar', 'Remove a holiday, leave or exemption', { v: V.calendar.byId, ok: 204, perm: 'As for adding' }],

  // Meetings & calls
  ['get', '/meetings', 'Meetings', 'List meetings', { v: V.meetings.list }],
  ['post', '/meetings', 'Meetings', 'Create meeting (participants, minutes, action items)', { v: V.meetings.create, ok: 201 }],
  ['get', '/meetings/{id}', 'Meetings', 'Meeting detail', { v: V.meetings.byId }],
  ['patch', '/meetings/{id}', 'Meetings', 'Update meeting (organizer)', { v: V.meetings.update }],
  ['delete', '/meetings/{id}', 'Meetings', 'Delete meeting (organizer)', { v: V.meetings.byId, ok: 204 }],
  ['put', '/meetings/{id}/minutes', 'Meetings', 'Record minutes', { v: V.meetings.minutes }],
  ['post', '/meetings/{id}/attendance', 'Meetings', 'Set attendance (organizer: anyone; others: self)', { v: V.meetings.attendance }],
  ['post', '/meetings/{id}/action-items', 'Meetings', 'Add action item', { v: V.meetings.addActionItem, ok: 201 }],
  ['get', '/action-items/mine', 'Meetings', 'My action items', { v: V.meetings.myActionItems }],
  ['patch', '/action-items/{id}', 'Meetings', 'Update / complete action item', { v: V.meetings.updateActionItem }],
  ['post', '/action-items/{id}/convert-to-task', 'Meetings', 'Turn action item into a task (duplicate-checked)', { v: V.meetings.convert, ok: 201 }],
  ['get', '/calls', 'Calls', 'Call log', { v: V.calls.list }],
  ['post', '/calls', 'Calls', 'Log a call', { v: V.calls.create, ok: 201 }],
  ['get', '/calls/{id}', 'Calls', 'Get call', { v: V.calls.byId }],
  ['patch', '/calls/{id}', 'Calls', 'Update call', { v: V.calls.update }],
  ['delete', '/calls/{id}', 'Calls', 'Delete call', { v: V.calls.byId, ok: 204 }],
  ['post', '/calls/{id}/convert-to-task', 'Calls', 'Turn a call into a task (source = Call)', { v: V.calls.convert, ok: 201 }],

  // Notifications
  ['get', '/notifications', 'Notifications', 'My notifications (meta.unread)', { v: V.notifications.list }],
  ['get', '/notifications/unread-count', 'Notifications', 'Unread count', {}],
  ['post', '/notifications/read', 'Notifications', 'Mark as read', { v: V.notifications.ids }],
  ['post', '/notifications/read-all', 'Notifications', 'Mark all as read', {}],
  ['post', '/notifications/archive', 'Notifications', 'Archive', { v: V.notifications.ids }],
  ['get', '/notifications/preferences', 'Notifications', 'Channel preferences per event', {}],
  ['put', '/notifications/preferences/{eventKey}', 'Notifications', 'Set channel preference for an event', { v: V.notifications.preference }],

  // Attachments
  ['post', '/attachments/{entityType}/{entityId}', 'Attachments', 'Upload files to a task (or via its dependency / issue)', { v: V.attachments.target, multipart: true, ok: 201, desc: 'Max 5 files. MIME allow-list checked against file content.' }],
  ['get', '/attachments/{entityType}/{entityId}', 'Attachments', 'List task attachments', { v: V.attachments.target }],
  ['get', '/attachments/{id}/download', 'Attachments', 'Download (always as attachment)', { v: V.attachments.byId, produces: 'application/octet-stream' }],
  ['delete', '/attachments/{id}', 'Attachments', 'Delete attachment', { v: V.attachments.byId, ok: 204 }],

  // Dashboards & reports
  ['get', '/dashboards/me', 'Reports', 'My dashboard', { desc: 'daily_submission_status_today tells why a missing submission is not expected (OnLeave, Exempt, Holiday, NonWorkingDay, NotRequired).' }],
  ['get', '/dashboards/team', 'Reports', 'Team dashboard (views + dependencies + missing submissions)', { v: V.reports.team, perm: 'report:team (own teams) / report:org', desc: 'open_tasks and pending_verification_tasks (Ready for Testing or Testing) per team, with drilldown links to exactly these tasks, and added up in summary. daily_submissions_today and missing_daily_submission_today leave out days off, holidays, leave, exemptions and people who do not have to report daily. daily_submissions_today: expected = submitted + pending + missing. Today can only be pending, so missing is 0; missing_daily_submission_today lists the people still pending.' }],
  ['get', '/dashboards/management', 'Reports', 'Management dashboard (vw_management_dashboard_summary and friends)', { perm: 'report:org (Management/Admin)' }],
  ['get', '/reports/tasks', 'Reports', 'Task report grouped by team/client/project/assignee/status/priority/category/source', { v: V.reports.taskReport, desc: REPORT + 'created and completed count the period from / to (default: the last 30 days); open, blocked and overdue are the present state of tasks created up to its end.' }],
  ['get', '/reports/dependencies', 'Reports', 'Dependency report per receiving team', { v: V.reports.dependencyReport, desc: REPORT + 'from / to: the day the dependency was raised. Teams and departments are those receiving it.' }],
  ['get', '/reports/submissions', 'Reports', 'Days submitted and hours per employee (calendar days; see submission-compliance for working days)', { v: V.reports.submissionReport, desc: REPORT + 'People who do not have to report daily are listed only if they submitted or logged work, with expected_days 0. days_missing counts past days only; today is in pending_today until it is submitted.' }],
  ['get', '/reports/daily-updates', 'Reports', 'Daily work updates with hours by work date', { v: V.reports.dailyUpdates, desc: REPORT + 'client_id and project_id: days with work on such a task.' }],
  ['get', '/reports/employee-summary', 'Reports', 'Task counts per employee', { v: V.reports.employeeSummary, desc: REPORT + CREATED }],
  ['get', '/reports/task-history', 'Reports', 'Creation / closure / status history (vw_task_creation_closure_history)', { v: V.reports.taskHistory, desc: REPORT + 'from / to: the time of the status change.' }],
  ['get', '/dashboards/department', 'Reports', 'Department dashboard: teams per department with clickable counts; Management also gets teams without a department', { v: V.reports.department, perm: 'report:department (own department) / report:org' }],
  ['get', '/reports/trends', 'Reports', 'Day-by-day activity: tasks created and completed, daily submissions, task updates, hours', { v: V.reports.trends, desc: REPORT + 'At most 366 days.' }],
  ['get', '/reports/workload', 'Reports', 'Estimated remaining effort and open work per employee', { v: V.reports.workload, desc: REPORT + CREATED + 'Open tasks only.' }],
  ['get', '/reports/client-standup', 'Reports', 'Client-wise daily standup summary for one day', { v: V.reports.clientStandup, desc: 'Covers only the teams you may report on.' }],
  ['get', '/reports/task-ageing', 'Reports', 'Age of open tasks, days in the current status and days since the last work', { v: V.reports.taskAgeing, desc: REPORT + CREATED + 'min_age_days / max_age_days narrow by age.' }],
  ['get', '/reports/blockers', 'Reports', 'Blocked tasks, open dependencies and open issues, oldest first', { v: V.reports.blockers, desc: REPORT + 'from / to: since when it is blocked or open. kind=task, dependency or issue.' }],
  ['get', '/reports/submission-compliance', 'Reports', 'Expected, on-time, late and missing daily submissions per employee', { v: V.reports.submissionCompliance, desc: REPORT + 'Lists the people who must report daily. Weekly days off, holidays, leave and exemptions are not expected. missing counts past days only; today is in pending_today until it is submitted, and not in expected_days. At most 92 days.' }],
  ['get', '/reports/effort', 'Reports', 'Estimated, actual and remaining hours per task, client, project, team or assignee', { v: V.reports.effort, desc: REPORT + 'from / to: tasks worked on in the period. estimated_hours and actual_hours are those of the whole task; hours_in_period are the hours logged in the period. forecast_variance_hours = actual + remaining - estimated.' }],
  ['get', '/reports/data-quality', 'Reports', 'Missing or inconsistent master data', { v: V.reports.dataQuality, perm: 'report:org', desc: 'items has the first 50 records of each check; drilldown.count opens all of them.' }],
  ['get', '/reports/data-quality/{key}', 'Reports', 'All records behind one data-quality count', { v: V.reports.dataQualityRecords, perm: 'report:org', desc: 'key is the key of a row of GET /reports/data-quality.' }],
  ['get', '/reports/client-summary', 'Reports', 'Task counts per client', { v: V.reports.clientSummary, perm: 'report:org', desc: REPORT + CREATED }],
  ['get', '/reports/project-progress', 'Reports', 'Task counts and progress per project', { v: V.reports.projectProgress, perm: 'report:org', desc: REPORT + CREATED + 'status is the task status; project_status that of the project.' }],

  // Intake
  ['get', '/intake/messages', 'Intake', 'WhatsApp / email messages awaiting review', { v: V.intake.listMessages }],
  ['post', '/intake/messages', 'Intake', 'Log a message manually', { v: V.intake.manualMessage, ok: 201 }],
  ['get', '/intake/messages/{source}/{id}', 'Intake', 'Message with draft and duplicate candidates', { v: V.intake.msgParams }],
  ['post', '/intake/messages/{source}/{id}/draft', 'Intake', 'Create a draft from a message', { v: V.intake.msgParams, ok: 201 }],
  ['patch', '/intake/messages/{source}/{id}/draft', 'Intake', 'Edit the draft', { v: V.intake.updateDraft }],
  ['post', '/intake/messages/{source}/{id}/confirm', 'Intake', 'Confirm → create the main task (manual only)', { v: V.intake.confirm, ok: 201 }],
  ['post', '/intake/messages/{source}/{id}/merge', 'Intake', 'Merge into an existing task as an update', { v: V.intake.merge }],
  ['post', '/intake/messages/{source}/{id}/ignore', 'Intake', 'Ignore (not a task)', { v: V.intake.ignore, ok: 204 }],
  ['post', '/integrations/whatsapp/webhook', 'Intake', 'WhatsApp Business webhook (X-Hub-Signature-256)', { auth: false }],
  ['post', '/integrations/email/inbound', 'Intake', 'Inbound email webhook (HMAC X-Signature + X-Timestamp)', { auth: false }],

  // Admin
  ['get', '/audit-logs', 'Admin', 'Audit log', { perm: 'audit:read (Super Admin)' }],
  ['get', '/settings', 'Admin', 'Application settings', { perm: 'settings:manage (Super Admin): all. settings:working_days (Admin): weekly days off and automatic reminders only', desc: 'writable tells whether the signed-in person may change the setting.' }],
  ['put', '/settings/{key}', 'Admin', 'Update a whitelisted setting', { v: settingKey, perm: 'calendar.weeklyOffDays: Super Admin, Admin. reminders.dailyUpdate, reminders.escalation, reminders.overdue: Super Admin, and Admins named in reminders.administrators. Everything else: Super Admin', desc: 'Saved together with an audit entry holding the previous and the new value.' }],
];

const EXAMPLES = {
  login: {
    accessToken: 'eyJhbGciOiJIUzI1NiIs…',
    refreshToken: 'q3Jr…',
    tokenType: 'Bearer',
    expiresIn: '15m',
    refreshTokenExpiresAt: '2026-12-16T09:00:00.000Z',
    employee: { employee_id: 'uuid', employee_name: 'John Doe', email: 'john@tema-systems.com', team: { team_id: 'uuid', team_name: 'Full Stack' } },
    role: 'EMPLOYEE',
    managed_team_ids: [],
    permissions: ['task:read', 'task:create', '…'],
  },
  task: {
    data: {
      task_id: 'uuid',
      task_number: 'TSK-0000042',
      task_title: 'Coke invoice sync failing',
      task_description: 'Invoices from X3 are not syncing to the portal',
      task_category: 'Bug_Fix',
      client: { client_id: 'uuid', client_code: 'COKE', client_name: 'Coke' },
      team: { team_id: 'uuid', team_name: 'Full Stack' },
      creator: { employee_id: 'uuid', employee_name: 'John Doe' },
      assignee: { employee_id: 'uuid', employee_name: 'John Doe' },
      priority: 'High',
      status: 'Assigned',
      task_date: '2026-12-09',
      due_date: '2026-12-12',
      percentage_completed: 0,
      is_blocked: false,
      source: 'Manual',
      is_overdue: false,
      permissions: { can_edit: true, can_assign: true, can_close: true, can_change_status: true },
    },
  },
  dependency: {
    data: {
      dependency_id: 'uuid',
      status: 'Assigned',
      dependency_description: 'Enable new SKU range in X3 price list',
      main_task: { task_id: 'uuid', task_number: 'TSK-0000042', task_title: 'Coke pricing interface issue' },
      allocated_employee: { employee_id: 'uuid', employee_name: 'Paul Smith' },
      dependency_team: { team_id: 'uuid', team_name: 'X3' },
      requires_lead_acceptance: false,
    },
  },
};

function build() {
  const paths = {};
  for (const [method, path, tag, summary, o] of R) {
    const p = path.replace(/:(\w+)/g, '{$1}');
    const op = {
      tags: [tag],
      summary,
      operationId: `${method}${p.replace(/[{}]/g, '').replace(/[^a-zA-Z0-9]+(.)?/g, (m, c) => (c ? c.toUpperCase() : ''))}`,
      description: [o.desc, o.perm ? `**Authorization:** ${o.perm}` : null].filter(Boolean).join('\n\n') || undefined,
      parameters: parameters(o.v, p),
      responses: {},
    };
    if (o.auth === false) op.security = [];
    const sample = captured[`${method.toUpperCase()} ${p}`];
    if (o.v?.body) {
      op.requestBody = { required: true, content: { 'application/json': { schema: toSchema(o.v.body), ...(sample?.request ? { example: sample.request } : {}) } } };
    }
    if (o.multipart) {
      op.requestBody = {
        required: true,
        content: {
          'multipart/form-data': {
            schema: { type: 'object', properties: { files: { type: 'array', items: { type: 'string', format: 'binary' } } }, required: ['files'] },
          },
        },
      };
    }
    const ok = o.ok || 200;
    op.responses[ok] =
      ok === 204
        ? { description: 'No content' }
        : {
            description: 'Success',
            content: {
              [o.produces || 'application/json']: o.produces
                ? { schema: { type: 'string' } }
                : { schema: { type: 'object' }, ...(sample ? { example: sample.response } : o.example ? { example: EXAMPLES[o.example] } : {}) },
            },
          };
    if (o.v) op.responses[422] = ERR('Validation error');
    if (o.auth !== false) {
      op.responses[401] = ERR('Missing/invalid/expired token');
      op.responses[403] = ERR('Insufficient role or permission');
    }
    if (p.includes('{')) op.responses[404] = ERR('Not found (or not visible to you)');
    if (['post', 'patch', 'put'].includes(method)) op.responses[409] = ERR('Conflict (duplicate, invalid state transition, …)');
    op.responses[429] = ERR('Rate limited');
    paths[p] = paths[p] || {};
    paths[p][method] = op;
  }

  return {
    openapi: '3.1.0',
    info: {
      title: 'TEMA NEXUS API',
      version: pkg.version,
      description: [
        'Enterprise work-management API on the existing tema_nexus PostgreSQL schema (operational platform – not an HRMS).',
        '',
        '**Fields & enums:** field names match the tema_nexus columns (snake_case). Enum values are returned as identifiers (In_Progress); input accepts identifiers or labels ("In Progress"). GET /meta/enums gives the labels.',
        '',
        '**Auth:** `Authorization: Bearer <accessToken>` from `POST /auth/login`. Access tokens are short-lived; refresh with `POST /auth/refresh` (rotating, single-use refresh tokens).',
        '',
        '**Roles:** EMPLOYEE, SCRUM_MASTER, TEAM_LEAD, DEPARTMENT_HEAD, MANAGEMENT, ADMIN, SUPER_ADMIN. GET /me/modules lists the modules for the signed-in role. Data is scoped per role; records you cannot see return 404.',
        '',
        '**Pagination:** list endpoints accept `page` & `pageSize` (≤100) and return `{ data, meta: { page, pageSize, total, totalPages } }`. Reports return every row unless `page` is given.',
        '',
        '**Errors:** every error uses the `Error` schema: `{ error: { code, message, details?, requestId } }`.',
      ].join('\n'),
    },
    servers: [
      ...(config.publicUrl ? [{ url: `${config.publicUrl}/api/v1`, description: 'Public server' }] : []),
      { url: '/api/v1', description: 'This server' },
    ],
    security: [{ bearerAuth: [] }],
    tags: [...new Set(R.map((r) => r[2]))].map((name) => ({ name })),
    paths,
    components: {
      securitySchemes: { bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' } },
      schemas: {
        Error: {
          type: 'object',
          required: ['error'],
          properties: {
            error: {
              type: 'object',
              required: ['code', 'message', 'requestId'],
              properties: {
                code: {
                  type: 'string',
                  examples: ['VALIDATION_ERROR', 'UNAUTHORIZED', 'TOKEN_EXPIRED', 'FORBIDDEN', 'TEAM_OUT_OF_SCOPE', 'ASSIGNEE_OUT_OF_SCOPE', 'NOT_FOUND', 'DUPLICATE_SUSPECTED', 'TASK_HAS_OPEN_ITEMS', 'INVALID_TRANSITION', 'ALREADY_CLAIMED', 'CONCURRENT_CHANGE', 'DAILY_HOURS_EXCEEDED', 'ENTRY_VOIDED', 'ALREADY_ESCALATED', 'RATE_LIMITED'],
                },
                message: { type: 'string' },
                details: {},
                requestId: { type: 'string' },
              },
            },
          },
          example: {
            error: {
              code: 'VALIDATION_ERROR',
              message: 'Validation failed',
              details: [{ location: 'body', path: 'title', message: 'Too small: expected string to have >=3 characters', code: 'too_small' }],
              requestId: '2f0c1c9e-…',
            },
          },
        },
      },
    },
  };
}

module.exports = { build, routes: R };
