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
| GET | `/meta/task-lifecycle` | Task statuses, allowed transitions, who may set each one and which need a reason | Bearer |  |
| GET | `/meta/role-permissions` | Role and permission matrix: permissions, data scope and modules per role | Bearer |  |
| GET | `/meta/enums` | Enum values with display labels ("In_Progress" → "In Progress") | Bearer |  |

## Directory

| Method | Path | Description | Auth | Authorization rule |
|---|---|---|---|---|
| GET | `/employees` | Search employee directory | Bearer | user:read (all roles). Inactive employees visible to Admin only. |
| POST | `/employees` | Create employee (optionally with login + roles) | Bearer | user:create (Management, Admin). daily_reporting_required: user:daily_reporting (Admin) |
| GET | `/employees/{id}` | Get employee | Bearer |  |
| PATCH | `/employees/{id}` | Update employee | Bearer | Management, Admin: any field. daily_reporting_required: user:daily_reporting (Admin). Others: own employee_name only. |
| DELETE | `/employees/{id}` | Soft-delete employee (sets deleted_at, revokes sessions) | Bearer | user:deactivate (Admin) |
| PUT | `/employees/{id}/roles` | Change the roles of an employee (tema_nexus.roles ids) | Bearer | user:change_role (Management, Admin; audited). Granting SuperAdmin or Administrator: Super Admin |
| GET | `/employees/{id}/scrum-teams` | Teams a Scrum Master may view | Bearer | user:change_role (Management, Admin) |
| PUT | `/employees/{id}/scrum-teams` | Replace the teams a Scrum Master may view | Bearer | user:change_role (Management, Admin); never your own |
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
| GET | `/tasks/{id}/history` | Raw history: status changes, updates, audited edits (kept for existing screens; new screens use /timeline) | Bearer |  |
| PUT | `/tasks/{id}/planning` | Set estimate, remaining hours, expected completion date and next action | Bearer |  |
| GET | `/tasks/{id}/assignments` | Assignment history | Bearer |  |
| POST | `/tasks/{id}/assign` | Assign owner (primary) or add contributor | Bearer | Team Lead of the task team, creator, or Management/Admin |
| DELETE | `/tasks/{id}/assignments/{assignmentId}` | End an assignment | Bearer |  |

## Collaboration

| Method | Path | Description | Auth | Authorization rule |
|---|---|---|---|---|
| GET | `/tasks/{id}/timeline` | One chronological timeline: creation, assignments, transfers, dependencies, status, work, comments, files, verification | Bearer |  |
| GET | `/tasks/{id}/comments` | Comments with their replies | Bearer |  |
| POST | `/tasks/{id}/comments` | Comment or reply (parent_comment_id), with mentions | Bearer | Everyone who can see the task |
| PATCH | `/tasks/{id}/comments/{commentId}` | Edit your own comment | Bearer | Author |
| DELETE | `/tasks/{id}/comments/{commentId}` | Delete a comment (its place in the thread stays) | Bearer | Author, Management, Admin |
| GET | `/tasks/{id}/mentionable` | Employees to offer after typing @ | Bearer |  |
| POST | `/tasks/{id}/transfer` | Transfer the task to another team | Bearer | Task owner, creator, Team Lead of the task team, Management, Admin |
| GET | `/tasks/{id}/transfers` | Transfer history | Bearer |  |

## Queues

| Method | Path | Description | Auth | Authorization rule |
|---|---|---|---|---|
| POST | `/tasks/{id}/claim` | Take an unassigned task of your own team | Bearer |  |
| GET | `/queues` | All task queues of the signed-in employee with their counts and the request that lists each one | Bearer |  |

## Reminders

| Method | Path | Description | Auth | Authorization rule |
|---|---|---|---|---|
| POST | `/tasks/{id}/escalate` | Escalate to the Team Lead, the assignee's manager and the project manager | Bearer | permissions.can_escalate on the task |
| POST | `/reminders` | Remind one person, a team or all your teams | Bearer | reminder:send (Scrum Master, Team Lead, Department Head, Management, Admin), own teams only |
| GET | `/reminders` | Reminders sent | Bearer | reminder:send |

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

## Work logs

| Method | Path | Description | Auth | Authorization rule |
|---|---|---|---|---|
| GET | `/tasks/{id}/updates` | Work entries and system notes of a task | Bearer |  |
| POST | `/tasks/{id}/updates` | Add a work entry | Bearer |  |
| PATCH | `/tasks/{id}/updates/{updateId}` | Correct a work entry (before and after are kept) | Bearer | Author within worklog.correctionWindowDays; their Team Lead, Management, Admin |
| DELETE | `/tasks/{id}/updates/{updateId}` | Void a work entry (kept, but no longer counted) | Bearer | As for corrections |
| GET | `/tasks/{id}/updates/{updateId}/history` | Corrections of a work entry | Bearer |  |
| GET | `/work-logs` | Work entries across tasks: own, and those of your teams | Bearer |  |
| GET | `/work-logs/summary` | Hours per employee, team, task, client, project or day | Bearer |  |

## Daily submissions

| Method | Path | Description | Auth | Authorization rule |
|---|---|---|---|---|
| POST | `/submissions` | Submit (or replace) the daily work submission | Bearer |  |
| GET | `/submissions` | List submissions (own; Team Leads: their teams) | Bearer |  |
| GET | `/submissions/missing` | Employees without a submission for a date | Bearer | submission:review (Scrum Master, Team Lead and above) |
| GET | `/submissions/{id}` | Get submission with the work entries of the day | Bearer |  |
| GET | `/submissions/day` | One day: submission (or null), work entries, total hours and status | Bearer |  |
| GET | `/submissions/status` | Status per employee and day | Bearer |  |

## Calendar

| Method | Path | Description | Auth | Authorization rule |
|---|---|---|---|---|
| GET | `/calendar` | Holidays, and leave and exemptions of the people you can see | Bearer |  |
| POST | `/calendar` | Add a holiday, approved leave or a reminder exemption | Bearer | Leave and exemptions: Team Lead of the employee, Management, Admin. Holidays: Management, Admin |
| DELETE | `/calendar/{id}` | Remove a holiday, leave or exemption | Bearer | As for adding |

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
| GET | `/reports/submissions` | Days submitted and hours per employee (calendar days; see submission-compliance for working days) | Bearer |  |
| GET | `/reports/daily-updates` | Daily work updates with hours by work date | Bearer |  |
| GET | `/reports/employee-summary` | Task counts per employee | Bearer |  |
| GET | `/reports/task-history` | Creation / closure / status history (vw_task_creation_closure_history) | Bearer |  |
| GET | `/dashboards/department` | Department dashboard: teams per department with clickable counts; Management also gets teams without a department | Bearer | report:department (own department) / report:org |
| GET | `/reports/trends` | Day-by-day activity: tasks created and completed, daily submissions, task updates, hours | Bearer |  |
| GET | `/reports/workload` | Estimated remaining effort and open work per employee | Bearer |  |
| GET | `/reports/client-standup` | Client-wise daily standup summary for one day | Bearer |  |
| GET | `/reports/task-ageing` | Age of open tasks, days in the current status and days since the last work | Bearer |  |
| GET | `/reports/blockers` | Blocked tasks, open dependencies and open issues, oldest first | Bearer |  |
| GET | `/reports/submission-compliance` | Expected, on-time, late and missing daily submissions per employee | Bearer |  |
| GET | `/reports/effort` | Estimated, actual and remaining hours per task, client, project, team or assignee | Bearer |  |
| GET | `/reports/data-quality` | Missing or inconsistent master data | Bearer | report:org |
| GET | `/reports/data-quality/{key}` | All records behind one data-quality count | Bearer | report:org |
| GET | `/reports/client-summary` | Task counts per client | Bearer | report:org |
| GET | `/reports/project-progress` | Task counts and progress per project | Bearer | report:org |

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
| GET | `/audit-logs` | Audit log | Bearer | audit:read (Super Admin) |
| GET | `/settings` | Application settings | Bearer | settings:manage (Super Admin): all. settings:working_days (Admin): weekly days off and automatic reminders only |
| PUT | `/settings/{key}` | Update a whitelisted setting | Bearer | calendar.weeklyOffDays: Super Admin, Admin. reminders.dailyUpdate, reminders.escalation, reminders.overdue: Super Admin, and Admins named in reminders.administrators. Everything else: Super Admin |

