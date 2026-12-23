# TEMA NEXUS backend – gap analysis (22 December 2026)

Baseline reviewed: the code in `D:\New folder\Projects\Task_Management_BE` (commit `cba84e0`), combined with the review-feedback work from `delivery/review-feedback`, which had not been copied into that folder yet. The combined baseline passed 123 automated tests before any new work.

**Status before this work:** ✅ implemented · 🟡 partial · ❌ missing.
The last column says what this delivery does about it.

## Priority 1 – Structured daily work logs

| Requirement | Before | What existed | Change made |
|---|---|---|---|
| Several entries per employee, task and date | ✅ | `task_updates` has no uniqueness rule | Kept |
| Work description, hours, progress % | ✅ | `update_text`, `hours_spent`, `progress_percentage` | Kept |
| Work date separate from creation time | ❌ | Reports used `created_at::date` | New `work_date` column, filled for existing rows |
| Blockers and next activity per entry | 🟡 | Free text on the daily submission; `task_planning.next_action` per task | `blockers`, `next_action` on each entry |
| Corrections with audit history | ❌ | Updates could not be edited | Correct / void endpoints, before and after kept in `audit_logs` |
| Daily submission status | 🟡 | Only "submitted" and "missing today" | Per-day status: submitted, late, in progress, missing, leave, holiday, non-working |
| Individual and team hour summaries | 🟡 | 7-day total in `/reports/workload` | `/work-logs` and `/work-logs/summary` |
| No double counting on edit or retry | ❌ **bug** | Re-sending `POST /submissions` inserted every entry again, so hours doubled | Re-sending now updates the same entries; `client_entry_id` makes retries safe |

## Priority 2 – Cross-team collaboration

| Requirement | Before | What existed | Change made |
|---|---|---|---|
| Permanent task ID | ✅ | `task_id`, `task_number` never change | Kept through transfers |
| Transfer ownership to another team | 🟡 | `PATCH team_id`: no reason, no notification, old owner stayed assigned | `POST /tasks/{id}/transfer` with history |
| Raise dependency without transfer | ✅ | `task_dependencies` workflow | Reused |
| Several teams and contributors | ✅ | Several dependencies; `assign` with `primary:false` | Reused; `participants` added to task detail |
| Receiving lead notified | 🟡 | Dependencies (database trigger); not transfers | Transfers added |
| Dependency acknowledgement | 🟡 | Status existed, but a lead could not acknowledge before assigning someone; no who/when | Lead can acknowledge first; who/when stored |
| Reasons | 🟡 | Description only | `reason` on dependencies and transfers |
| Completing a dependency leaves the task open | ✅ | Tested | Kept |

## Priority 3 – Comments, attachments, timeline

| Requirement | Before | What existed | Change made |
|---|---|---|---|
| Unified timeline | 🟡 | `/tasks/{id}/history` merged 3 raw sources, without assignments, dependencies or files | `/tasks/{id}/timeline`: one shape, filterable, paged. `/history` unchanged |
| Comments, replies, mentions | ❌ | Only `issue_updates` for issues | New `task_comments`, `task_comment_mentions` |
| Attachments | ✅ | Type and content checks, size limits, visibility checks, forced download | Reused unchanged |

## Priority 4 – Lifecycle

| Requirement | Before | What existed | Change made |
|---|---|---|---|
| Statuses incl. Ready for Testing / Testing | ✅ | Database enum | Kept |
| Defined transitions | 🟡 | Only reopening was restricted | One rule table, enforced and published at `/meta/task-lifecycle` |
| Closure by owner or authorised reviewer | 🟡 | Creator, Management, Admin; no reviewer | Optional `reviewer_id` |
| Open dependencies block closure | ✅ | `409 TASK_HAS_OPEN_ITEMS` | Kept, now race-safe |
| Task-level permissions for the UI | 🟡 | 4 flags | Full set plus `allowed_transitions`; available on lists |

## Priority 5 – Queues

| Requirement | Before | What existed | Change made |
|---|---|---|---|
| Assigned, created, overdue, blocked, verification | ✅ | `/tasks?view=` and `bucket=` | Reused |
| Open team tasks, unassigned team tasks | 🟡 | Team view mixed open and closed; no unassigned filter | New views |
| Incoming dependencies | ✅ | `/dependencies?scope=team` / `assigned` | Reused |
| Counts for all queues in one call | ❌ | – | `GET /queues` |
| Claim a task, safe under simultaneous claims | ❌ | – | `POST /tasks/{id}/claim`; `assign` made race-safe too |

## Priority 6 – Scrum Master

| Requirement | Before | Change made |
|---|---|---|
| Dedicated role | ❌ A "Scrum Master" role row would have acted as Employee | `SCRUM_MASTER`, limited to the teams given to that person, view-only on their tasks |
| Missing updates, blockers, dependencies, reports | 🟡 Existing endpoints, Team Lead and above | Opened to Scrum Masters for their teams |
| Individual and bulk reminders | ❌ | `POST /reminders` |

## Priority 7 – Notifications

| Requirement | Before | Change made |
|---|---|---|
| Dependencies, verification, overdue, blocked | ✅ | Reused |
| Transfers, comments, mentions, escalation, missing updates | ❌ | Added |
| Manual reminders without duplicates | ❌ | `reminder_log` with a unique key per person, type, item and day |
| Leave, holidays, non-working days | ❌ No leave or holiday data exists in the schema | Small `work_calendar` table plus a weekly-off setting |

## Priority 8 – Administration

| Requirement | Before | Change made |
|---|---|---|
| Employees, passwords, roles, teams, departments, clients, projects | ✅ | Reused; no permission removed |
| Super Admin restrictions | ✅ | Kept |
| Configurable role-to-module permissions | ❌ Fixed in code | Super Admin can hide modules per role. Configuration can never grant access: see INTEGRATION.md §8 |

## Priority 9 – Reporting

| Requirement | Before | What existed | Change made |
|---|---|---|---|
| Employee daily work | ✅ | `/reports/daily-updates` | Now by work date; employee filter and paging |
| Team current work, workload | ✅ | `/dashboards/team`, `/reports/workload` | Reused |
| Client and project tasks | ✅ | `/reports/tasks`, `/reports/client-standup` | Reused |
| Created versus completed | ✅ | `/reports/trends` | Reused |
| Completion dates exposed | 🟡 | `closed_at` / `actual_completion_date`, often one empty | One `completed_at` field, with filters and sorting |
| Task ageing | ❌ | – | `/reports/task-ageing` |
| Dependencies and blockers | 🟡 | Dependency counts per team | `/reports/blockers` |
| Submission compliance | 🟡 | Counted calendar days, ignoring weekends and leave | `/reports/submission-compliance` |
| Actual, estimated and remaining effort | 🟡 | Remaining only | `/reports/effort` |
| Department relationships / missing master data | 🟡 | Teams without department | `/reports/data-quality` and `db/diagnose_master_data.sql` |
| Filtering and paging | 🟡 | Lists only | Reports accept `page` / `pageSize` |

## Priority 10 – Integration contract

🟡 OpenAPI and an endpoint list existed. Response examples, permission matrix, lifecycle rules and Lovable instructions did not. All are included now.

## Tables: reused or new

| Need | Decision |
|---|---|
| Work logs | **Reuse** `task_updates` with extra columns. It stays the only place hours are stored. |
| Dependencies | **Reuse** `task_dependencies` with extra columns. |
| Assignments, status history, audit, attachments | **Reuse** unchanged. |
| Team transfers | **New** `task_team_transfers`. `task_assignments` needs an employee on every row, so it cannot record a team-only move. |
| Comments | **New** `task_comments`, `task_comment_mentions`. In `task_updates` they would show up as work and distort "latest update" and the reports. |
| Scrum Master teams | **New** `scrum_master_teams`. An employee has one team; a Scrum Master covers several. |
| Reminders | **New** `reminder_log`. `notifications` has no key that could prevent duplicates. |
| Leave and holidays | **New** `work_calendar`. |

## What could not be checked from here

The production database was not opened. Whether `db/006` and `db/007` were run, and which master data is still missing, needs `npm run db:check` and `db/diagnose_master_data.sql` (both read-only) on your side. `db/006` now puts every team in the ERP department, as confirmed on 23 December 2026.
