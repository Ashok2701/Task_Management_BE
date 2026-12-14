# TEMA NEXUS – API endpoint list

Base URL: `/api/v1`. Generated from `src/docs/openapi.js` (`npm run docs:export`).

`Bearer` = requires `Authorization: Bearer <accessToken>`. `Public*` = no JWT; webhooks are authenticated by HMAC signatures.

## Auth

| Method | Path | Description | Auth | Authorization rule |
|---|---|---|---|---|
| POST | `/auth/login` | Sign in with email & password | Public* |  |
| POST | `/auth/refresh` | Rotate refresh token | Public* |  |
| POST | `/auth/logout` | Revoke a refresh token (or all sessions when omitted) | Bearer |  |
| GET | `/auth/me` | Current employee, role, managed teams, permissions and modules | Bearer |  |
| GET | `/me/modules` | Modules the frontend should load for this employee: path, scope (own/team/department/organisation) and allowed actions | Bearer |  |
| POST | `/auth/change-password` | Change own password (invalidates existing tokens) | Bearer |  |
| GET | `/meta/enums` | Enum values with display labels ("In_Progress" → "In Progress") | Bearer |  |

## Directory

| Method | Path | Description | Auth | Authorization rule |
|---|---|---|---|---|
| GET | `/employees` | Search employee directory | Bearer | user:read (all roles). Inactive employees visible to Admin only. |
| POST | `/employees` | Create employee (optionally with login + roles) | Bearer | user:create (Admin/PMO) |
| GET | `/employees/{id}` | Get employee | Bearer |  |
| PATCH | `/employees/{id}` | Update employee | Bearer | Admin: any field. Others: own employee_name only. |
| DELETE | `/employees/{id}` | Soft-delete employee (sets deleted_at, revokes sessions) | Bearer | user:deactivate (Admin) |
| PUT | `/employees/{id}/roles` | Replace employee roles (tema_nexus.roles ids) | Bearer | user:change_role (Admin, audited) |
| POST | `/employees/{id}/password` | Set / reset an employee login password | Bearer | user:update (Admin) |
| GET | `/roles` | Roles with the API role each maps to | Bearer |  |
| GET | `/teams` | List teams | Bearer |  |
| POST | `/teams` | Create team | Bearer | org:manage (Admin) |
| GET | `/teams/{id}` | Team with lead and members | Bearer |  |
| PATCH | `/teams/{id}` | Update team / set Team Lead | Bearer | org:manage (Admin) |
| POST | `/teams/{id}/members` | Move employees into team | Bearer | org:manage (Admin) |
| GET | `/departments` | List departments with teams | Bearer |  |
| POST | `/departments` | Create department | Bearer | org:manage (Admin) |
| PATCH | `/departments/{id}` | Update department | Bearer | org:manage (Admin) |

## Clients

| Method | Path | Description | Auth | Authorization rule |
|---|---|---|---|---|
| GET | `/clients` | List clients | Bearer | client:read. Contact fields hidden unless client:read_contact (Team Lead+). |
| POST | `/clients` | Create client | Bearer | client:write (Department Head+) |
| GET | `/clients/{id}` | Get client with projects | Bearer |  |
| PATCH | `/clients/{id}` | Update client | Bearer | client:write (Department Head+) |
| DELETE | `/clients/{id}` | Soft-delete client | Bearer | client:write (Department Head+) |

## Projects

| Method | Path | Description | Auth | Authorization rule |
|---|---|---|---|---|
| GET | `/projects` | List projects | Bearer |  |
| POST | `/projects` | Create project | Bearer | project:write (Department Head+) |
| GET | `/projects/{id}` | Project with milestones and task summary | Bearer |  |
| PATCH | `/projects/{id}` | Update project | Bearer | project:write or the project manager (who cannot change client/manager) |
| DELETE | `/projects/{id}` | Soft-delete project | Bearer | project:write |
| POST | `/projects/{id}/milestones` | Add milestone | Bearer |  |
| PATCH | `/projects/{id}/milestones/{milestoneId}` | Update milestone | Bearer |  |
| DELETE | `/projects/{id}/milestones/{milestoneId}` | Delete milestone | Bearer |  |

## Tasks

| Method | Path | Description | Auth | Authorization rule |
|---|---|---|---|---|
| GET | `/tasks` | List / search tasks visible to you | Bearer |  |
| POST | `/tasks` | Create a main task | Bearer |  |
| POST | `/tasks/check-duplicates` | Preview duplicate candidates | Bearer |  |
| GET | `/tasks/{id}` | Task detail (assignments, dependencies, open issues, attachments, recent updates, permissions) | Bearer |  |
| PATCH | `/tasks/{id}` | Update task fields (audited) | Bearer |  |
| DELETE | `/tasks/{id}` | Soft-delete task | Bearer | task:delete (Department Head+) |
| POST | `/tasks/{id}/status` | Change status / verify & close / reopen | Bearer |  |
| GET | `/tasks/{id}/status-history` | Status history (task_status_history) | Bearer |  |
| GET | `/tasks/{id}/history` | Full timeline: status changes, updates, audited edits | Bearer |  |
| GET | `/tasks/{id}/updates` | Task updates | Bearer |  |
| POST | `/tasks/{id}/updates` | Add an update (optionally progress % and hours) | Bearer |  |
| GET | `/tasks/{id}/assignments` | Assignment history | Bearer |  |
| POST | `/tasks/{id}/assign` | Assign owner (primary) or add contributor | Bearer | Team Lead of the task team, creator, or Management/Admin |
| DELETE | `/tasks/{id}/assignments/{assignmentId}` | End an assignment | Bearer |  |

## Dependencies

| Method | Path | Description | Auth | Authorization rule |
|---|---|---|---|---|
| GET | `/tasks/{id}/dependencies` | Dependencies of a task | Bearer |  |
| POST | `/tasks/{id}/dependencies` | Raise a cross-team dependency | Bearer |  |
| GET | `/dependencies` | Dependencies: assigned to me / my team / requested by me / all visible | Bearer |  |
| GET | `/dependencies/{id}` | Get dependency | Bearer |  |
| PATCH | `/dependencies/{id}` | Edit / reallocate / move team | Bearer |  |
| POST | `/dependencies/{id}/status` | Move through Assigned → Acknowledged → In Progress → Blocked → Completed / Cancelled | Bearer |  |
| POST | `/dependencies/{id}/accept` | Team Lead accepts by allocating an employee | Bearer |  |

## Issues

| Method | Path | Description | Auth | Authorization rule |
|---|---|---|---|---|
| GET | `/issues` | Issues & blockers | Bearer |  |
| POST | `/issues` | Raise an issue (ISS- number) | Bearer |  |
| GET | `/issues/{id}` | Issue with updates | Bearer |  |
| PATCH | `/issues/{id}` | Update issue | Bearer |  |
| POST | `/issues/{id}/status` | Change issue status (resolving lifts its task block) | Bearer |  |
| POST | `/issues/{id}/updates` | Comment on an issue | Bearer |  |
| GET | `/tasks/{id}/issues` | Issues on a task | Bearer |  |
| POST | `/tasks/{id}/issues` | Raise an issue on a task (block_task=true flags the task blocked) | Bearer |  |

## Daily submissions

| Method | Path | Description | Auth | Authorization rule |
|---|---|---|---|---|
| POST | `/submissions` | Submit (or replace) the daily work submission | Bearer |  |
| GET | `/submissions` | List submissions (own; Team Leads: their teams) | Bearer |  |
| GET | `/submissions/missing` | Employees without a submission for a date | Bearer | submission:review (Team Lead+) |
| GET | `/submissions/{id}` | Get submission | Bearer |  |

## Meetings

| Method | Path | Description | Auth | Authorization rule |
|---|---|---|---|---|
| GET | `/meetings` | List meetings | Bearer |  |
| POST | `/meetings` | Create meeting (participants, minutes, action items) | Bearer |  |
| GET | `/meetings/{id}` | Meeting detail | Bearer |  |
| PATCH | `/meetings/{id}` | Update meeting (organizer) | Bearer |  |
| DELETE | `/meetings/{id}` | Delete meeting (organizer) | Bearer |  |
| PUT | `/meetings/{id}/minutes` | Record minutes | Bearer |  |
| POST | `/meetings/{id}/attendance` | Set attendance (organizer: anyone; others: self) | Bearer |  |
| POST | `/meetings/{id}/action-items` | Add action item | Bearer |  |
| GET | `/action-items/mine` | My action items | Bearer |  |
| PATCH | `/action-items/{id}` | Update / complete action item | Bearer |  |
| POST | `/action-items/{id}/convert-to-task` | Turn action item into a task (duplicate-checked) | Bearer |  |

## Calls

| Method | Path | Description | Auth | Authorization rule |
|---|---|---|---|---|
| GET | `/calls` | Call log | Bearer |  |
| POST | `/calls` | Log a call | Bearer |  |
| GET | `/calls/{id}` | Get call | Bearer |  |
| PATCH | `/calls/{id}` | Update call | Bearer |  |
| DELETE | `/calls/{id}` | Delete call | Bearer |  |
| POST | `/calls/{id}/convert-to-task` | Turn a call into a task (source = Call) | Bearer |  |

## Notifications

| Method | Path | Description | Auth | Authorization rule |
|---|---|---|---|---|
| GET | `/notifications` | My notifications (meta.unread) | Bearer |  |
| GET | `/notifications/unread-count` | Unread count | Bearer |  |
| POST | `/notifications/read` | Mark as read | Bearer |  |
| POST | `/notifications/read-all` | Mark all as read | Bearer |  |
| POST | `/notifications/archive` | Archive | Bearer |  |
| GET | `/notifications/preferences` | Channel preferences per event | Bearer |  |
| PUT | `/notifications/preferences/{eventKey}` | Set channel preference for an event | Bearer |  |

## Attachments

| Method | Path | Description | Auth | Authorization rule |
|---|---|---|---|---|
| POST | `/attachments/{entityType}/{entityId}` | Upload files to a task (or via its dependency / issue) | Bearer |  |
| GET | `/attachments/{entityType}/{entityId}` | List task attachments | Bearer |  |
| GET | `/attachments/{id}/download` | Download (always as attachment) | Bearer |  |
| DELETE | `/attachments/{id}` | Delete attachment | Bearer |  |

## Reports

| Method | Path | Description | Auth | Authorization rule |
|---|---|---|---|---|
| GET | `/dashboards/me` | My dashboard | Bearer |  |
| GET | `/dashboards/team` | Team dashboard (views + dependencies + missing submissions) | Bearer | report:team (own teams) / report:org |
| GET | `/dashboards/management` | Management dashboard (vw_management_dashboard_summary and friends) | Bearer | report:org (Management/Admin) |
| GET | `/reports/tasks` | Task report grouped by team/client/project/assignee/status/priority/category/source | Bearer |  |
| GET | `/reports/dependencies` | Dependency report per receiving team | Bearer |  |
| GET | `/reports/submissions` | Daily submission compliance | Bearer |  |
| GET | `/reports/daily-updates` | Daily work updates (vw_daily_work_updates) | Bearer |  |
| GET | `/reports/employee-summary` | Per-employee task summary (vw_employee_task_summary) | Bearer |  |
| GET | `/reports/task-history` | Creation / closure / status history (vw_task_creation_closure_history) | Bearer |  |
| GET | `/reports/client-summary` | Client task summary (vw_client_task_summary) | Bearer | report:org |
| GET | `/reports/project-progress` | Project progress (vw_project_progress) | Bearer | report:org |

## Intake

| Method | Path | Description | Auth | Authorization rule |
|---|---|---|---|---|
| GET | `/intake/messages` | WhatsApp / email messages awaiting review | Bearer |  |
| POST | `/intake/messages` | Log a message manually | Bearer |  |
| GET | `/intake/messages/{source}/{id}` | Message with draft and duplicate candidates | Bearer |  |
| POST | `/intake/messages/{source}/{id}/draft` | Create a draft from a message | Bearer |  |
| PATCH | `/intake/messages/{source}/{id}/draft` | Edit the draft | Bearer |  |
| POST | `/intake/messages/{source}/{id}/confirm` | Confirm → create the main task (manual only) | Bearer |  |
| POST | `/intake/messages/{source}/{id}/merge` | Merge into an existing task as an update | Bearer |  |
| POST | `/intake/messages/{source}/{id}/ignore` | Ignore (not a task) | Bearer |  |
| POST | `/integrations/whatsapp/webhook` | WhatsApp Business webhook (X-Hub-Signature-256) | Public* |  |
| POST | `/integrations/email/inbound` | Inbound email webhook (HMAC X-Signature + X-Timestamp) | Public* |  |

## Admin

| Method | Path | Description | Auth | Authorization rule |
|---|---|---|---|---|
| GET | `/audit-logs` | Audit log | Bearer | audit:read (Management/Admin) |
| GET | `/settings` | Application settings | Bearer | settings:manage (Admin) |
| PUT | `/settings/{key}` | Update a whitelisted setting | Bearer | settings:manage (Admin) |

