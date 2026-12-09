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

const V = {
  auth: require('../modules/auth/auth.validation'),
  users: require('../modules/users/users.validation'),
  org: require('../modules/org/org.validation'),
  clients: require('../modules/clients/clients.validation'),
  projects: require('../modules/projects/projects.validation'),
  tasks: require('../modules/tasks/tasks.validation'),
  deps: require('../modules/dependencies/dependencies.validation'),
  blockers: require('../modules/blockers/blockers.validation'),
  subs: require('../modules/submissions/submissions.validation'),
  meetings: require('../modules/meetings/meetings.validation'),
  notifications: require('../modules/notifications/notifications.validation'),
  attachments: require('../modules/attachments/attachments.validation'),
  reports: require('../modules/reports/reports.validation'),
  intake: require('../modules/intake/intake.validation'),
};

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
  ['post', '/auth/login', 'Auth', 'Sign in with email & password', { v: V.auth.login, auth: false, ok: 200, example: 'login', desc: 'Rate limited (AUTH_RATE_LIMIT_MAX per window). Returns access + refresh tokens and the effective permission list for UI gating.' }],
  ['post', '/auth/refresh', 'Auth', 'Rotate refresh token', { v: V.auth.refresh, auth: false, desc: 'Each refresh token is single-use. Re-using a rotated token revokes all sessions of that user (TOKEN_REUSED).' }],
  ['post', '/auth/logout', 'Auth', 'Revoke a refresh token (or all sessions when omitted)', { v: V.auth.logout, ok: 204 }],
  ['get', '/auth/me', 'Auth', 'Current user profile, team, and permissions', {}],
  ['post', '/auth/change-password', 'Auth', 'Change own password (invalidates existing tokens)', { v: V.auth.changePassword, ok: 204 }],

  // Directory
  ['get', '/users', 'Directory', 'Search employee directory', { v: V.users.list, perm: 'user:read (all roles). Inactive users visible to Admin only.' }],
  ['post', '/users', 'Directory', 'Create user', { v: V.users.create, perm: 'user:create (Admin/PMO)', ok: 201 }],
  ['get', '/users/{id}', 'Directory', 'Get user', { v: V.users.byId }],
  ['patch', '/users/{id}', 'Directory', 'Update user', { v: V.users.update, perm: 'Admin: any field. Others: own name/phone only. Role changes: Admin only (audited).' }],
  ['post', '/users/{id}/deactivate', 'Directory', 'Deactivate user (revokes sessions)', { v: V.users.byId, perm: 'user:deactivate (Admin)' }],
  ['post', '/users/{id}/activate', 'Directory', 'Re-activate user', { v: V.users.byId, perm: 'user:deactivate (Admin)' }],
  ['post', '/users/{id}/reset-password', 'Directory', 'Admin password reset', { v: V.users.resetPassword, perm: 'user:update (Admin)', ok: 204 }],
  ['get', '/teams', 'Directory', 'List teams', {}],
  ['post', '/teams', 'Directory', 'Create team', { v: V.org.createTeam, perm: 'org:manage (Admin)', ok: 201 }],
  ['get', '/teams/{id}', 'Directory', 'Team with lead and members', { v: V.org.byId }],
  ['patch', '/teams/{id}', 'Directory', 'Update team / set Team Lead', { v: V.org.updateTeam, perm: 'org:manage (Admin)' }],
  ['post', '/teams/{id}/members', 'Directory', 'Move users into team', { v: V.org.members, perm: 'org:manage (Admin)' }],
  ['get', '/departments', 'Directory', 'List departments', {}],
  ['post', '/departments', 'Directory', 'Create department', { v: V.org.createDepartment, perm: 'org:manage (Admin)', ok: 201 }],
  ['patch', '/departments/{id}', 'Directory', 'Update department / set head', { v: V.org.updateDepartment, perm: 'org:manage (Admin)' }],

  // Clients & projects
  ['get', '/clients', 'Clients', 'List clients', { v: V.clients.list, perm: 'client:read. Contact fields hidden unless client:read_contact (Team Lead+).' }],
  ['post', '/clients', 'Clients', 'Create client', { v: V.clients.create, perm: 'client:write (Department Head+)', ok: 201 }],
  ['get', '/clients/{id}', 'Clients', 'Get client with projects', { v: V.clients.byId }],
  ['patch', '/clients/{id}', 'Clients', 'Update client', { v: V.clients.update, perm: 'client:write (Department Head+)' }],
  ['get', '/projects', 'Projects', 'List projects', { v: V.projects.list }],
  ['post', '/projects', 'Projects', 'Create project', { v: V.projects.create, perm: 'project:write (Department Head+)', ok: 201 }],
  ['get', '/projects/{id}', 'Projects', 'Get project with task summary', { v: V.projects.byId }],
  ['patch', '/projects/{id}', 'Projects', 'Update project', { v: V.projects.update, perm: 'project:write or project owner (owner cannot change ownership)' }],

  // Tasks
  ['get', '/tasks', 'Tasks', 'List / filter tasks (row-level scoped)', { v: V.tasks.list, desc: 'status and priority accept comma-separated values. view=assigned|created|team|dependencies. Employees see tasks they are involved in and their team’s tasks; Team Leads/Dept Heads also see managed teams and tasks depending on them; Management/Admin see all.' }],
  ['post', '/tasks', 'Tasks', 'Create main task (duplicate-protected)', { v: V.tasks.create, ok: 201, example: 'task', desc: 'If similar open tasks exist the API returns 409 DUPLICATE_SUSPECTED with candidates. Resubmit with confirmDuplicate=true to create anyway (recorded in history).' }],
  ['post', '/tasks/check-duplicates', 'Tasks', 'Preview duplicate candidates without creating', { v: V.tasks.checkDuplicates }],
  ['get', '/tasks/{id}', 'Tasks', 'Task detail (assignments, dependencies, blockers, attachments, recent updates, permissions)', { v: V.tasks.byId }],
  ['patch', '/tasks/{id}', 'Tasks', 'Edit task fields (tracked in activity history)', { v: V.tasks.update, perm: 'Creator, assignee, Team Lead/Dept Head of task team, Management, Admin' }],
  ['delete', '/tasks/{id}', 'Tasks', 'Soft-delete task', { v: V.tasks.byId, perm: 'task:delete (Department Head+)', ok: 204 }],
  ['post', '/tasks/{id}/status', 'Tasks', 'Change status / close / reopen', { v: V.tasks.changeStatus, desc: 'COMPLETED (closure) only by the original task owner (creator) or Admin, and only when no dependencies/blockers are open (409 TASK_HAS_OPEN_ITEMS). Assignees use PENDING_VERIFICATION to hand back for verification.' }],
  ['get', '/tasks/{id}/history', 'Tasks', 'Full timeline: system activity + updates', { v: V.tasks.byId }],
  ['get', '/tasks/{id}/updates', 'Task updates', 'List updates on a task', { v: V.tasks.listUpdates }],
  ['post', '/tasks/{id}/updates', 'Task updates', 'Add comment / progress / note', { v: V.tasks.addUpdate, ok: 201 }],
  ['get', '/tasks/{id}/assignments', 'Assignments', 'Assignment history', { v: V.tasks.byId }],
  ['post', '/tasks/{id}/assign', 'Assignments', 'Assign / reassign (OWNER replaces current owner)', { v: V.tasks.assign, ok: 201, perm: 'Task creator, Team Lead/Dept Head of task team, Management, Admin' }],
  ['delete', '/tasks/{id}/assignments/{assignmentId}', 'Assignments', 'End an assignment', { v: V.tasks.endAssignment, ok: 204 }],
  ['get', '/tasks/{id}/dependencies', 'Dependencies', 'Dependencies of a task', { v: V.tasks.byId }],
  ['post', '/tasks/{id}/dependencies', 'Dependencies', 'Allocate a cross-team dependency', { v: V.deps.create, ok: 201, example: 'dependency', desc: 'Notifies the assignee and the assignee team’s Team Lead automatically. Team defaults to the assignee’s team.' }],
  ['get', '/tasks/{id}/blockers', 'Blockers', 'Blockers on a task', { v: V.tasks.byId }],
  ['post', '/tasks/{id}/blockers', 'Blockers', 'Raise a blocker (task → BLOCKED)', { v: V.blockers.create, ok: 201 }],

  // Dependencies
  ['get', '/dependencies', 'Dependencies', 'Dependency lists', { v: V.deps.list, desc: 'scope=assigned (my dependency list), team (Team Lead dashboard – managed teams), requested (ones I raised), all (everything visible).' }],
  ['get', '/dependencies/{id}', 'Dependencies', 'Get dependency', { v: V.deps.byId }],
  ['patch', '/dependencies/{id}', 'Dependencies', 'Edit / reassign dependency', { v: V.deps.update, perm: 'Requester/task owner, or Team Lead of the dependency team (same-team reassignment)' }],
  ['post', '/dependencies/{id}/status', 'Dependencies', 'Move dependency through its workflow', { v: V.deps.changeStatus, desc: 'ASSIGNED → ACKNOWLEDGED → IN_PROGRESS ⇄ BLOCKED → COMPLETED; CANCELLED by requester. BLOCKED requires a note and raises a linked blocker on the main task. COMPLETED never closes the main task – the owner is asked to verify.' }],
  ['post', '/dependencies/{id}/accept', 'Dependencies', 'Team Lead acceptance (only when configured)', { v: V.deps.byId, desc: 'Required only when setting dependency.requireLeadAcceptance is true or lists the team.' }],

  // Blockers
  ['get', '/blockers', 'Blockers', 'Issues & blockers across visible tasks', { v: V.blockers.list }],
  ['post', '/blockers/{id}/resolve', 'Blockers', 'Resolve blocker', { v: V.blockers.resolve }],

  // Submissions
  ['get', '/submissions', 'Daily submissions', 'List submissions (own; Team Leads: their teams)', { v: V.subs.list }],
  ['post', '/submissions', 'Daily submissions', 'Create or replace submission for a work date', { v: V.subs.upsert, ok: 201, desc: 'Items linked to tasks are mirrored as task updates (and progress).' }],
  ['get', '/submissions/missing', 'Daily submissions', 'Team members without a submission for a date', { v: V.subs.missing, perm: 'submission:review (Team Lead+)' }],
  ['get', '/submissions/{id}', 'Daily submissions', 'Get submission', { v: V.subs.byId }],
  ['post', '/submissions/{id}/review', 'Daily submissions', 'Review / return a submission', { v: V.subs.review, perm: 'submission:review for the member’s team' }],

  // Meetings
  ['get', '/meetings', 'Meetings', 'List calls & meetings', { v: V.meetings.list }],
  ['post', '/meetings', 'Meetings', 'Schedule a call / meeting (with optional action items)', { v: V.meetings.create, ok: 201 }],
  ['get', '/meetings/{id}', 'Meetings', 'Meeting detail', { v: V.meetings.byId }],
  ['patch', '/meetings/{id}', 'Meetings', 'Update meeting / minutes / participants', { v: V.meetings.update, perm: 'Organizer, Management, Admin' }],
  ['post', '/meetings/{id}/attendance', 'Meetings', 'Record attendance', { v: V.meetings.attendance }],
  ['post', '/meetings/{id}/action-items', 'Action items', 'Add action item', { v: V.meetings.addActionItem, ok: 201 }],
  ['get', '/action-items/mine', 'Action items', 'My open action items', { v: V.meetings.myActionItems }],
  ['patch', '/action-items/{id}', 'Action items', 'Update action item (owners: status only)', { v: V.meetings.updateActionItem }],
  ['post', '/action-items/{id}/convert-to-task', 'Action items', 'Convert action item to a main task', { v: V.meetings.convert, ok: 201 }],

  // Notifications
  ['get', '/notifications', 'Notifications', 'My notifications (meta.unread included)', { v: V.notifications.list }],
  ['get', '/notifications/unread-count', 'Notifications', 'Unread badge count', {}],
  ['post', '/notifications/read', 'Notifications', 'Mark selected as read', { v: V.notifications.markRead }],
  ['post', '/notifications/read-all', 'Notifications', 'Mark all as read', {}],

  // Attachments
  ['post', '/attachments/{entityType}/{entityId}', 'Attachments', 'Upload files (multipart field "files", max 5)', { v: V.attachments.target, ok: 201, multipart: true, desc: 'entityType: TASK, DEPENDENCY, BLOCKER, TASK_UPDATE, MEETING, CLIENT, PROJECT. Access is checked before any bytes are accepted. MIME allow-list + magic-byte verification; random storage names; SHA-256 recorded.' }],
  ['get', '/attachments/{entityType}/{entityId}', 'Attachments', 'List attachments (TASK includes everything rolled up to the task)', { v: V.attachments.target }],
  ['get', '/attachments/{id}/download', 'Attachments', 'Download (always Content-Disposition: attachment; audited)', { v: V.attachments.byId, produces: 'application/octet-stream' }],
  ['delete', '/attachments/{id}', 'Attachments', 'Soft-delete attachment', { v: V.attachments.byId, ok: 204, perm: 'Uploader, task editors, Management, Admin' }],

  // Dashboards & reports
  ['get', '/dashboards/me', 'Dashboards', 'Personal dashboard', {}],
  ['get', '/dashboards/team', 'Dashboards', 'Team Lead / Department Head dashboard', { v: V.reports.team, perm: 'report:team for managed teams, or report:org' }],
  ['get', '/dashboards/management', 'Dashboards', 'Organisation-wide consolidated view', { perm: 'report:org (Management, Admin)' }],
  ['get', '/reports/tasks', 'Reports', 'Task throughput report (json|csv)', { v: V.reports.taskReport, produces: 'text/csv' }],
  ['get', '/reports/dependencies', 'Reports', 'Dependency SLA by providing team (json|csv)', { v: V.reports.dependencyReport, produces: 'text/csv' }],
  ['get', '/reports/submissions', 'Reports', 'Daily submission hours (json|csv)', { v: V.reports.submissionReport, produces: 'text/csv' }],

  // Audit & settings
  ['get', '/audit-logs', 'Audit', 'Query append-only audit log', { v: { query: z.object({ page: z.number().optional(), pageSize: z.number().optional(), actorId: z.string().optional(), entityType: z.string().optional(), entityId: z.string().optional(), action: z.string().optional(), from: z.string().optional(), to: z.string().optional() }) }, perm: 'audit:read (Management, Admin)' }],
  ['get', '/settings', 'Settings', 'Runtime settings', { perm: 'settings:manage (Admin)' }],
  ['put', '/settings/{key}', 'Settings', 'Update a runtime setting', { v: { body: z.object({ value: z.any() }) }, perm: 'settings:manage (Admin)', desc: 'Keys: dependency.requireLeadAcceptance (bool | {teamIds}), intake.reviewerRoles (Role[]), intake.taskScoreThreshold (0..1).' }],

  // Intake review
  ['get', '/intake/messages', 'Intake', 'Inbound WhatsApp/email messages', { v: V.intake.listMessages, perm: 'Intake reviewers (setting intake.reviewerRoles; default Team Lead+)' }],
  ['post', '/intake/messages', 'Intake', 'Manually enter a message (e.g. forwarded chat)', { v: V.intake.manualMessage, ok: 201 }],
  ['get', '/intake/messages/{id}', 'Intake', 'Get message with drafts', { v: V.intake.byId }],
  ['post', '/intake/messages/{id}/draft', 'Intake', 'Create a draft from a message that was not auto-detected', { v: V.intake.byId, ok: 201 }],
  ['post', '/intake/messages/{id}/ignore', 'Intake', 'Mark message as not a task', { v: V.intake.ignore, ok: 204 }],
  ['get', '/intake/drafts', 'Intake', 'Task drafts awaiting review', { v: V.intake.listDrafts }],
  ['get', '/intake/drafts/{id}', 'Intake', 'Draft with original message and duplicate candidates', { v: V.intake.byId }],
  ['patch', '/intake/drafts/{id}', 'Intake', 'Correct extracted fields', { v: V.intake.updateDraft }],
  ['post', '/intake/drafts/{id}/confirm', 'Intake', 'Confirm & assign → creates the main task', { v: V.intake.confirm, ok: 201 }],
  ['post', '/intake/drafts/{id}/merge', 'Intake', 'Merge into an existing task as an update', { v: V.intake.merge }],
  ['post', '/intake/drafts/{id}/reject', 'Intake', 'Reject draft', { v: V.intake.reject, ok: 204 }],

  // Webhooks
  ['get', '/integrations/whatsapp/webhook', 'Webhooks', 'WhatsApp verification handshake', { auth: false, v: { query: z.object({ 'hub.mode': z.string(), 'hub.verify_token': z.string(), 'hub.challenge': z.string() }) }, produces: 'text/plain' }],
  ['post', '/integrations/whatsapp/webhook', 'Webhooks', 'WhatsApp Business Cloud API messages', { auth: false, desc: 'Authenticated by X-Hub-Signature-256 (HMAC-SHA256 of raw body with WHATSAPP_APP_SECRET). Idempotent per message id.', v: { body: z.object({ object: z.string(), entry: z.array(z.any()) }) } }],
  ['post', '/integrations/email/inbound', 'Webhooks', 'Business email inbound event', { auth: false, ok: 202, desc: 'Headers: X-Timestamp (unix seconds, ±5 min) and X-Signature = hex HMAC-SHA256 of "<timestamp>.<raw body>" with INBOUND_EMAIL_SECRET.', v: { body: z.object({ messageId: z.string(), from: z.email(), fromName: z.string().optional(), subject: z.string().optional(), text: z.string(), receivedAt: z.string().optional() }) } }],
];

const EXAMPLES = {
  login: {
    accessToken: 'eyJhbGciOiJIUzI1NiIs…',
    refreshToken: 'q3Jr…',
    tokenType: 'Bearer',
    expiresIn: '15m',
    refreshTokenExpiresAt: '2026-12-16T09:00:00.000Z',
    user: { id: 'uuid', name: 'John Doe', email: 'john@tema.local', role: 'EMPLOYEE', teamId: 'uuid' },
    permissions: ['task:read', 'task:create', '…'],
  },
  task: {
    data: {
      id: '9b1d…',
      taskCode: 'TN-2026-000042',
      title: 'Coke invoice sync failing',
      description: 'Invoices from X3 are not syncing to the portal',
      client: { id: 'uuid', code: 'COKE', name: 'Coke' },
      project: { id: 'uuid', code: 'COKE-ERP', name: 'Coke ERP Rollout' },
      createdBy: { id: 'uuid', name: 'John Doe' },
      assignedTo: { id: 'uuid', name: 'John Doe' },
      team: { id: 'uuid', code: 'FS', name: 'Full Stack Team' },
      priority: 'HIGH',
      status: 'OPEN',
      createdAt: '2026-12-09T09:30:00.000Z',
      dueDate: '2026-12-12T17:30:00.000Z',
      completedAt: null,
      percentComplete: 0,
      notes: null,
      source: 'MANUAL',
      dependencies: [],
      blockers: [],
      attachments: [],
      recentUpdates: [],
      isOverdue: false,
      permissions: { canEdit: true, canAssign: true, canClose: true },
    },
  },
  dependency: {
    data: {
      id: 'uuid',
      code: 'DEP-000007',
      status: 'ASSIGNED',
      description: 'Enable new SKU range in X3 price list',
      task: { id: 'uuid', taskCode: 'TN-2026-000042', title: 'Coke pricing interface issue' },
      assignee: { id: 'uuid', name: 'Paul Smith' },
      requestedBy: { id: 'uuid', name: 'John Doe' },
      team: { id: 'uuid', code: 'X3', name: 'X3 Team' },
      requiresLeadAcceptance: false,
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
        'Enterprise work-management API (operational platform – not an HRMS).',
        '',
        '**Auth:** `Authorization: Bearer <accessToken>` from `POST /auth/login`. Access tokens are short-lived; refresh with `POST /auth/refresh` (rotating, single-use refresh tokens).',
        '',
        '**Roles:** EMPLOYEE, TEAM_LEAD, DEPARTMENT_HEAD, MANAGEMENT, ADMIN (PMO). Data is scoped per role; records you cannot see return 404.',
        '',
        '**Pagination:** list endpoints accept `page` & `pageSize` (≤100) and return `{ data, meta: { page, pageSize, total, totalPages } }`.',
        '',
        '**Errors:** every error uses the `Error` schema: `{ error: { code, message, details?, requestId } }`.',
      ].join('\n'),
    },
    servers: [{ url: '/api/v1' }],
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
