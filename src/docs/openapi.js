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

const V = {
  auth: require('../modules/auth/auth.validation'),
  users: require('../modules/users/users.validation'),
  org: require('../modules/org/org.validation'),
  clients: require('../modules/clients/clients.validation'),
  projects: require('../modules/projects/projects.validation'),
  tasks: require('../modules/tasks/tasks.validation'),
  deps: require('../modules/dependencies/dependencies.validation'),
  issues: require('../modules/issues/issues.validation'),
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
    for (const [name, schema] of Object.entries(js.properties || {})) {
      params.push({ name, in: 'query', required: (js.required || []).includes(name) && schema.default === undefined, schema });
    }
  }
  return params;
}

const ERR = (description) => ({ description, content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } });

/**
 * Route table: [method, path, tag, summary, { v: validation def, auth, perm, desc, ok, example, multipart, produces }]
 * perm documents the RBAC permission / role rule enforced by the route.
 */
const R = [
  // Auth
  ['post', '/auth/login', 'Auth', 'Sign in with email & password', { v: V.auth.login, auth: false, ok: 200, example: 'login', desc: 'Rate limited. Locks the account (423 ACCOUNT_LOCKED) after LOGIN_MAX_FAILED wrong passwords. Returns tokens, the employee, the mapped API role, managed team ids and the permission list for UI gating.' }],
  ['post', '/auth/refresh', 'Auth', 'Rotate refresh token', { v: V.auth.refresh, auth: false, desc: 'Each refresh token is single-use. Re-using a rotated token revokes all sessions (TOKEN_REUSED).' }],
  ['post', '/auth/logout', 'Auth', 'Revoke a refresh token (or all sessions when omitted)', { v: V.auth.logout, ok: 204 }],
  ['get', '/auth/me', 'Auth', 'Current employee, role, managed teams, permissions and modules', {}],
  ['get', '/me/modules', 'Auth', 'Modules the frontend should load for this employee: path, scope (own/team/department/organisation) and allowed actions', {}],
  ['post', '/auth/change-password', 'Auth', 'Change own password (invalidates existing tokens)', { v: V.auth.changePassword, ok: 204 }],
  ['get', '/meta/enums', 'Auth', 'Enum values with display labels ("In_Progress" → "In Progress")', {}],

  // Directory
  ['get', '/employees', 'Directory', 'Search employee directory', { v: V.users.list, perm: 'user:read (all roles). Inactive employees visible to Admin only.' }],
  ['post', '/employees', 'Directory', 'Create employee (optionally with login + roles)', { v: V.users.create, perm: 'user:create (Admin/PMO)', ok: 201 }],
  ['get', '/employees/{id}', 'Directory', 'Get employee', { v: V.users.byId }],
  ['patch', '/employees/{id}', 'Directory', 'Update employee', { v: V.users.update, perm: 'Admin: any field. Others: own employee_name only.' }],
  ['delete', '/employees/{id}', 'Directory', 'Soft-delete employee (sets deleted_at, revokes sessions)', { v: V.users.byId, perm: 'user:deactivate (Admin)', ok: 204 }],
  ['put', '/employees/{id}/roles', 'Directory', 'Replace employee roles (tema_nexus.roles ids)', { v: V.users.setRoles, perm: 'user:change_role (Admin, audited)' }],
  ['post', '/employees/{id}/password', 'Directory', 'Set / reset an employee login password', { v: V.users.setPassword, perm: 'user:update (Admin)', ok: 204 }],
  ['get', '/roles', 'Directory', 'Roles with the API role each maps to', {}],
  ['get', '/teams', 'Directory', 'List teams', { v: V.org.listQuery }],
  ['post', '/teams', 'Directory', 'Create team', { v: V.org.createTeam, perm: 'org:manage (Admin)', ok: 201 }],
  ['get', '/teams/{id}', 'Directory', 'Team with lead and members', { v: V.org.byId }],
  ['patch', '/teams/{id}', 'Directory', 'Update team / set Team Lead', { v: V.org.updateTeam, perm: 'org:manage (Admin)' }],
  ['post', '/teams/{id}/members', 'Directory', 'Move employees into team', { v: V.org.members, perm: 'org:manage (Admin)' }],
  ['get', '/departments', 'Directory', 'List departments with teams', { v: V.org.listQuery }],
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
  ['get', '/tasks', 'Tasks', 'List / search tasks visible to you', { v: V.tasks.list, desc: 'view=assigned|created|team|dependencies|verification. Enum filters accept identifiers or labels, comma separated.' }],
  ['post', '/tasks', 'Tasks', 'Create a main task', { v: V.tasks.create, ok: 201, example: 'task', desc: 'One main task per work item: likely duplicates return 409 DUPLICATE_SUSPECTED with candidates. Resubmit with confirm_duplicate=true only after checking. task_number comes from the database sequence.' }],
  ['post', '/tasks/check-duplicates', 'Tasks', 'Preview duplicate candidates', { v: V.tasks.checkDuplicates }],
  ['get', '/tasks/{id}', 'Tasks', 'Task detail (assignments, dependencies, open issues, attachments, recent updates, permissions)', { v: V.tasks.byId }],
  ['patch', '/tasks/{id}', 'Tasks', 'Update task fields (audited)', { v: V.tasks.update }],
  ['delete', '/tasks/{id}', 'Tasks', 'Soft-delete task', { v: V.tasks.byId, perm: 'task:delete (Department Head+)', ok: 204 }],
  ['post', '/tasks/{id}/status', 'Tasks', 'Change status / verify & close / reopen', { v: V.tasks.changeStatus, desc: 'Completed only by the creator (or Admin) and only with no open dependencies (409 TASK_HAS_OPEN_ITEMS). Assignees hand back with Ready_for_Testing. Blocked needs blocker_reason. Reopening a closed task → Reopened. History is written by the database trigger.' }],
  ['get', '/tasks/{id}/status-history', 'Tasks', 'Status history (task_status_history)', { v: V.tasks.byId }],
  ['get', '/tasks/{id}/history', 'Tasks', 'Full timeline: status changes, updates, audited edits', { v: V.tasks.byId }],
  ['get', '/tasks/{id}/updates', 'Tasks', 'Task updates', { v: V.tasks.listUpdates }],
  ['post', '/tasks/{id}/updates', 'Tasks', 'Add an update (optionally progress % and hours)', { v: V.tasks.addUpdate, ok: 201 }],
  ['get', '/tasks/{id}/assignments', 'Tasks', 'Assignment history', { v: V.tasks.byId }],
  ['post', '/tasks/{id}/assign', 'Tasks', 'Assign owner (primary) or add contributor', { v: V.tasks.assign, perm: 'Team Lead of the task team, creator, or Management/Admin', ok: 201 }],
  ['delete', '/tasks/{id}/assignments/{assignmentId}', 'Tasks', 'End an assignment', { v: V.tasks.endAssignment, ok: 204 }],

  // Dependencies
  ['get', '/tasks/{id}/dependencies', 'Dependencies', 'Dependencies of a task', { v: V.tasks.byId }],
  ['post', '/tasks/{id}/dependencies', 'Dependencies', 'Raise a cross-team dependency', { v: V.deps.create, ok: 201, example: 'dependency', desc: 'The database trigger notifies the allocated employee and the dependency team lead. With setting dependency.requireLeadAcceptance on, the dependency starts unallocated until the lead accepts.' }],
  ['get', '/dependencies', 'Dependencies', 'Dependencies: assigned to me / my team / requested by me / all visible', { v: V.deps.list }],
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

  // Daily submissions
  ['post', '/submissions', 'Daily submissions', 'Submit (or replace) the daily work submission', { v: V.subs.upsert, ok: 201, desc: 'One per employee per day. Optional task_updates are written to each task in the same call.' }],
  ['get', '/submissions', 'Daily submissions', 'List submissions (own; Team Leads: their teams)', { v: V.subs.list }],
  ['get', '/submissions/missing', 'Daily submissions', 'Employees without a submission for a date', { v: V.subs.missing, perm: 'submission:review (Team Lead+)' }],
  ['get', '/submissions/{id}', 'Daily submissions', 'Get submission', { v: V.subs.byId }],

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
  ['get', '/dashboards/me', 'Reports', 'My dashboard', {}],
  ['get', '/dashboards/team', 'Reports', 'Team dashboard (views + dependencies + missing submissions)', { v: V.reports.team, perm: 'report:team (own teams) / report:org' }],
  ['get', '/dashboards/management', 'Reports', 'Management dashboard (vw_management_dashboard_summary and friends)', { perm: 'report:org (Management/Admin)' }],
  ['get', '/reports/tasks', 'Reports', 'Task report grouped by team/client/project/assignee/status/priority/category/source', { v: V.reports.taskReport }],
  ['get', '/reports/dependencies', 'Reports', 'Dependency report per receiving team', { v: V.reports.dependencyReport }],
  ['get', '/reports/submissions', 'Reports', 'Daily submission compliance', { v: V.reports.submissionReport }],
  ['get', '/reports/daily-updates', 'Reports', 'Daily work updates (vw_daily_work_updates)', { v: V.reports.dailyUpdates }],
  ['get', '/reports/employee-summary', 'Reports', 'Per-employee task summary (vw_employee_task_summary)', { v: V.reports.teamScoped }],
  ['get', '/reports/task-history', 'Reports', 'Creation / closure / status history (vw_task_creation_closure_history)', { v: V.reports.taskHistory }],
  ['get', '/reports/client-summary', 'Reports', 'Client task summary (vw_client_task_summary)', { v: V.reports.orgOnly, perm: 'report:org' }],
  ['get', '/reports/project-progress', 'Reports', 'Project progress (vw_project_progress)', { v: V.reports.orgOnly, perm: 'report:org' }],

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
  ['get', '/audit-logs', 'Admin', 'Audit log', { perm: 'audit:read (Management/Admin)' }],
  ['get', '/settings', 'Admin', 'Application settings', { perm: 'settings:manage (Admin)' }],
  ['put', '/settings/{key}', 'Admin', 'Update a whitelisted setting', { v: settingKey, perm: 'settings:manage (Admin)' }],
];

const EXAMPLES = {
  login: {
    accessToken: 'eyJhbGciOiJIUzI1NiIs…',
    refreshToken: 'q3Jr…',
    tokenType: 'Bearer',
    expiresIn: '15m',
    refreshTokenExpiresAt: '2026-12-16T09:00:00.000Z',
    employee: { employee_id: 'uuid', employee_name: 'John Doe', email: 'john@tema.local', team: { team_id: 'uuid', team_name: 'Full Stack' } },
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
    if (o.v?.body) {
      op.requestBody = { required: true, content: { 'application/json': { schema: toSchema(o.v.body) } } };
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
                : { schema: { type: 'object' }, ...(o.example ? { example: EXAMPLES[o.example] } : {}) },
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
        '**Roles:** EMPLOYEE, TEAM_LEAD, DEPARTMENT_HEAD, MANAGEMENT, ADMIN, SUPER_ADMIN. GET /me/modules lists the modules for the signed-in role. Data is scoped per role; records you cannot see return 404.',
        '',
        '**Pagination:** list endpoints accept `page` & `pageSize` (≤100) and return `{ data, meta: { page, pageSize, total, totalPages } }`.',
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
                  examples: ['VALIDATION_ERROR', 'UNAUTHORIZED', 'TOKEN_EXPIRED', 'FORBIDDEN', 'NOT_FOUND', 'DUPLICATE_SUSPECTED', 'TASK_HAS_OPEN_ITEMS', 'RATE_LIMITED'],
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
