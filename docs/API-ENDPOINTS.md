# TEMA NEXUS – API endpoint list

Base URL: `/api/v1`. Generated from `src/docs/openapi.js` (`npm run docs:export`).

`Bearer` = requires `Authorization: Bearer <accessToken>`. `Public*` = no JWT; webhooks are authenticated by HMAC signatures.

## Auth

| Method | Path | Description | Auth | Authorization rule |
|---|---|---|---|---|
| POST | `/auth/login` | Sign in with email & password | Public* |  |
| POST | `/auth/refresh` | Rotate refresh token | Public* |  |
| POST | `/auth/logout` | Revoke a refresh token (or all sessions when omitted) | Bearer |  |
| GET | `/auth/me` | Current user profile, team, and permissions | Bearer |  |
| POST | `/auth/change-password` | Change own password (invalidates existing tokens) | Bearer |  |

## Directory

| Method | Path | Description | Auth | Authorization rule |
|---|---|---|---|---|
| GET | `/users` | Search employee directory | Bearer | user:read (all roles). Inactive users visible to Admin only. |
| POST | `/users` | Create user | Bearer | user:create (Admin/PMO) |
| GET | `/users/{id}` | Get user | Bearer |  |
| PATCH | `/users/{id}` | Update user | Bearer | Admin: any field. Others: own name/phone only. Role changes: Admin only (audited). |
| POST | `/users/{id}/deactivate` | Deactivate user (revokes sessions) | Bearer | user:deactivate (Admin) |
| POST | `/users/{id}/activate` | Re-activate user | Bearer | user:deactivate (Admin) |
| POST | `/users/{id}/reset-password` | Admin password reset | Bearer | user:update (Admin) |
| GET | `/teams` | List teams | Bearer |  |
| POST | `/teams` | Create team | Bearer | org:manage (Admin) |
| GET | `/teams/{id}` | Team with lead and members | Bearer |  |
| PATCH | `/teams/{id}` | Update team / set Team Lead | Bearer | org:manage (Admin) |
| POST | `/teams/{id}/members` | Move users into team | Bearer | org:manage (Admin) |
| GET | `/departments` | List departments | Bearer |  |
| POST | `/departments` | Create department | Bearer | org:manage (Admin) |
| PATCH | `/departments/{id}` | Update department / set head | Bearer | org:manage (Admin) |

## Clients

| Method | Path | Description | Auth | Authorization rule |
|---|---|---|---|---|
| GET | `/clients` | List clients | Bearer | client:read. Contact fields hidden unless client:read_contact (Team Lead+). |
| POST | `/clients` | Create client | Bearer | client:write (Department Head+) |
| GET | `/clients/{id}` | Get client with projects | Bearer |  |
| PATCH | `/clients/{id}` | Update client | Bearer | client:write (Department Head+) |

## Projects

| Method | Path | Description | Auth | Authorization rule |
|---|---|---|---|---|
| GET | `/projects` | List projects | Bearer |  |
| POST | `/projects` | Create project | Bearer | project:write (Department Head+) |
| GET | `/projects/{id}` | Get project with task summary | Bearer |  |
| PATCH | `/projects/{id}` | Update project | Bearer | project:write or project owner (owner cannot change ownership) |

## Tasks

| Method | Path | Description | Auth | Authorization rule |
|---|---|---|---|---|
| GET | `/tasks` | List / filter tasks (row-level scoped) | Bearer |  |
| POST | `/tasks` | Create main task (duplicate-protected) | Bearer |  |
| POST | `/tasks/check-duplicates` | Preview duplicate candidates without creating | Bearer |  |
| GET | `/tasks/{id}` | Task detail (assignments, dependencies, blockers, attachments, recent updates, permissions) | Bearer |  |
| PATCH | `/tasks/{id}` | Edit task fields (tracked in activity history) | Bearer | Creator, assignee, Team Lead/Dept Head of task team, Management, Admin |
| DELETE | `/tasks/{id}` | Soft-delete task | Bearer | task:delete (Department Head+) |
| POST | `/tasks/{id}/status` | Change status / close / reopen | Bearer |  |
| GET | `/tasks/{id}/history` | Full timeline: system activity + updates | Bearer |  |

## Task updates

| Method | Path | Description | Auth | Authorization rule |
|---|---|---|---|---|
| GET | `/tasks/{id}/updates` | List updates on a task | Bearer |  |
| POST | `/tasks/{id}/updates` | Add comment / progress / note | Bearer |  |

## Assignments

| Method | Path | Description | Auth | Authorization rule |
|---|---|---|---|---|
| GET | `/tasks/{id}/assignments` | Assignment history | Bearer |  |
| POST | `/tasks/{id}/assign` | Assign / reassign (OWNER replaces current owner) | Bearer | Task creator, Team Lead/Dept Head of task team, Management, Admin |
| DELETE | `/tasks/{id}/assignments/{assignmentId}` | End an assignment | Bearer |  |

## Dependencies

| Method | Path | Description | Auth | Authorization rule |
|---|---|---|---|---|
| GET | `/tasks/{id}/dependencies` | Dependencies of a task | Bearer |  |
| POST | `/tasks/{id}/dependencies` | Allocate a cross-team dependency | Bearer |  |
| GET | `/dependencies` | Dependency lists | Bearer |  |
| GET | `/dependencies/{id}` | Get dependency | Bearer |  |
| PATCH | `/dependencies/{id}` | Edit / reassign dependency | Bearer | Requester/task owner, or Team Lead of the dependency team (same-team reassignment) |
| POST | `/dependencies/{id}/status` | Move dependency through its workflow | Bearer |  |
| POST | `/dependencies/{id}/accept` | Team Lead acceptance (only when configured) | Bearer |  |

## Blockers

| Method | Path | Description | Auth | Authorization rule |
|---|---|---|---|---|
| GET | `/tasks/{id}/blockers` | Blockers on a task | Bearer |  |
| POST | `/tasks/{id}/blockers` | Raise a blocker (task → BLOCKED) | Bearer |  |
| GET | `/blockers` | Issues & blockers across visible tasks | Bearer |  |
| POST | `/blockers/{id}/resolve` | Resolve blocker | Bearer |  |

## Daily submissions

| Method | Path | Description | Auth | Authorization rule |
|---|---|---|---|---|
| GET | `/submissions` | List submissions (own; Team Leads: their teams) | Bearer |  |
| POST | `/submissions` | Create or replace submission for a work date | Bearer |  |
| GET | `/submissions/missing` | Team members without a submission for a date | Bearer | submission:review (Team Lead+) |
| GET | `/submissions/{id}` | Get submission | Bearer |  |
| POST | `/submissions/{id}/review` | Review / return a submission | Bearer | submission:review for the member’s team |

## Meetings

| Method | Path | Description | Auth | Authorization rule |
|---|---|---|---|---|
| GET | `/meetings` | List calls & meetings | Bearer |  |
| POST | `/meetings` | Schedule a call / meeting (with optional action items) | Bearer |  |
| GET | `/meetings/{id}` | Meeting detail | Bearer |  |
| PATCH | `/meetings/{id}` | Update meeting / minutes / participants | Bearer | Organizer, Management, Admin |
| POST | `/meetings/{id}/attendance` | Record attendance | Bearer |  |

## Action items

| Method | Path | Description | Auth | Authorization rule |
|---|---|---|---|---|
| POST | `/meetings/{id}/action-items` | Add action item | Bearer |  |
| GET | `/action-items/mine` | My open action items | Bearer |  |
| PATCH | `/action-items/{id}` | Update action item (owners: status only) | Bearer |  |
| POST | `/action-items/{id}/convert-to-task` | Convert action item to a main task | Bearer |  |

## Notifications

| Method | Path | Description | Auth | Authorization rule |
|---|---|---|---|---|
| GET | `/notifications` | My notifications (meta.unread included) | Bearer |  |
| GET | `/notifications/unread-count` | Unread badge count | Bearer |  |
| POST | `/notifications/read` | Mark selected as read | Bearer |  |
| POST | `/notifications/read-all` | Mark all as read | Bearer |  |

## Attachments

| Method | Path | Description | Auth | Authorization rule |
|---|---|---|---|---|
| POST | `/attachments/{entityType}/{entityId}` | Upload files (multipart field "files", max 5) | Bearer |  |
| GET | `/attachments/{entityType}/{entityId}` | List attachments (TASK includes everything rolled up to the task) | Bearer |  |
| GET | `/attachments/{id}/download` | Download (always Content-Disposition: attachment; audited) | Bearer |  |
| DELETE | `/attachments/{id}` | Soft-delete attachment | Bearer | Uploader, task editors, Management, Admin |

## Dashboards

| Method | Path | Description | Auth | Authorization rule |
|---|---|---|---|---|
| GET | `/dashboards/me` | Personal dashboard | Bearer |  |
| GET | `/dashboards/team` | Team Lead / Department Head dashboard | Bearer | report:team for managed teams, or report:org |
| GET | `/dashboards/management` | Organisation-wide consolidated view | Bearer | report:org (Management, Admin) |

## Reports

| Method | Path | Description | Auth | Authorization rule |
|---|---|---|---|---|
| GET | `/reports/tasks` | Task throughput report (json|csv) | Bearer |  |
| GET | `/reports/dependencies` | Dependency SLA by providing team (json|csv) | Bearer |  |
| GET | `/reports/submissions` | Daily submission hours (json|csv) | Bearer |  |

## Audit

| Method | Path | Description | Auth | Authorization rule |
|---|---|---|---|---|
| GET | `/audit-logs` | Query append-only audit log | Bearer | audit:read (Management, Admin) |

## Settings

| Method | Path | Description | Auth | Authorization rule |
|---|---|---|---|---|
| GET | `/settings` | Runtime settings | Bearer | settings:manage (Admin) |
| PUT | `/settings/{key}` | Update a runtime setting | Bearer | settings:manage (Admin) |

## Intake

| Method | Path | Description | Auth | Authorization rule |
|---|---|---|---|---|
| GET | `/intake/messages` | Inbound WhatsApp/email messages | Bearer | Intake reviewers (setting intake.reviewerRoles; default Team Lead+) |
| POST | `/intake/messages` | Manually enter a message (e.g. forwarded chat) | Bearer |  |
| GET | `/intake/messages/{id}` | Get message with drafts | Bearer |  |
| POST | `/intake/messages/{id}/draft` | Create a draft from a message that was not auto-detected | Bearer |  |
| POST | `/intake/messages/{id}/ignore` | Mark message as not a task | Bearer |  |
| GET | `/intake/drafts` | Task drafts awaiting review | Bearer |  |
| GET | `/intake/drafts/{id}` | Draft with original message and duplicate candidates | Bearer |  |
| PATCH | `/intake/drafts/{id}` | Correct extracted fields | Bearer |  |
| POST | `/intake/drafts/{id}/confirm` | Confirm & assign → creates the main task | Bearer |  |
| POST | `/intake/drafts/{id}/merge` | Merge into an existing task as an update | Bearer |  |
| POST | `/intake/drafts/{id}/reject` | Reject draft | Bearer |  |

## Webhooks

| Method | Path | Description | Auth | Authorization rule |
|---|---|---|---|---|
| GET | `/integrations/whatsapp/webhook` | WhatsApp verification handshake | Public* |  |
| POST | `/integrations/whatsapp/webhook` | WhatsApp Business Cloud API messages | Public* |  |
| POST | `/integrations/email/inbound` | Business email inbound event | Public* |  |

