# TEMA NEXUS – Backend API

Enterprise work-management backend (an operational work platform, not an HRMS).

**Stack:** Node.js 20+ · Express 5 · PostgreSQL 14+ · Prisma ORM 6 · JWT (access + rotating refresh tokens) · zod validation · Helmet · express-rate-limit · Multer · Swagger/OpenAPI 3.1 · Jest + Supertest

---

## Contents

1. [Quick start](#1-quick-start)
2. [Project structure](#2-project-structure)
3. [Roles and access control](#3-roles-and-access-control)
4. [Core workflows](#4-core-workflows)
5. [API conventions](#5-api-conventions)
6. [Request and response examples](#6-request-and-response-examples)
7. [WhatsApp and email integration](#7-whatsapp-and-email-integration)
8. [Security controls](#8-security-controls)
9. [Testing](#9-testing)
10. [Deployment](#10-deployment)
11. [Connecting the React frontend](#11-connecting-the-react-frontend)

Full endpoint list: [`docs/API-ENDPOINTS.md`](docs/API-ENDPOINTS.md). Interactive docs: `GET /api/docs` (Swagger UI). Raw spec: `GET /api/docs/openapi.json` or [`docs/openapi.json`](docs/openapi.json).

---

## 1. Quick start

```bash
# 1. Install
npm install

# 2. Configure
cp .env.example .env
#    set DATABASE_URL, and generate the two JWT secrets:
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"

# 3. Create the schema and demo data
npx prisma migrate deploy      # or: npm run db:migrate (development, creates new migrations)
npm run db:seed                # demo org: admin, management, dept head, 2 team leads, John, Paul, client "Coke"

# 4. Run
npm run dev                    # http://localhost:4000  ·  docs at http://localhost:4000/api/docs
```

Demo accounts (password `ChangeMe@12345`, or `SEED_PASSWORD`):

| Email | Role | Team |
|---|---|---|
| admin@tema.local | ADMIN (PMO) | – |
| management@tema.local | MANAGEMENT | – |
| head.eng@tema.local | DEPARTMENT_HEAD | Engineering dept |
| lead.fs@tema.local | TEAM_LEAD | Full Stack Team |
| lead.x3@tema.local | TEAM_LEAD | X3 Team |
| john@tema.local | EMPLOYEE | Full Stack Team |
| paul@tema.local | EMPLOYEE | X3 Team |

Docker alternative: `cp .env.example .env && docker compose up --build`. This starts PostgreSQL and the API, and applies migrations on boot. Then run `docker compose exec api node prisma/seed.js` once.

---

## 2. Project structure

```
prisma/
  schema.prisma            # all models, relations, enums, indexes
  migrations/              # SQL migrations (prisma migrate)
  seed.js                  # demo organisation
src/
  server.js                # HTTP server + graceful shutdown + background jobs
  app.js                   # Express app: security middleware, docs, routes, error handling
  routes.js                # mounts module routers (public → webhooks → authenticated)
  config/
    index.js               # env loading + validation (fails fast on bad config)
    permissions.js         # RBAC: roles → permissions
    prisma.js, logger.js
  middleware/
    auth.js                # JWT validation, loads user + managed teams
    rbac.js                # requirePermission / requireRole / requireMinRole
    validate.js            # zod request validation → req.valid
    errorHandler.js        # central error → JSON envelope (Prisma/Multer/JSON errors mapped)
    rateLimit.js, requestContext.js, upload.js
  utils/
    scope.js               # row-level visibility rules (who can see/edit which task)
    ApiError.js, pagination.js, sequence.js (TN-/DEP- ids), text.js (duplicate fingerprint)
  services/
    audit.service.js       # append-only audit log with secret redaction
    notifications/         # notification engine + pluggable channels (email, whatsapp)
    integrations/          # WhatsApp & email webhooks, extraction, intake pipeline
  modules/<module>/        # one folder per domain: *.routes / *.controller / *.service / *.validation
    auth, users, org (teams & departments), clients, projects, tasks, dependencies,
    blockers, submissions, meetings, notifications, attachments, reports, audit, settings, intake
  jobs/                    # overdue reminders, notification delivery (in-process or worker)
  docs/openapi.js          # OpenAPI 3.1 generated from the same zod schemas used for validation
tests/                     # Jest + Supertest integration tests against a real PostgreSQL
docs/                      # exported openapi.json + endpoint list
```

Each request goes **route → middleware (auth, RBAC, validation) → controller → service → Prisma**. Controllers are thin. Business rules live in services, and each service can be reused from other modules. For example, meeting action items and intake drafts both create tasks through `tasks.service.createTaskTx`.

---

## 3. Roles and access control

Two layers:

1. **Permissions per role** (`src/config/permissions.js`) decide whether a role may perform an action at all.
2. **Row-level scope** (`src/utils/scope.js`) decides which records it may touch. A record outside your scope returns **404**, so its existence isn't revealed.

| Capability | Employee | Team Lead | Dept Head | Management | Admin/PMO |
|---|:-:|:-:|:-:|:-:|:-:|
| Create tasks, post updates, raise dependencies and blockers, upload | ✓ | ✓ | ✓ | ✓ | ✓ |
| Task visibility | involved + own team | + managed team, + deps on team | + all teams in dept | all | all |
| Assign tasks | own tasks | + managed team | + dept teams | all | all |
| Close (verify) main task | owner only | owner only | owner only | owner only | ✓ |
| Client contact details | – | ✓ | ✓ | ✓ | ✓ |
| Create or edit clients and projects | – | project owner | ✓ | ✓ | ✓ |
| Review daily submissions, team dashboard, team reports | – | ✓ (managed) | ✓ (dept) | ✓ | ✓ |
| Management dashboard, org reports, audit logs | – | – | – | ✓ | ✓ |
| Delete tasks | – | – | ✓ | ✓ | ✓ |
| Users, teams, departments, roles, settings | – | – | – | – | ✓ |

Employee records: everyone can search the directory. Users may edit only their own name and phone. Role changes are Admin-only and audited, and nobody can change their own role.

---

## 4. Core workflows

### 4.1 One main task per work item

- Each task gets a unique, human-readable **Task ID** (`TN-2026-000042`) from an atomic PostgreSQL counter, alongside its UUID.
- Updates, assignments, dependencies, blockers, attachments and the activity history all link to that one record.
- **Duplicate guard.** Before creating a task (via the API, a meeting action item, or WhatsApp/email intake), the service compares a normalised fingerprint against open tasks from the last 180 days. The threshold is stricter within the same client or project. If it finds matches, it returns `409 DUPLICATE_SUSPECTED` with the candidates. To create the task anyway, resubmit with `confirmDuplicate: true`. That confirmation is recorded in the task history. Candidates the user isn't allowed to see are masked. `POST /tasks/check-duplicates` lets the UI warn while the user is still typing.

### 4.2 Status and closure

`OPEN → IN_PROGRESS → (ON_HOLD | BLOCKED) → PENDING_VERIFICATION → COMPLETED`, or `CANCELLED`.

- Assignees hand work back with `PENDING_VERIFICATION`, which notifies the task owner.
- Only the **original owner** (the creator), or Admin, can set `COMPLETED`, and only when no dependencies or blockers are open (`409 TASK_HAS_OPEN_ITEMS`).
- Closed tasks are read-only until the owner reopens them.

### 4.3 Cross-team dependencies (John → Paul / X3)

```
John (Full Stack) owns TN-…42  ──POST /tasks/{id}/dependencies { assigneeId: Paul }──►  DEP-000007
   ├─ notifies Paul (DEPENDENCY_ASSIGNED)
   ├─ notifies the X3 Team Lead (DEPENDENCY_ASSIGNED)
   ├─ Paul:     GET /dependencies?scope=assigned
   ├─ X3 Lead:  GET /dependencies?scope=team  and  GET /dashboards/team (incomingDependencies)
   ├─ John:     GET /dependencies?scope=requested, and the task detail shows every dependency
   └─ Management: GET /dashboards/management → crossTeamDependencies matrix (Full Stack → X3)
```

- Statuses: `ASSIGNED → ACKNOWLEDGED → IN_PROGRESS ⇄ BLOCKED → COMPLETED`, or `CANCELLED`. Invalid transitions return 409 with the allowed list.
- The assignee side (the assignee, their Team Lead, or Admin) drives progress. The requester side (the requester, task editors, or Admin) can cancel, or reopen a completed dependency.
- Moving to `BLOCKED` requires a note. It raises a linked **blocker** on the main task, which sets the task to BLOCKED and notifies stakeholders. Unblocking resolves that blocker automatically.
- **Completing a dependency never closes the main task.** It sends `TASK_VERIFICATION` to the owner, who verifies the work and closes the task themselves.
- Any number of dependencies across any number of teams can hang off one task.
- **Team Lead acceptance is off by default.** Turn it on with `PUT /settings/dependency.requireLeadAcceptance`, either for everyone (`{ "value": true }`) or per team (`{ "value": { "teamIds": [...] } }`). While it's on, work can't start until the lead calls `POST /dependencies/{id}/accept`.

### 4.4 Notifications

- Every event creates **in-app notifications** for each recipient. The actor is never notified about their own action.
- `GET /notifications/unread-count` returns the badge count.
- Covered events: assignment, dependency, blocker, overdue, task status, verification requests, Team Lead notices, meeting invites, action items, submission reviews, and intake drafts.
- **External channels** live in `src/services/notifications/channels/`. Email and WhatsApp are disabled by default. When a channel is enabled, deliveries are queued in `NotificationDelivery` and sent by a background job with retries. Add a channel by registering a module in `channels/index.js`.
- **Overdue reminders** (`src/jobs/overdue.job.js`) notify the assignee, creator and Team Lead for overdue tasks and dependencies, at most once per `OVERDUE_RENOTIFY_HOURS`.

### 4.5 Daily work submissions, meetings and action items

- A **daily submission** is one per person per date. Items can link to tasks, and those items are mirrored onto the task as updates and progress. Team Leads can review or return a submission, and `GET /submissions/missing` lists members who haven't submitted.
- **Calls and meetings** have participants, minutes, attendance, and action items. An action item can be turned into a main task with `POST /action-items/{id}/convert-to-task`. The duplicate guard applies, and the source is recorded as `MEETING`.

---

## 5. API conventions

| Topic | Convention |
|---|---|
| Base path | `/api/v1` |
| Auth header | `Authorization: Bearer <accessToken>` (HS256, issuer and audience checked, 15 min by default) |
| Token refresh | `POST /auth/refresh { refreshToken }`. Rotating and single-use. Reusing an old token revokes every session for that user. |
| Lists | `?page=1&pageSize=20` (max 100) → `{ "data": [...], "meta": { "page", "pageSize", "total", "totalPages" } }` |
| Single resources | `{ "data": { ... } }` |
| Dates | ISO-8601 UTC. `workDate` and report dates use `YYYY-MM-DD`. |
| Request tracing | Every response has an `X-Request-Id` header, and errors repeat it in `requestId`. |

### Error format (all errors)

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Validation failed",
    "details": [{ "location": "body", "path": "title", "message": "Too small: expected string to have >=3 characters", "code": "too_small" }],
    "requestId": "2f0c1c9e-6a7d-4a2e-9a77-0b9f0b1d5d10"
  }
}
```

| HTTP | code(s) | When |
|---|---|---|
| 400 | `BAD_REQUEST` | Semantically invalid input (for example, the project doesn't belong to the client) |
| 401 | `UNAUTHORIZED`, `INVALID_TOKEN`, `TOKEN_EXPIRED`, `TOKEN_REUSED`, `INVALID_CREDENTIALS`, `INVALID_SIGNATURE` | Authentication |
| 403 | `FORBIDDEN` | Role or permission doesn't allow the action |
| 404 | `NOT_FOUND`, `ROUTE_NOT_FOUND` | Missing, or not visible to you |
| 409 | `CONFLICT`, `UNIQUE_CONSTRAINT`, `DUPLICATE_SUSPECTED`, `TASK_HAS_OPEN_ITEMS`, `LEAD_ACCEPTANCE_REQUIRED` | State or duplicate conflicts |
| 413 / 415 | `UPLOAD_ERROR`, `PAYLOAD_TOO_LARGE`, `UNSUPPORTED_FILE_TYPE` | Uploads |
| 422 | `VALIDATION_ERROR` | Schema validation (`details[]` lists every issue) |
| 429 | `RATE_LIMITED` | Rate limit hit |
| 500 | `INTERNAL_ERROR`, `DATABASE_ERROR` | Unexpected. Details are logged server-side and never leaked in production. |

---

## 6. Request and response examples

**Login**

```http
POST /api/v1/auth/login
Content-Type: application/json

{ "email": "john@tema.local", "password": "ChangeMe@12345" }
```

```json
{
  "accessToken": "eyJhbGciOiJIUzI1NiIs...",
  "refreshToken": "q3Jr...",
  "tokenType": "Bearer",
  "expiresIn": "15m",
  "refreshTokenExpiresAt": "2026-12-16T09:00:00.000Z",
  "user": { "id": "…", "name": "John Doe", "role": "EMPLOYEE", "teamId": "…" },
  "permissions": ["user:read", "task:read", "task:create", "…"]
}
```

**Create a task**

```http
POST /api/v1/tasks
Authorization: Bearer <token>

{
  "title": "Coke invoice sync failing",
  "description": "Invoices from X3 are not syncing to the portal since Monday",
  "clientId": "<coke-id>",
  "projectId": "<coke-erp-id>",
  "assignedToId": "<john-id>",
  "priority": "HIGH",
  "dueDate": "2026-12-12T17:30:00Z"
}
```

`201` returns `{ "data": { "id", "taskCode": "TN-2026-000042", "client", "project", "createdBy", "assignedTo", "team", "priority", "status": "OPEN", "createdAt", "dueDate", "completedAt": null, "percentComplete": 0, "notes", "dependencies": [], "blockers": [], "attachments": [], "recentUpdates": [], "isOverdue": false, "permissions": { "canEdit": true, "canAssign": true, "canClose": true } } }`

If a similar open task exists, it returns `409` instead:

```json
{ "error": { "code": "DUPLICATE_SUSPECTED", "message": "Possible duplicate task found. …",
  "details": { "candidates": [{ "taskId": "…", "taskCode": "TN-2026-000041", "title": "Invoice sync failing for Coke", "status": "IN_PROGRESS", "team": "Full Stack Team", "score": 0.83, "visible": true }] },
  "requestId": "…" } }
```

**Allocate a dependency and progress it**

```http
POST /api/v1/tasks/{taskId}/dependencies
{ "assigneeId": "<paul-id>", "description": "Enable new SKU range in X3 price list", "dueDate": "2026-12-11" }

POST /api/v1/dependencies/{depId}/status      (as Paul)
{ "status": "BLOCKED", "note": "Waiting for SKU master from client" }

POST /api/v1/dependencies/{depId}/status      (as Paul)
{ "status": "COMPLETED", "note": "SKU range enabled" }

POST /api/v1/tasks/{taskId}/status            (as John, the owner, after verifying)
{ "status": "COMPLETED", "note": "Verified prices in production" }
```

**Progress update**

```http
POST /api/v1/tasks/{id}/updates
{ "type": "PROGRESS", "message": "Mapping fixed, testing", "percentComplete": 60, "hoursSpent": 2.5 }
```

**Daily submission**

```http
POST /api/v1/submissions
{ "workDate": "2026-12-09", "summary": "Coke integration",
  "items": [ { "taskId": "<id>", "description": "Fixed mapping", "hours": 5, "percentComplete": 60 },
             { "description": "Stand-up", "hours": 0.5 } ] }
```

**Upload attachments**

```bash
curl -H "Authorization: Bearer $T" -F "files=@screenshot.png" \
     http://localhost:4000/api/v1/attachments/TASK/<taskId>
```

**Report as CSV**

```
GET /api/v1/reports/tasks?groupBy=client&from=2026-11-01&to=2026-11-30&format=csv
```

See Swagger UI for the schema of every endpoint.

---

## 7. WhatsApp and email integration

Pipeline (`src/services/integrations/`):

1. **Receive.** `POST /api/v1/integrations/whatsapp/webhook` handles WhatsApp Business Cloud API messages, verified with the `X-Hub-Signature-256` HMAC. `POST /api/v1/integrations/email/inbound` handles business email events, verified with a timestamped HMAC.
2. **Store.** Each message is saved as an `InboundMessage` with its source, sender, sender name, timestamp, external message reference and raw metadata. Storage is idempotent on `(source, externalId)`, so webhook retries never create duplicates.
3. **Classify.** `extraction.service.analyse()` scores how likely the message is a task. Greetings and acknowledgements score 0. Messages below `intake.taskScoreThreshold` (default 0.35) are stored but not drafted. **Not every message is a task.**
4. **Extract.** It pulls out the client (sender email domain or phone first, then a name or code mention), priority, deadline (tomorrow, by Friday, dd/mm/yyyy, ISO dates, EOD, within N days), team, and title. Each field gets a confidence score.
5. **Duplicate check.** Open tasks are compared, and the same sender repeating the same text within 24 hours isn't drafted again.
6. **Draft.** A `TaskDraft` is created with status `PENDING_REVIEW`. The matched team's lead is notified, or the PMO admins if no team matched.
7. **Review.** An authorised reviewer can correct fields (`PATCH /intake/drafts/{id}`), then confirm and assign (`POST …/confirm`, which creates the main task with source `WHATSAPP` or `EMAIL`), merge into an existing task as an update (`POST …/merge`), or reject it. Messages that weren't auto-detected can still be drafted manually (`POST /intake/messages/{id}/draft`) or ignored. Reviewer roles are set in `intake.reviewerRoles`, and Team Leads only see drafts routed to their teams.
8. **Traceability.** The task keeps `sourceReference = inbound:<messageId>`, and a `CREATED_FROM_INTAKE` activity records the external id, sender and timestamp. Every step is in the audit log.

**WhatsApp setup.** In the Meta app, set the webhook URL to `https://<host>/api/v1/integrations/whatsapp/webhook`, set the verify token to `WHATSAPP_VERIFY_TOKEN`, and put the app secret in `WHATSAPP_APP_SECRET`. To send outbound notifications, set `WHATSAPP_ENABLED=true`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_ACCESS_TOKEN`, and, for business-initiated messages, an approved `WHATSAPP_TEMPLATE_NAME`.

**Email setup.** Point your provider's inbound parse webhook, or a small relay for Microsoft Graph or Gmail push, at `/api/v1/integrations/email/inbound`. Send the normalised JSON (`messageId, from, fromName, subject, text, receivedAt`) with the headers `X-Timestamp: <unix seconds>` and `X-Signature: hex(HMAC_SHA256(INBOUND_EMAIL_SECRET, "<timestamp>.<raw body>"))`. Quoted replies and signatures are stripped before analysis. For outbound email, set `EMAIL_ENABLED=true` with SMTP settings and run `npm i nodemailer`.

The extractor is rule-based and behind a single `analyse()` interface, so it can be replaced with an NLP or LLM service later without changing the review workflow.

---

## 8. Security controls

| Requirement | Implementation |
|---|---|
| Password hashing | bcrypt (`BCRYPT_ROUNDS`, default 12). Password policy: at least 10 characters with lower case, upper case and a digit. Unknown emails still run a bcrypt compare, so response timing doesn't reveal which accounts exist. |
| JWT validation | HS256 only, with issuer and audience checks. The user is reloaded on every request, so deactivation takes effect immediately. A password change invalidates older tokens. |
| Sessions | Refresh tokens are stored as SHA-256 hashes, rotated on every use, and reuse is detected. Logout revokes them. |
| Role-based data access | `permissions.js` plus row-level `scope.js`, applied to tasks, dependencies, blockers, attachments, meetings, submissions, reports and drafts. |
| Client and employee records | Contact fields are hidden from Employees. Directory edits are limited to self (name and phone). Role and status changes are Admin-only and audited. |
| Input validation | zod schemas on every body, query and path parameter. Unknown fields are stripped, and lengths, enums and UUIDs are enforced. |
| SQL injection | Prisma's parameterised queries. Raw report SQL uses `Prisma.sql` tagged templates only, with no string concatenation of input. Covered by a test. |
| Audit logging | Append-only `AuditLog` covering logins and failed logins, every create, update or delete, role changes, downloads, intake decisions and settings. Records actor, IP, user agent and request id. Secrets are redacted. |
| Secure file handling | Access is checked before upload. MIME allow-list plus magic-byte verification. Random storage names outside the web root, size and count limits, SHA-256 recorded. Downloads are always served as attachments with `nosniff` and a sandbox CSP. Soft delete. |
| Rate limiting | Global API limit plus a stricter limit on login, refresh and password change. Separate limits on webhooks. |
| Transport and headers | Helmet (HSTS, nosniff, clickjacking protection, CSP), CORS allow-list, 1 MB JSON limit, `x-powered-by` disabled. |
| Secrets | Environment only. The app validates config at startup and refuses to run with weak or missing JWT secrets. `.env` is git-ignored. |
| CSV export | Formula-injection guard (`=`, `+`, `-`, `@` are prefixed). |

---

## 9. Testing

```bash
# needs a PostgreSQL test database (default: postgresql://postgres:postgres@localhost:5432/tema_nexus_test)
export TEST_DATABASE_URL=postgresql://user:pass@localhost:5432/tema_nexus_test
npm test                 # runs migrations on the test DB, then 89 integration tests
npm run test:coverage
```

The suites cover authentication and token rotation, RBAC and row-level visibility, the directory, clients and projects, the task lifecycle and duplicate guard, the full John → Paul cross-team dependency workflow, blockers, notifications and overdue reminders, daily submissions, meetings and action items, secure uploads, dashboards and reports, WhatsApp and email webhooks with signature checks, the intake review flow, and OpenAPI validity, including a check that every documented route exists.

---

## 10. Deployment

**Docker / single host**

```bash
cp .env.example .env          # set strong secrets, CORS_ORIGINS, TRUST_PROXY=1 behind a proxy
docker compose up -d --build  # migrations are applied automatically at container start
```

**Any Node host or PaaS** (Render, Railway, Azure App Service, ECS, Kubernetes):

1. Provision PostgreSQL 14+ and set `DATABASE_URL`. Use `?sslmode=require` for managed databases.
2. `npm ci --omit=dev && npx prisma generate`
3. On each release, run `npx prisma migrate deploy`.
4. Start with `node src/server.js`. The health check is `GET /health`, which also checks the database.
5. With more than one API replica, set `JOBS_ENABLED=false` on the replicas and run a single `npm run worker`, so reminders aren't sent twice.
6. Store `uploads/` on a persistent volume, or swap `middleware/upload.js` storage for S3 or Azure Blob.
7. Put TLS termination (nginx, a load balancer, or the platform) in front, and set `TRUST_PROXY=1` so rate limiting sees real client IPs.
8. Optionally set `DOCS_ENABLED=false` in production.

Production checklist: unique 48-byte JWT secrets · `NODE_ENV=production` · CORS limited to the real frontend origin · database backups · log shipping (logs are JSON lines) · rotate the seed passwords, or don't seed production.

---

## 11. Connecting the React frontend

- Set `CORS_ORIGINS` to the frontend origin(s). For example, `http://localhost:5173` for Vite and `https://nexus.example.com` in production.
- Keep the access token in memory and the refresh token in secure storage. On a `401` with `TOKEN_EXPIRED`, call `/auth/refresh` once and retry.
- Use the `permissions` array from login or `/auth/me` to show or hide UI. The API still enforces every rule.
- Task detail returns `permissions.canEdit`, `canAssign` and `canClose` for button states.
- Poll `GET /notifications/unread-count` (for example, every 30 seconds) for the bell badge.
- Generate a typed client from `docs/openapi.json` (for example, `npx openapi-typescript docs/openapi.json -o src/api/schema.d.ts`).
- Show `error.message` to users, map `error.details[]` onto form fields for 422 responses, and include `requestId` in support reports.
