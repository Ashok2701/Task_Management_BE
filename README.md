# TEMA NEXUS – Backend API

Enterprise work-management backend (an operational work platform, not an HRMS), built on the **existing `tema_nexus` PostgreSQL schema**.

**Stack:** Node.js 20+ · Express 5 · PostgreSQL 14+ · Prisma ORM 6 (database-first, no migrations) · JWT (access + rotating refresh tokens) · zod validation · Helmet · express-rate-limit · Multer · Swagger/OpenAPI 3.1 · Jest + Supertest

---

## Contents

1. [Quick start (your existing database)](#1-quick-start-your-existing-database)
2. [How the app uses tema_nexus](#2-how-the-app-uses-tema_nexus)
3. [Project structure](#3-project-structure)
4. [Roles and access control](#4-roles-and-access-control)
5. [Core workflows](#5-core-workflows)
6. [API conventions](#6-api-conventions)
7. [Request examples](#7-request-examples)
8. [WhatsApp and email integration](#8-whatsapp-and-email-integration)
9. [Security controls](#9-security-controls)
10. [Testing and local development](#10-testing-and-local-development)
11. [Deployment](#11-deployment)
12. [Connecting the React frontend](#12-connecting-the-react-frontend)

Interactive docs: `GET /api/docs` (Swagger UI). Raw spec: `GET /api/docs/openapi.json` (`npm run docs:export` writes `docs/openapi.json` and `docs/API-ENDPOINTS.md`).

---

## 1. Quick start (your existing database)

```bash
# 1. Install (also runs `prisma generate`)
npm install

# 2. Configure – copy and fill in. DATABASE_URL must end with ?schema=tema_nexus
cp .env.example .env
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"   # run twice → JWT_ACCESS_SECRET, JWT_REFRESH_SECRET

# 3. Check the connection (read-only; changes nothing)
npm run db:check

# 4. One-time, as the schema owner: add the login tables (additive only – see §2)
psql "<your connection>" -v ON_ERROR_STOP=1 -f db/001_app_auth.sql

# 4b. Add the roles and teams
psql "<your connection>" -v ON_ERROR_STOP=1 -f db/002_roles_and_teams.sql

# 5. Create the first SuperAdmin login (prompts for the password)
npm run admin:create -- --email admin@tema-systems.com --name "Admin User"

# 6. Run
npm run dev            # http://localhost:4000  ·  docs at http://localhost:4000/api/docs
```

The admin then creates other employees and logins through `POST /api/v1/employees` (with `password` and `role_ids`) or `POST /api/v1/employees/{id}/password`.

> `.env` is git-ignored. Never commit database passwords or JWT secrets.

---

## 2. How the app uses tema_nexus

- **The database is the source of truth.** `prisma/schema.prisma` was generated from the live schema (`prisma db pull`) with readable relation names. The app **never runs migrations** against it. `db/schema/tema_nexus.sql` is a reference copy of the DDL, used only to build test and local databases.
- **One additive script is required:** `db/001_app_auth.sql`. tema_nexus has no password or session storage, so the script adds:
  - `employee_credentials` (bcrypt hash, lockout counters), one row per employee who can log in
  - `refresh_tokens` (SHA-256 hashes of rotating refresh tokens)
  - `issue_number_seq` (issues need an `ISS-000001` style number and have no generator)

  It only creates objects (`IF NOT EXISTS`). It never alters or drops existing tables.
- **Database triggers are respected:**
  - `trg_tasks_status_history` / `trg_tasks_initial_status` write `task_status_history`. Every task write runs in a transaction that sets `tema_nexus.actor_employee_id`, so `changed_by` is the real user. The API adds the user's note as `change_reason`.
  - `trg_dependency_assignment_notify` notifies the allocated employee and the dependency team lead when a dependency is created. The API deliberately does **not** send those notifications again.
  - `updated_at` triggers maintain timestamps.
- **Field names match the columns** (`task_title`, `assigned_to`, `due_date` …). **Enums** with spaces are returned as identifiers (`In_Progress`, `Ready_for_Testing`, `Bug_Fix`). Input accepts either form ("In Progress" or `In_Progress`, any case). `GET /api/v1/meta/enums` returns `{ value, label }` lists for dropdowns.
- **Numbers:** `task_number` (`TSK-0000001`) comes from the database sequence. Numeric columns (`percentage_completed`, `hours_spent`, `file_size_bytes`) are returned as JSON numbers.
- **Settings** live in `application_settings` (`GET/PUT /api/v1/settings`).
- **Reports** share filters, scope, sorting, paging, CSV export and drill-down links (`reports.filters.js`, docs/INTEGRATION.md §11). Dashboards and some reports use the existing views (`vw_management_dashboard_summary`, `vw_team_task_summary`, `vw_employee_task_summary`, `vw_client_task_summary`, `vw_project_progress`, `vw_cross_team_dependencies`, `vw_daily_work_updates`, `vw_task_creation_closure_history`).
- **Not yet used:** `excel_task_import_staging`. An Excel import endpoint can be added on top of it.

---

## 3. Project structure

```
db/
  schema/tema_nexus.sql    # reference DDL (tests / local dev only – never run on production)
  001_app_auth.sql         # additive login tables + issue sequence (run once on production)
prisma/
  schema.prisma            # generated from tema_nexus; no migrations folder by design
  seed.js                  # demo data for LOCAL databases only (refuses remote hosts)
scripts/
  db-check.js              # read-only connection + schema check
  create-admin.js          # first SuperAdmin login
src/
  server.js, app.js, routes.js
  config/                  # env validation, permissions (RBAC), roles (role_name → API role), prisma, logger
  middleware/              # auth (JWT + role resolution), rbac, validate (zod), errorHandler, upload, rate limits
  utils/                   # scope (row-level visibility), db.withActor (trigger actor), enums, pagination, text (duplicates)
  services/                # audit, settings, notifications (+ email/WhatsApp channels), integrations (webhooks, extraction, intake)
  modules/<module>/        # *.routes / *.controller / *.service / *.validation
    auth, users (employees & roles), org (teams & departments), clients, projects (+ milestones),
    tasks, dependencies, issues, submissions, meetings (+ action items), calls, notifications,
    attachments, reports, audit, settings, intake, worklogs, queues, reminders, calendar
  jobs/                    # overdue, daily-update and escalation reminders (in-process or `npm run worker`)
  docs/openapi.js          # OpenAPI 3.1 generated from the same zod schemas used for validation
tests/                     # Jest + Supertest against a real PostgreSQL built from the reference DDL
```

Each request goes **route → middleware (auth, RBAC, validation) → controller → service → Prisma**. Business rules live in services and are reused, for example meeting action items, calls and intake drafts all create tasks through `tasks.service.createTaskTx`.

---

## 4. Roles and access control

### Role mapping

`tema_nexus.roles.role_name` is free text. `src/config/roles.js` maps it onto seven API roles. An employee may hold several roles and has the rights of all of them; the highest decides `role`. One role is marked as the primary one (`primary_role_id`, a label only). `PUT /employees/{id}/roles` keeps secondary roles unless they are named in `remove_role_ids`; the last role and the last Super Admin cannot be removed, and Scrum Master teams go with the role. The `team_lead_employee_id` of a team is always at least TEAM_LEAD.

| Your role_name | API role | In short |
|---|---|---|
| SuperAdmin | SUPER_ADMIN | Everything, including all settings, the audit trail and granting Administrator |
| Administrator | ADMIN | Adds employees, teams, clients and projects; sets the weekly days off; sees and manages all work |
| Management | MANAGEMENT | Sees and manages all clients, projects, tasks and employees; org-wide reports. No teams/departments, settings, audit trail or granting Admin |
| *(Department Head, not in use)* | DEPARTMENT_HEAD | The teams of their department |
| Scrum Master | SCRUM_MASTER | View only: tasks, daily reporting, blockers and reports of the teams given to them (`PUT /employees/{id}/scrum-teams`), plus reminders |
| Team Lead (or being a team's lead) | TEAM_LEAD | Their own team's tasks, work status and daily updates |
| Employee | EMPLOYEE | Their own tasks and the work they are involved in |

`db/002_roles_and_teams.sql` adds these roles and the X3, Full Stack, Mobile, QA and Functional teams if they are missing. A database from before 23 December 2026 used "Administrator" for full access and "Admin" for the limited admin: run `db/009_roles_and_teams.sql` before starting this version. Matching ignores case, spaces and punctuation. Add aliases in `ALIASES` if you introduce new role names. `GET /api/v1/roles` shows the mapping.

### Modules per role (for the frontend)

`GET /api/v1/me/modules` (also `modules` in `GET /auth/me`) lists the screens to load for the signed-in employee, with the API path, data scope (`own`, `team`, `department`, `organisation`) and allowed actions (`create`, `update`, `assign`, ...). The catalogue lives in `src/config/modules.js`.

| Module | Employee | Team Lead | Management | Admin | Super Admin |
|---|:-:|:-:|:-:|:-:|:-:|
| Dashboard | own | team | org | org | org |
| Tasks, queues, work logs, dependencies, issues, daily updates, meetings, calls, notifications | own | team | org | org | org |
| Team work status, reports, intake | – | ✓ | ✓ | ✓ | ✓ |
| Reminders, leave & holidays | – | ✓ | ✓ | ✓ | ✓ |
| Clients, projects, employees | – | – | manage | manage | manage |
| Teams | – | – | view | manage | manage |
| Settings | – | – | – | weekly days off, and automatic reminders if named by a Super Admin | ✓ |
| Audit trail | – | – | – | – | ✓ |

A Scrum Master has the Team Lead's modules without intake and leave. A Super Admin can hide modules per role with the setting `modules.hiddenByRole`; hiding never changes what the API allows.

### Permissions and scope

1. **Permissions per role** (`src/config/permissions.js`) decide whether a role may perform an action at all.
2. **Row-level scope** (`src/utils/scope.js`) decides which records it may touch. A record outside your scope returns **404**.

| Capability | Employee | Team Lead | Dept Head | Management | Admin | Super Admin |
|---|:-:|:-:|:-:|:-:|:-:|:-:|
| Create tasks for | self, own team | + people of led teams | + people of led teams | everyone | everyone | everyone |
| Post updates, raise dependencies and issues, upload | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| Task visibility | involved + own team | + led teams, + deps on them | + all teams in dept | all | all | all |
| Edit or assign any task | own tasks | + led teams | + dept teams | all | all | all |
| Verify & close main task | creator or reviewer | creator or reviewer | creator or reviewer | ✓ | ✓ | ✓ |
| Client contact details | – | ✓ | ✓ | ✓ | ✓ | ✓ |
| Create or edit clients and projects | – | project manager | ✓ | ✓ | ✓ | ✓ |
| Missing submissions, team dashboard, team reports | – | ✓ (led) | ✓ (dept) | ✓ | ✓ | ✓ |
| Management dashboard, org reports, all intake | – | – | – | ✓ | ✓ | ✓ |
| Delete tasks | – | – | ✓ | ✓ | ✓ | ✓ |
| Send reminders, record leave and exemptions of their people | – | ✓ (led) | ✓ (dept) | ✓ | ✓ | ✓ |
| Employees, logins, roles | – | – | – | ✓ | ✓ | ✓ |
| Teams, departments | – | – | – | – | ✓ | ✓ |
| Grant SuperAdmin/Administrator, change such an account | – | – | – | – | – | ✓ |
| Weekly days off (`calendar.weeklyOffDays`) | – | – | – | – | ✓ | ✓ |
| Daily Work Reporting Required per employee | – | – | – | – | ✓ | ✓ |
| Automatic reminders (`reminders.dailyUpdate`, `.escalation`, `.overdue`) | – | – | – | – | if named in `reminders.administrators` | ✓ |
| Audit logs, all other settings | – | – | – | – | – | ✓ |

The Scrum Master column and every single permission are in **[docs/INTEGRATION.md](docs/INTEGRATION.md)** §4, and live at `GET /meta/role-permissions`.

---

## 5. Core workflows

### 5.1 One main task per work item

- Updates, assignments, dependencies, issues, attachments and history all link to one `tasks` row.
- **Duplicate guard:** before creating a task (API, action item, call or intake), open tasks from the last 180 days are compared by title/description fingerprint, more strictly within the same client or project. Matches return `409 DUPLICATE_SUSPECTED` with candidates (masked if you can't see them). Resubmit with `confirm_duplicate: true` to go ahead; this is recorded in the audit log. `POST /tasks/check-duplicates` lets the UI warn while typing.

### 5.2 Status and closure

`Draft / New → Assigned → In Progress → (On Hold | Blocked) → Ready for Testing → Testing → Completed`, or `Cancelled`; closed tasks can be `Reopened`.

- Assigning a New task moves it to Assigned. A progress update on a New/Assigned task moves it to In Progress.
- `Blocked` needs a `blocker_reason` (stored in `blocker_reason`, `is_blocked = true`).
- Assignees hand back with `Ready_for_Testing`, which notifies the creator. `Testing` records `tested_by/tested_at`.
- Allowed transitions and who may make them are defined once in `src/modules/tasks/lifecycle.js` and published at `GET /meta/task-lifecycle`; anything else returns `409 INVALID_TRANSITION`.
- Only the **creator**, the named **reviewer** (`reviewer_id`, while they are not the assignee), Management or Admin can set `Completed`, and only with no open dependencies (`409 TASK_HAS_OPEN_ITEMS`). This sets `percentage_completed = 100`, `actual_completion_date`, `closed_by`, `closed_at`.

### 5.3 Assignments

`tasks.assigned_to` is the owner; `task_assignments` keeps the history. `POST /tasks/{id}/assign { employee_id }` changes the owner and closes the previous owner's row; `{ employee_id, primary: false }` adds a contributor. `POST /tasks/{id}/transfer { team_id, reason }` hands the task to another team (`task_team_transfers`); the id, number, creator and history stay. `POST /tasks/{id}/claim` lets an employee take an unassigned task of their own team.

### 5.4 Cross-team dependencies (John → Paul / X3)

```
John (Full Stack) owns TSK-…42 ──POST /tasks/{id}/dependencies { allocated_employee_id: Paul }──► task_dependencies row
   ├─ DB trigger notifies Paul and the X3 Team Lead
   ├─ Paul:      GET /dependencies?scope=assigned
   ├─ X3 Lead:   GET /dependencies?scope=team, GET /dashboards/team
   ├─ John:      GET /dependencies?scope=requested, task detail lists every dependency
   └─ Management: GET /dashboards/management (open dependencies by team)
```

- Statuses: `Assigned → Acknowledged → In Progress ⇄ Blocked → Completed`, or `Cancelled`. Invalid transitions return 409 with the allowed list.
- The allocated employee, their Team Lead or Admin drives progress. The requester / task owner can cancel or reopen a completed dependency.
- `Blocked` requires a note and flags the main task blocked (`Dependency blocked: …`); resuming clears it.
- **Completing a dependency never closes the main task**; the owner is asked to verify.
- Each status change is also written to the main task's updates, so the history is in one place.
- **Team Lead acceptance is off by default.** Turn it on with `PUT /settings/dependency.requireLeadAcceptance` (`true`, or `{ "teamIds": [...] }`). The dependency is then created unallocated and work can't start until the lead calls `POST /dependencies/{id}/accept { allocated_employee_id }`.

### 5.5 Issues / blockers

`issues` + `issue_updates`, numbered `ISS-000001`. An issue can stand alone (client/project) or hang off a task; `block_task: true` flags the task blocked until the issue is Resolved/Closed.

### 5.6 Notifications

- In-app rows in `notifications` (Unread / Read / Archived). `GET /notifications/unread-count` for the badge.
- Per-event preferences in `notification_preferences` (`in_app_enabled`, `email_enabled`, `whatsapp_enabled`), via `/notifications/preferences`.
- Email and WhatsApp channels are disabled by default; when enabled they are sent after the transaction commits. WhatsApp needs a phone number per employee, which `employees` doesn't have yet.
- **Manual reminders:** `POST /reminders` (Scrum Master, Team Lead and above). `reminder_log` allows the same reminder once per person and day.
- **Scheduled reminders** (`src/jobs/reminder.job.js`) for missing daily updates and long overdue tasks are off until enabled in the settings `reminders.dailyUpdate` and `reminders.escalation`. People on leave or exempt, people who do not have to report daily (`daily_reporting_required`), weekly days off and holidays (`/calendar`) are skipped.
- **Overdue reminders** (`src/jobs/overdue.job.js`), off until enabled in the setting `reminders.overdue`, notify assignee, creator and team lead for overdue tasks and dependencies, at most once per `OVERDUE_RENOTIFY_HOURS`.

### 5.7 Daily submissions, meetings, calls

- **Daily submission:** one per employee per day (completed work, work in progress, new tasks, blockers, dependencies, plan for tomorrow). Re-submitting edits it. `task_updates[]` holds the day's work entries; they are saved to `task_updates`, the only place hours are stored, and sending them again updates the same entries. See INTEGRATION.md §5. `GET /submissions/missing` lists who hasn't submitted, among those who must.
- **Meetings:** participants with attendance, minutes, action items (`completed: true` sets `completed_at`). `POST /action-items/{id}/convert-to-task` creates a task (source `Meeting`).
- **Calls:** call log with direction, contact, duration and notes; `POST /calls/{id}/convert-to-task` (source `Call`).

---

## 6. API conventions

| Topic | Convention |
|---|---|
| Base path | `/api/v1` |
| Auth header | `Authorization: Bearer <accessToken>` (HS256, issuer and audience checked, 15 min default) |
| Token refresh | `POST /auth/refresh { refreshToken }` – rotating, single-use; reuse revokes all sessions |
| Lists | `?page=1&pageSize=20` (max 100) → `{ "data": [...], "meta": { "page", "pageSize", "total", "totalPages" } }` |
| Single resources | `{ "data": { ... } }` |
| Dates | ISO-8601. Date-only columns (`due_date`, `task_date`, `submission_date`) as `YYYY-MM-DD`. |
| Enums | identifiers out (`In_Progress`); identifiers or labels in |
| Request tracing | `X-Request-Id` header; errors repeat it in `requestId` |

### Errors

```json
{ "error": { "code": "VALIDATION_ERROR", "message": "Validation failed", "details": [ … ], "requestId": "…" } }
```

| HTTP | code(s) | When |
|---|---|---|
| 400 | `BAD_REQUEST`, `CHECK_CONSTRAINT` | Invalid input, or a database CHECK rule was violated |
| 401 | `UNAUTHORIZED`, `INVALID_TOKEN`, `TOKEN_EXPIRED`, `TOKEN_REUSED`, `INVALID_CREDENTIALS`, `INVALID_SIGNATURE` | Authentication |
| 403 | `FORBIDDEN`, `TEAM_OUT_OF_SCOPE`, `ASSIGNEE_OUT_OF_SCOPE` | Role or permission doesn't allow it; a new task for a team or person outside your scope; an assignment or transfer to a person without `task:assign` |
| 404 | `NOT_FOUND`, `ROUTE_NOT_FOUND` | Missing, or not visible to you |
| 409 | `CONFLICT`, `UNIQUE_CONSTRAINT`, `DUPLICATE_SUSPECTED`, `TASK_HAS_OPEN_ITEMS`, `LEAD_ACCEPTANCE_REQUIRED`, `INVALID_TRANSITION`, `ALREADY_CLAIMED`, `CONCURRENT_CHANGE`, `DAILY_HOURS_EXCEEDED`, `ENTRY_VOIDED`, `IDEMPOTENCY_KEY_REUSED`, `ALREADY_ESCALATED` | State or duplicate conflicts |
| 413 / 415 | `PAYLOAD_TOO_LARGE`, `UNSUPPORTED_FILE_TYPE` | Uploads |
| 422 | `VALIDATION_ERROR` | Schema validation |
| 423 | `ACCOUNT_LOCKED` | Too many wrong passwords (`LOGIN_MAX_FAILED`, `LOGIN_LOCK_MINUTES`) |
| 429 | `RATE_LIMITED` | Too many requests from one signed-in employee, or from one address without a sign-in. Failed sign-ins and failed session renewals are counted separately; `Retry-After` gives the seconds to wait |

---

## 7. Request examples

```http
POST /api/v1/auth/login
{ "email": "john@tema-systems.com", "password": "…" }
→ { "accessToken", "refreshToken", "employee": { "employee_id", "employee_name", "team": {…} }, "role": "EMPLOYEE", "managed_team_ids": [], "permissions": [...] }

POST /api/v1/tasks
{ "task_title": "Coke invoice sync failing", "task_description": "…", "client_id": "…", "project_id": "…",
  "task_category": "Bug Fix", "assigned_to": "<john-id>", "priority": "High", "due_date": "2026-12-12" }
→ 201 { "data": { "task_id", "task_number": "TSK-0000042", "status": "Assigned", … , "permissions": { "can_edit", "can_assign", "can_close", "can_change_status" } } }

POST /api/v1/tasks/{taskId}/dependencies
{ "allocated_employee_id": "<paul-id>", "dependency_description": "Enable new SKU range in X3", "due_date": "2026-12-11" }

POST /api/v1/dependencies/{id}/status   { "status": "Blocked", "note": "Waiting for SKU master" }   (Paul)
POST /api/v1/dependencies/{id}/status   { "status": "Completed", "note": "Done" }                  (Paul)
POST /api/v1/tasks/{taskId}/status      { "status": "Completed", "note": "Verified" }              (John)

POST /api/v1/tasks/{id}/updates   { "update_text": "Mapping fixed", "progress_percentage": 60, "hours_spent": 2.5 }

POST /api/v1/submissions
{ "completed_work": "Fixed mapping", "plan_for_tomorrow": "UAT",
  "task_updates": [ { "task_id": "<id>", "update_text": "Fixed mapping", "progress_percentage": 60, "hours_spent": 5 } ] }

curl -H "Authorization: Bearer $T" -F "files=@screenshot.png" http://localhost:4000/api/v1/attachments/task/<taskId>

GET /api/v1/reports/tasks?group_by=client&from=2026-11-01&to=2026-11-30&format=csv
```

---

## 8. WhatsApp and email integration

1. **Receive:** `POST /api/v1/integrations/whatsapp/webhook` (verified with `X-Hub-Signature-256`) and `POST /api/v1/integrations/email/inbound` (timestamped HMAC).
2. **Store:** the raw event goes to `integration_events` (idempotent on source + external id) and the message to `incoming_whatsapp_messages` / `incoming_emails` with sender, recipient, timestamp and external reference. Webhook retries never duplicate.
3. **Classify:** a task-likeness score; greetings and "ok" score 0. Below `intake.taskScoreThreshold` (default 0.35) the message is stored as `Received` but not drafted. **Not every message is a task.**
4. **Extract:** client (sender domain/phone, then name mention), team, priority, deadline, category, title, with confidence scores.
5. **Duplicate check:** open tasks are compared; the same sender repeating the same text within 24 h is marked `Duplicate`.
6. **Draft:** `draft_payload` on the message, status `Draft Created`; the matched team's lead (or the Administrators) is notified.
7. **Review (always manual):** `GET /intake/messages`, then on `/intake/messages/{source}/{id}`: `PATCH …/draft` (edit → `Awaiting Confirmation`), `POST …/confirm` (creates the task, `Confirmed`, `linked_task_id`), `POST …/merge { task_id }` (adds the message to an existing task, `Linked`), `POST …/ignore`. `POST …/draft` drafts a message that wasn't auto-detected. Management, Admin and Super Admin review everything (`intake.reviewerRoles`); team leads see drafts for their teams.

**WhatsApp setup:** webhook URL `https://<host>/api/v1/integrations/whatsapp/webhook`, verify token `WHATSAPP_VERIFY_TOKEN`, app secret `WHATSAPP_APP_SECRET`. **Email setup:** post normalised JSON (`messageId, from, fromName, to, subject, text, receivedAt`) with `X-Timestamp` and `X-Signature = hex(HMAC_SHA256(INBOUND_EMAIL_SECRET, "<ts>.<raw body>"))`.

---

## 9. Security controls

| Requirement | Implementation |
|---|---|
| Passwords | bcrypt in `employee_credentials`; policy ≥10 chars with letters and digits; constant-time path for unknown emails; lockout after repeated failures |
| JWT | HS256, issuer/audience checked; the employee and roles are reloaded each request, so deactivation and role changes apply immediately; password change invalidates older tokens |
| Sessions | refresh tokens stored as SHA-256 hashes, rotated, reuse detected, revocable |
| Data access | `permissions.js` + row-level `scope.js` on tasks, dependencies, issues, attachments, meetings, calls, submissions, reports and intake |
| Validation | zod on every body, query and path parameter; database CHECK violations map to `400 CHECK_CONSTRAINT` |
| SQL injection | Prisma parameterised queries; raw report SQL only through `Prisma.sql` templates |
| Audit | `audit_logs`: logins, failed logins, every create/update/delete, role changes, downloads, intake decisions, settings; actor, IP, user agent; secrets redacted |
| Files | access checked before upload; MIME allow-list + magic bytes; random names outside the web root; SHA-256 audited; downloads forced as attachments with `nosniff` + sandbox CSP |
| Transport | Helmet, CORS allow-list, rate limits (stricter on auth and webhooks), 1 MB JSON limit |
| Secrets | environment only, validated at startup; `.env` git-ignored |

---

## 10. Testing and local development

```bash
# needs a local PostgreSQL; the test DB is dropped and rebuilt from db/schema/tema_nexus.sql + db/001_app_auth.sql
export TEST_DATABASE_URL=postgresql://postgres:postgres@localhost:5432/tema_nexus_test?schema=tema_nexus
npm test            # integration tests
```

The test database name must end in `_test`; the setup refuses anything else. Suites cover auth and lockout, role mapping, RBAC and visibility, employees/teams/clients/projects, the task lifecycle and trigger-written history, the duplicate guard, the full John → Paul dependency workflow (including trigger notifications), issues, notifications and preferences, overdue reminders, daily submissions, meetings, calls, uploads, dashboards and view-based reports, settings, webhooks and the intake review flow, and OpenAPI validity.

**Local sandbox:** `docker compose up --build` starts PostgreSQL with the tema_nexus schema preloaded and the API. Then `docker compose exec api node prisma/seed.js` for demo data (`admin@tema-systems.com` / `SEED_PASSWORD`). The seed refuses non-local databases.

---

## 11. Deployment

Full step-by-step guide: **[docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)** (database settings, PM2 or Docker, nginx + HTTPS, updates, Windows with IIS).

1. Set `DATABASE_URL` (`…?schema=tema_nexus`; URL-encode special characters in the password; add `&sslmode=require` for managed databases), JWT secrets, `CORS_ORIGINS`, `NODE_ENV=production`, `TRUST_PROXY=1`.
2. Run `db/001_app_auth.sql` (and optionally `db/002_roles_and_teams.sql`), then `db/007_task_planning.sql`, `db/008_work_management.sql`, `db/009_roles_and_teams.sql`, `db/010_roles_calendar_corrections.sql` and `db/011_daily_reporting_required.sql` once on the database (`npm run db:check` shows what is missing), then `npm run admin:create`.
3. `npm ci --omit=dev` (runs `prisma generate`), then `pm2 start ecosystem.config.js --env production` (API + one job worker) or `docker compose -f deploy/docker-compose.prod.yml up -d --build`. Health check: `GET /health`.
4. Put nginx in front (`deploy/nginx.conf`) with a certificate from certbot.
5. No migrations run at startup or on release. Schema changes are made in the database, then reflected with `npx prisma db pull` (review the diff – relation names are hand-tuned).
6. Keep exactly one job worker, and keep `UPLOAD_DIR` (or the Docker `uploads` volume) on persistent storage.

---

## 12. Connecting the React frontend

- **Start with [docs/INTEGRATION.md](docs/INTEGRATION.md)**: which endpoint each screen uses, lifecycle rules, permission matrix and examples.
- Set `CORS_ORIGINS` to the frontend origin(s).
- Keep the access token in memory; on `401 TOKEN_EXPIRED`, call `/auth/refresh` once and retry.
- Load screens from `GET /me/modules` (or `modules` in `/auth/me`); use `role`, `managed_team_ids` and `permissions` for finer UI choices. The API still enforces every rule.
- Task detail (and lists with `include_permissions=true`) return `permissions`, including `allowed_transitions`: show buttons from that.
- Load `GET /meta/enums` once for dropdown labels.
- Poll `GET /notifications/unread-count` for the bell badge.
- Generate a typed client from `docs/openapi.json` (e.g. `npx openapi-typescript docs/openapi.json -o src/api/schema.d.ts`).

## Importing the old standup sheet

`scripts/import-standup.js` loads the "Daily_Standup_PMO_TEMA_New" Google Sheet (exported as CSV) into tema_nexus.
Each sheet row becomes one task (owner = creator and assignee, source `Import`), the raw row is kept in
`excel_task_import_staging`, and each owner gets one `daily_submissions` row per date built from that day's rows.

```bat
set PATH=C:\Program Files\nodejs_new;%PATH%
node scripts\import-standup.js --file data\standup.csv --client-map data\client-map.csv            :: dry run, read-only
node scripts\import-standup.js --file data\standup.csv --client-map data\client-map.csv --apply    :: import
```

- The dry run writes `data\import-report-<time>.txt`: unmatched owners, clients/projects that would be created, bad dates, warnings.
- Owners not yet in the database: fill in the email column of `data\owners.csv` and add `--owners data\owners.csv`;
  with `--apply` those people are created as Active employees with the Employee role (no password yet).
- Owners are matched to `employees.employee_name` (exact, then partial like "Lalitha K" -> "Lalitha Kumari"). Owners that
  are not employees are never created; their rows are rejected until you add them (or map them in `--owner-map`, lines `sheet_name,email`).
- Missing clients are created (`--no-create-clients` to skip). Merge spellings in `data\client-map.csv`.
- The project column is free text, so tasks only get a project when it matches an existing one (or `--project-map`);
  otherwise the value is kept in the task description. `--create-projects` creates them instead.
- Teams: X3Developer -> X3, X3 Functional -> Functional, FullStack / AI Developer -> Full Stack, MobileApp -> Mobile,
  SoftwareTester / QualityAnalyst / QA Lead -> QA (created if missing).
- Safe to re-run: imported rows are skipped, rejected rows are retried, submissions typed in the app are never overwritten.
