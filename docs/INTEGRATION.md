# TEMA NEXUS – Lovable integration pack

Backend contract for the Lovable frontend. Base URL `/api/v1`, JSON, `Authorization: Bearer <accessToken>`.

| File | Content |
|---|---|
| `openapi.json` | OpenAPI 3.1: every endpoint, parameter and body, with recorded examples |
| `API-ENDPOINTS.md` | Endpoint list with authorization rules |
| `API-EXAMPLES.md` | Real requests and responses for all new and changed endpoints |
| `LOVABLE-INSTRUCTIONS.md` | Instructions to paste into Lovable, in five steps |
| `GAP-ANALYSIS.md` | What existed, what was missing, what changed |
| `PHASE1-CORRECTIONS-REPORT.md` | Corrections of 23 December: what changed, deployment, rollback |
| `PHASE1-FINAL-REPORT.md` | Final checks before Phase 1 approval: request limits, concurrent users, backup and rollback, deployment |
| `PHASE1-UAT-REPORT.md` | Last corrections before Phase 1 UAT: what changed, deployment, rollback, live checks |
| `REPORTING-UAT-REPORT.md` | Reporting changes before final UAT: what changed, deployment, rollback, live checks |
| `TEST-RESULTS.md` | Automated test results |
| `../db/011_daily_reporting_required.sql`, `../db/010_roles_calendar_corrections.sql`, `../db/008_work_management.sql`, `../db/reset_to_base_data.sql`, `../db/diagnose_master_data.sql` | Database scripts |

## 1. Going live, in this order

**Already running a version of 23 December?** Follow `PHASE1-FINAL-REPORT.md`, section "Deployment", whichever version it is; the steps below are for a first installation.

Choose one: a clean start (§1a), or keeping the current data (§1b).

### 1a. Clean start: erase everything, keep only the basic data

1. **Back up the database**, for example `pg_dump "<connection>" -Fc -n tema_nexus -f before_reset.dump`. This is the only way back.
2. Run `db/007_task_planning.sql`, `db/008_work_management.sql`, `db/009_roles_and_teams.sql`, `db/010_roles_calendar_corrections.sql` and `db/011_daily_reporting_required.sql` if `npm run db:check` says they are missing.
3. Create your own Super Admin login: `npm run admin:create -- --email you@tema-systems.com --name "Your Name"`.
4. Stop the API and the job worker.
5. Run `db/reset_to_base_data.sql` unchanged. It lists what would be erased and changes nothing.
6. Fill in the two values at the top (the Super Admin's email, and `RESET` plus the database name) and run it again. It leaves the roles, the ERP department, the teams, default settings and that one login.
7. Continue with steps 6 and 7 of §1b (time zone, deploy), sign in and change any test password.
8. Create employees, either in the app or by loading them, and then load tasks with `scripts/import-standup.js` (README, "Importing the old standup sheet"). `db/003_standup_employees.sql` adds the 34 people from the sheet without a password. Check their `@tema-systems.com` addresses in that file first: they are built from the sheet names. Do not run `004` or `005` on the live database: they create test logins with a known password.
9. Run `db/006_fix_dashboard_data.sql` after loading. It puts loaded employees in their team's department.
10. Choose a Team Lead for each team, then continue with steps 8 and 9 of §1b.

The reset refuses to run a second time, so it cannot erase live data by accident. Uploaded files stay in `UPLOAD_DIR`; empty it yourself.

### 1b. Keep the current data

1. **Back up the database.**
2. `npm run db:check` (read-only) shows which scripts were already run.
3. `db/006_fix_dashboard_data.sql`. Puts every team in the **ERP** department and makes ERP the default for new teams (§9). It needs the `postgres` (superuser) login. If an earlier version of this file was already run, run the new one as well.
4. `db/007_task_planning.sql`, if it has not been run.
5. `db/008_work_management.sql`, then `db/009_roles_and_teams.sql` (roles and teams, see §4) `db/010_roles_calendar_corrections.sql` and `db/011_daily_reporting_required.sql` (both required by the new code). All can be run again, and the current API keeps working after them.
6. Add `APP_TIMEZONE=Asia/Kolkata` to `.env`. Without it "today" is the UTC day, which is wrong between midnight and 05:30 in India.
7. Deploy the code (`npm ci`, which also runs `prisma generate`), restart, check `GET /health`.
8. Give Scrum Masters their role (`PUT /employees/{id}/roles`) and their teams (`PUT /employees/{id}/scrum-teams`).
9. Optional: switch on scheduled reminders with `PUT /settings/reminders.dailyUpdate`, `reminders.escalation` and `reminders.overdue`. They are off until you do.

To go back, redeploy the old code. The new tables and columns can stay; the old code ignores them.

## 2. Existing APIs to reuse as they are

| Need | API |
|---|---|
| Sign in, refresh, current user, menu | `POST /auth/login`, `POST /auth/refresh`, `GET /auth/me`, `GET /me/modules` |
| Dropdown values | `GET /meta/enums` |
| Employees, passwords, roles | `/employees`, `/employees/{id}/roles`, `/employees/{id}/password`, `/roles` |
| Teams, departments, clients, projects, milestones | `/teams`, `/departments`, `/clients`, `/projects` |
| Tasks: create, edit, duplicate check, delete | `/tasks`, `/tasks/check-duplicates`, `/tasks/{id}` |
| Status change, assignment, contributors, planning | `/tasks/{id}/status`, `/tasks/{id}/assign`, `/tasks/{id}/assignments`, `/tasks/{id}/planning` |
| Dependencies | `/tasks/{id}/dependencies`, `/dependencies`, `/dependencies/{id}/status`, `/dependencies/{id}/accept` |
| Files | `/attachments/task/{taskId}`, `/attachments/{id}/download` |
| Issues, meetings, action items, calls, intake | `/issues`, `/meetings`, `/action-items`, `/calls`, `/intake/messages` |
| Notifications and preferences | `/notifications`, `/notifications/unread-count`, `/notifications/preferences` |
| Dashboards with clickable counts | `/dashboards/me`, `/team`, `/department`, `/management` (`drilldown` links) |
| Workload, trends, standup, client and project reports | `/reports/workload`, `/trends`, `/client-standup`, `/tasks`, `/client-summary`, `/project-progress` |

## 3. New and changed APIs

### New

| Area | API |
|---|---|
| Work logs | `PATCH` / `DELETE /tasks/{id}/updates/{updateId}`, `GET …/history`, `GET /work-logs`, `GET /work-logs/summary` |
| Daily submissions | `GET /submissions/day`, `GET /submissions/status` |
| Collaboration | `POST /tasks/{id}/transfer`, `GET /tasks/{id}/transfers`, `GET /tasks/{id}/timeline`, `/tasks/{id}/comments`, `GET /tasks/{id}/mentionable` |
| Lifecycle | `GET /meta/task-lifecycle`, `GET /meta/role-permissions` |
| Queues | `GET /queues`, `POST /tasks/{id}/claim` |
| Scrum Master | `GET` / `PUT /employees/{id}/scrum-teams` |
| Reminders | `POST` / `GET /reminders`, `POST /tasks/{id}/escalate` |
| Calendar | `GET` / `POST /calendar`, `DELETE /calendar/{id}` |
| Reports | `/reports/task-ageing`, `/blockers`, `/submission-compliance`, `/effort`, `/data-quality`, `/data-quality/{key}` |

### Changed (existing calls keep working)

| API | Change |
|---|---|
| `POST /tasks/{id}/updates` | Also accepts `work_date`, `blockers`, `next_action`, `client_entry_id` |
| `POST /submissions` | **Sending a day again edits its work entries instead of adding them again** (§5). Items accept the same new fields plus `task_update_id`; `task_updates_mode`. Response adds `task_updates`, `day_entries`, `total_hours` |
| `GET /submissions`, `/{id}`, `/missing` | `total_hours`, `entry_count`; entries of the day; people on leave listed separately |
| `GET /tasks` | New `view` values `team_open`, `team_unassigned`, `claimable`, `incoming_dependencies`; filters `created_from/to`, `completed_from/to`, `reviewer_id`; `sort=closed_at`; `include_permissions=true`. Rows have `completed_at` |
| `GET /tasks/{id}` | `reviewer`, `participants`, more `permissions` including `allowed_transitions` |
| `POST /tasks` and converting a call, action item or intake message | **Limited to your own scope.** An Employee or Scrum Master creates tasks only for themselves, or unassigned, in their own team. A Team Lead can also use the teams they lead and assign to people of their teams. Management and above are not limited. Otherwise `403 TEAM_OUT_OF_SCOPE` (`details.allowed_team_ids`) or `403 ASSIGNEE_OUT_OF_SCOPE`. Work for another team: raise a dependency or transfer the task |
| `POST /tasks/{id}/assign` | A creator without `task:assign` (Employee, Scrum Master) can make only themselves the owner, and add contributors only from their own team. Otherwise `403 ASSIGNEE_OUT_OF_SCOPE`. Team Leads and above assign as before |
| `POST /tasks/{id}/transfer` | Naming somebody else in `assigned_to` needs `task:assign`; otherwise `403 ASSIGNEE_OUT_OF_SCOPE` and nothing changes. Without `assigned_to` the task goes to the receiving team's queue, for everyone who may transfer |
| `GET /tasks/{id}` `permissions` | `can_assign_others`, `can_transfer_to_employee` |
| `PUT /employees/{id}/roles` | **Keeps secondary roles.** `role_ids` are added and the primary role is replaced; other roles go only when named in `remove_role_ids`. At least one role stays (`400 ROLE_REQUIRED`), and one Super Admin (`409 LAST_SUPER_ADMIN`). Scrum Master teams go with the role. Optional `primary_role_id`. Response has `kept_roles` |
| Employees, `GET /auth/me` | `roles[].is_primary`, `roles[].api_role`, `primary_role_id`; `/auth/me` and `/me/modules` also `scrum_team_ids` next to `managed_team_ids` |
| `GET /submissions/missing` | `missing_count` (past day) and `pending_count` (today). Only people who should have submitted; empty on days off and holidays. Lists `on_leave` and `exempt`; `status` per person |
| `GET /submissions/status`, `/day`, `/reports/submission-compliance`, `/reports/submissions` | Status `Exempt`; `exempt`, `expected_days`, `days_missing`, `days_on_leave`, `days_exempt` |
| `POST /calendar` | `entry_type: "Exemption"` with `employee_id` |
| `GET /dashboards/team` | `open_tasks` and `pending_verification_tasks` per team with `drilldown`, totals in `summary`, `daily_submissions_today`. The task counts are also in `/dashboards/management` and `/dashboards/department` |
| `GET /tasks` | `bucket=pending_verification` (Ready for Testing or Testing) |
| `GET` / `PUT /settings` | Open to Administrators for weekly days off and, when named, automatic reminders (§4). New keys `reminders.overdue`, `reminders.administrators` |
| Request limits | Per signed-in employee, not per office address. Only failed sign-ins and failed session renewals count towards their own limits. `429 RATE_LIMITED` with a `Retry-After` header, as before |
| `GET /auth/me`, `GET /me/modules` | `task_create_team_ids`: teams the person may create tasks for, `null` means every team |
| `POST /tasks`, `PATCH /tasks/{id}` | `reviewer_id`. A `PATCH` that changes `team_id` is recorded as a transfer (`transfer_reason`) |
| `POST /tasks/{id}/status` | Undefined moves now give `409 INVALID_TRANSITION`, for example Completed to Blocked, or Draft to Completed |
| `POST /tasks/{id}/dependencies` | `reason`. A Team Lead can acknowledge before allocating someone |
| `/reports/*` | Filters, `sort` / `order`, `drilldown` and `format=csv` (§11). Optional `page` / `pageSize`, then `meta` is added. Hours count on the work date. A plain `to` date includes that whole day |
| `POST` / `PATCH /employees` | `daily_reporting_required` (§5). Employee responses also have `daily_reporting` |
| `GET /submissions/missing`, `/status`, `/day`, `GET /dashboards/me`, `POST /reminders` | People who do not have to report daily: list `not_required`, status `NotRequired`, skip reason `NOT_REQUIRED`. Filters `department_id`, `employee_id` |
| `GET /work-logs`, `/work-logs/summary`, `/submissions/status` | More filters, `sort`, `order`, `format=csv` (§11) |
| `GET /tasks`, `GET /dependencies` | Filters used by the drill-down links (§11) |
| `POST /teams` | Without `department_id` the team gets the default department, ERP. An inactive department is refused |
| `GET /departments` | `is_default` marks the department to preselect |
| `GET /me/modules` | Modules `queues`, `work_logs`, `reminders`, `calendar`; `viewable_team_ids` |

## 4. Roles and permissions

The database has six roles. `GET /roles` returns the name and the `api_role` that the API works with. In the frontend, compare `role` / `api_role`, never the name.

| Role name | `api_role` |
|---|---|
| SuperAdmin | `SUPER_ADMIN` |
| Administrator | `ADMIN` |
| Management | `MANAGEMENT` |
| Team Lead | `TEAM_LEAD` |
| Scrum Master | `SCRUM_MASTER` |
| Employee | `EMPLOYEE` |

Before `db/009_roles_and_teams.sql`, "Administrator" meant full access and "Admin" was the limited admin. **Run 009 before you start the new API, and give nobody the role Administrator while the old API is still running**, because the old version gives that name full access. Project Manager was merged into Management. Department Head is no longer offered; the API still supports it if you add the role again.

Teams: X3, Full Stack, Mobile, QA and Functional.

| Permission | Employee | Scrum Master | Team Lead | Dept. Head | Management | Admin | Super Admin |
|---|:-:|:-:|:-:|:-:|:-:|:-:|:-:|
| `user:read` | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| `user:create` | – | – | – | – | ✓ | ✓ | ✓ |
| `user:update` | – | – | – | – | ✓ | ✓ | ✓ |
| `user:deactivate` | – | – | – | – | ✓ | ✓ | ✓ |
| `user:change_role` | – | – | – | – | ✓ | ✓ | ✓ |
| `user:daily_reporting` | – | – | – | – | – | ✓ | ✓ |
| `org:manage` | – | – | – | – | – | ✓ | ✓ |
| `client:read` | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| `client:read_contact` | – | – | ✓ | ✓ | ✓ | ✓ | ✓ |
| `client:write` | – | – | – | ✓ | ✓ | ✓ | ✓ |
| `project:read` | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| `project:write` | – | – | – | ✓ | ✓ | ✓ | ✓ |
| `task:read` | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| `task:create` | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| `task:update` | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| `task:assign` | – | – | ✓ | ✓ | ✓ | ✓ | ✓ |
| `task:delete` | – | – | – | ✓ | ✓ | ✓ | ✓ |
| `task:read_all` | – | – | – | – | ✓ | ✓ | ✓ |
| `dependency:create` | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| `dependency:update` | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| `blocker:write` | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| `submission:write` | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| `submission:review` | – | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| `meeting:read` | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| `meeting:write` | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| `attachment:write` | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| `comment:write` | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| `reminder:send` | – | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| `calendar:manage` | – | – | ✓ | ✓ | ✓ | ✓ | ✓ |
| `report:team` | – | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| `report:department` | – | – | – | ✓ | ✓ | ✓ | ✓ |
| `report:org` | – | – | – | – | ✓ | ✓ | ✓ |
| `audit:read` | – | – | – | – | – | – | ✓ |
| `intake:review` | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| `settings:manage` | – | – | – | – | – | – | ✓ |
| `settings:working_days` | – | – | – | – | – | ✓ | ✓ |
| `settings:reminders` | – | – | – | – | – | if named | ✓ |

"If named": a Super Admin lists the employee ids of these Administrators with `PUT /settings/reminders.administrators` and `{ "value": ["<employee_id>"] }`. The entry stops counting when the person is no longer an Administrator. `GET /auth/me` then shows `settings:reminders` in their `permissions`.

**Several roles.** An employee can hold several roles, for example Team Lead of one team and Scrum Master of another. The rights and teams of all roles add up. `role` is the highest one; `managed_team_ids` are the teams they lead, `scrum_team_ids` those they follow as Scrum Master. The primary role is only a label.

A permission says whether a role may do something at all. **Which records** it applies to is decided per record:

| Role | Sees | May change |
|---|---|---|
| Employee | Own tasks, own team's tasks, tasks they contribute to, review or have a dependency on | Tasks they created or own; their own work logs and comments |
| Scrum Master | As Employee, plus the teams given to them | As Employee. Nothing extra on the given teams except reminders and escalation |
| Team Lead | Plus the teams they lead and tasks with a dependency on those teams | Plus those tasks, their members' work logs, leave and exemptions |
| Department Head | Plus every team of the department | Plus those teams |
| Management, Admin, Super Admin | Everything | Everything their permissions allow |

- A record outside your view returns **404**; an action you may not do on a visible record returns **403**.
- A Scrum Master cannot create or edit employees, reset passwords, change roles, assign, transfer, edit or delete other people's tasks, correct other people's hours, or record leave or exemptions. This is tested. They can transfer a task they own or created, but only to a team.
- No Management or Admin permission was removed. Granting Administrator or SuperAdmin, the audit trail and all settings except the weekly days off stay with the Super Admin.
- **For single tasks do not work out rights from the role. Use `permissions` on the task.**

## 5. Work logs and daily submissions: one workflow

Hours are stored once, in the work entries (`task_updates`). Both screens write to the same entries:

- **Task page:** `POST /tasks/{id}/updates` adds one entry.
- **My day page:** load `GET /submissions/day?date=`, let the employee edit, send everything with `POST /submissions`.

How `POST /submissions` treats `task_updates`:

| You send | Result |
|---|---|
| No `task_updates`, or `[]` | Only the summary changes |
| An item with `task_update_id` | That entry is corrected |
| An item identical to an entry of that day (task, text, hours) | Recognised, nothing is added. This covers retries and work logged from the task page |
| An item for a task this submission already had | That entry is corrected |
| Any other item | A new entry |
| An earlier entry of this submission that is no longer in the list | Voided. It stays in the database but no longer counts |
| `task_updates_mode: "append"` | Items are only added or matched, nothing is voided |

So send the **complete** list when editing, with `task_update_id` for rows you loaded. Entries made on the task page are never voided by a submission.

- `client_entry_id`: create a UUID when a form opens and send it with the entry. A double click or retry then returns the first entry.
- At most 24 hours per employee and day over all entries: `409 DAILY_HOURS_EXCEEDED`.
- Employees can add or correct their own work up to 31 days back (setting `worklog.correctionWindowDays`). Their Team Lead and Management have no limit. The author is told about corrections by others.
- Every correction keeps the values before and after: `GET /tasks/{id}/updates/{updateId}/history`.

Day status (`GET /submissions/status`, `/submissions/day`):

| Status | Meaning |
|---|---|
| Submitted / Late | Submitted on the day itself / on a later day. Editing afterwards does not change this |
| InProgress | Today: work is logged, the day is not submitted yet |
| Pending | Today, nothing yet |
| Missing | A past working day with nothing |
| OnLeave, Exempt, Holiday, NonWorkingDay | Nothing expected |
| NotRequired | This person does not have to report daily, and did not. Shown with every filter |

**Pending is not missing.** A day can be submitted in time until midnight in the business time zone (`APP_TIMEZONE`). Until then it is Pending or InProgress and counts in `pending_today` or `pending_count`; after that it is Missing and counts in `missing`, `days_missing` or `missing_count`. There is no earlier cut-off: the time in `reminders.dailyUpdate` is only when the reminder goes out. A count and the list behind its link always use the same statuses. Days to come are never pending or missing.

**Daily Work Reporting Required** is a value per employee, `daily_reporting_required`:

| Value sent | Meaning |
|---|---|
| `null` (everybody at first) | The role decides. Required: Employee, Scrum Master, Team Lead, Department Head. Optional: Management, Administrator, SuperAdmin. With several roles the highest decides |
| `true` / `false` | Required / optional for this person, whatever the role |

- Only Administrators and Super Admins may set it (`user:daily_reporting`; the employees module then has the action `manage_daily_reporting`). Everyone else gets 403. Changes are audited.
- Responses give the value in force in `daily_reporting_required`, and in `daily_reporting` the stored value (`setting`), the rule of the role (`role_default`) and where the value comes from (`source`: `role` or `employee`).
- Somebody for whom it is optional can still submit. That shows in the lists, but does not count as expected or submitted in the compliance figures.
- Like the weekly days off, a change also applies to past days.
- Inactive accounts are never expected to submit.

The missing list, the dashboards, the reports and the reminders all use this one calculation. Something submitted on such a day still counts as submitted. The weekly days off are one setting for all dates, so changing it also changes how past days are judged.

## 6. Task lifecycle

| Status | Meaning | Can move to |
|---|---|---|
| Draft | Not yet released; not claimable and left out of workload numbers. | New, Assigned, In Progress, Cancelled |
| New | Released, nobody assigned. | Assigned, In Progress, On Hold, Blocked, Ready for Testing, Testing, Completed, Cancelled |
| Assigned | Has an owner, not started. Set automatically when a New or Draft task is assigned or claimed. | In Progress, On Hold, Blocked, Ready for Testing, Testing, Completed, Cancelled |
| In Progress | Being worked on. Set automatically by the first work log with progress above 0. | Assigned, On Hold, Blocked, Ready for Testing, Testing, Completed, Cancelled |
| On Hold | Paused on purpose. | Assigned, In Progress, Blocked, Ready for Testing, Testing, Completed, Cancelled |
| Blocked | Cannot continue. A reason is required and is cleared when the task leaves Blocked. | Assigned, In Progress, On Hold, Ready for Testing, Testing, Completed, Cancelled |
| Ready for Testing | Handed back for verification. Notifies the creator and the reviewer. | Testing, In Progress, Reopened, On Hold, Blocked, Completed, Cancelled |
| Testing | Being verified. Records tested_by and tested_at. | Ready for Testing, In Progress, Reopened, On Hold, Blocked, Completed, Cancelled |
| Reopened | Rejected in verification, or reopened after closing. | Assigned, In Progress, On Hold, Blocked, Ready for Testing, Testing, Completed, Cancelled |
| Completed | Verified and closed. Sets 100 %, closed_by, closed_at and completed_at. Not possible with open dependencies. | Reopened, In Progress, Assigned, New |
| Cancelled | Stopped without completion. | Reopened, In Progress, Assigned, New |

| Action | Who |
|---|---|
| Move work along (In Progress, On Hold, Blocked, Ready for Testing …) | Owner, contributors, creator, reviewer, Team Lead of the task team, Management, Admin |
| Complete (verify and close) | Creator, reviewer, Management, Admin |
| Reopen a closed task | Creator, reviewer, Management, Admin |
| Cancel | As complete, plus the Team Lead of the task team |
| Name a reviewer | Creator, Team Lead of the task team, Management, Admin |

- **Reviewer** (`reviewer_id`) is optional and never the assignee. If the reviewer later becomes the owner, they can no longer sign off the task.
- **Open dependencies block Completed** (`409 TASK_HAS_OPEN_ITEMS`). Other moves are allowed. Completing a dependency never closes the task; the owner is asked to verify.
- **Blocked** needs `blocker_reason`, which is cleared when the task leaves Blocked.
- **Transfer or dependency?** Transfer (`/transfer`) hands over ownership of the whole task. A dependency asks another team for a part while ownership stays. Both can exist on one task, and several teams can work at the same time. Task ID and number never change.
- Dependency status: Assigned, Acknowledged, In Progress, Blocked, Completed, Cancelled. A Team Lead can acknowledge first and allocate someone later.
- **Claiming:** an employee can take an unassigned, open task of their own team. If several people claim at once, one succeeds and the others get `409 ALREADY_CLAIMED`.

The same rules are available as data at `GET /meta/task-lifecycle`.

## 7. Notifications and reminders

| Event key | Sent to |
|---|---|
| `task.assigned`, `task.transferred` | New owner and Team Lead; for a transfer the receiving Team Lead |
| `dependency.assigned`, `dependency.status` | Allocated employee and Team Lead; requester and creator |
| `task.verification` | Creator and reviewer |
| `task.comment`, `task.mention` | People on the task; mentioned people (one message, not both) |
| `task.overdue`, `task.blocked`, `task.escalated` | Owner, creator, Team Lead; for escalation the Team Lead, the assignee's manager and the project manager |
| `submission.missing`, `reminder` | The person reminded |

- `related_entity_type` / `related_entity_id` on a notification say what to open.
- The same reminder reaches a person **once per day**, whoever sends it. `POST /reminders` returns who was reminded and why others were skipped; `dry_run: true` previews.
- People on leave, exempt people, holidays and weekly days off (setting `calendar.weeklyOffDays`, default Saturday and Sunday) are respected.
- Scheduled reminders are off: `reminders.dailyUpdate`, `reminders.escalation` and `reminders.overdue`. A message about a manual step, such as an assignment, is always sent. The database had no leave data, so leave must be entered under `/calendar` to have an effect.
- In-app only for now: email needs SMTP settings, and WhatsApp needs phone numbers, which `employees` does not have.

## 8. Module configuration: what was decided

Requirement: evaluate configurable role-to-module permissions. Three options:

| Option | Assessment |
|---|---|
| Store all permissions in the database and edit them in the UI | Rejected for now. One wrong click could give an Employee user administration or lock everyone out, and the per-record rules live in code anyway |
| Menu configuration only, granting and hiding | Rejected. A shown module that the API refuses is confusing |
| **Hide modules per role, never grant** | **Implemented** |

`PUT /settings/modules.hiddenByRole` with `{ "value": { "EMPLOYEE": ["calls", "meetings"] } }` (Super Admin) removes modules from `/me/modules`. Dashboard and notifications always stay, and the Super Admin's own menu cannot be reduced. **Every operation is still checked by the API**, hidden or not.

## 9. Departments and master data

All teams belong to one department, **ERP** (confirmed 23 December 2026).

- `db/006_fix_dashboard_data.sql` reuses ERP or creates it, and moves every team and its members there on the first run. Team ids, team membership, Team Leads, tasks and history stay as they are.
- Later runs only fill in teams without a department, so a department an administrator chooses afterwards is kept.
- The previous departments are stored in the audit log under `DEPARTMENT_MAPPING_ERP`.
- No department is deleted. If one ends up without teams, the script lists it. An Admin can switch it off with `PATCH /departments/{id}` and `{ "is_active": false }`.
- Employees without a team are not changed. A Department Head without a team needs ERP as their department to see its teams.
- An Admin can choose another active department for any team. The Super Admin can change the default with `PUT /settings/org.defaultDepartmentId`.
- Filters: `/dashboards/department`, `/tasks`, `/teams` and `/employees` accept `department_id`. So does every report (§11).

`GET /reports/data-quality` (Management, Admin) or `db/diagnose_master_data.sql` (read-only) lists teams without department or Team Lead, employees without team, role or manager, tasks without team, client, due date or estimate, and more. Without these values:

- a team without a **department** is missing from department dashboards,
- a team without a **Team Lead** has nobody who is told about transfers and dependencies,
- an employee without a **reporting manager** is skipped in escalations,
- tasks without **estimates** show no remaining effort.

## 10. Known limits

- `GET /tasks/{id}/history` stays for existing screens; new screens should use `/timeline`.
- "Late" means submitted after midnight of the day (business time zone). There is no separate cut-off time.
- Leave and exemptions are recorded by the Team Lead, Management or an Administrator. There is no leave request or approval process.
- Task reports of a Team Lead cover the teams they lead. Counts per employee (workload, employee summary) may include tasks these people have in other teams. The numbers are right, but the lead cannot open a task outside their view.

## 11. Reports: filters, sorting, paging, export and drill-down

**Scope.** Management, Administrators and Super Admins see the organisation, a Department Head the department, Team Leads and Scrum Masters their teams. A filter can only narrow this. In `/reports/*` a `team_id` outside it gives 403; in all other cases a filter outside it gives no rows. Employees have no access to `/reports/*`; `/work-logs` and `/submissions/status` show them their own data.

| Report | Filters besides `team_id`, `department_id` and employee | `from` / `to` means |
|---|---|---|
| `/reports/tasks` | client, project, status, priority | `created` and `completed`: in the period. Open, blocked, overdue: now, for tasks created up to `to` |
| `/reports/employee-summary`, `/client-summary`, `/task-ageing` | client, project, status, priority; ageing: `min_age_days`, `max_age_days` | Day the task was created |
| `/reports/project-progress` | As above, and `project_status` | Day the task was created |
| `/reports/workload` | client, project, priority | Day the task was created |
| `/reports/effort` | client, project, status, priority, `bucket` | Tasks worked on in the period |
| `/reports/task-history` | client, project, status, priority | Time of the change |
| `/reports/dependencies` | client, project, priority, `status` (of the dependency) | Day it was raised |
| `/reports/blockers` | client, project, priority, `kind` | Since when it is blocked or open |
| `/reports/trends` | client, project, priority | The days shown, at most 366 |
| `/reports/daily-updates`, `/submissions`, `/submission-compliance` | client, project | The days shown; compliance at most 92 |
| `/work-logs`, `/work-logs/summary` | client, project, status, priority | Work date |
| `/submissions/status` | client, project, `status` (of the day) | The days shown, at most 92, or 3660 for one employee |

- **Employee** is `employee_id`; send this one. In reports about tasks `assigned_to` is the same filter under its earlier name and gives the identical result. If both are sent, `employee_id` is used. What it means depends on the report:

| Report | `employee_id` is | `assigned_to` |
|---|---|---|
| `/reports/tasks`, `/task-ageing`, `/client-summary`, `/project-progress`, `/client-standup` | The present owner of the task. Contributors, creator and reviewer do not count | Same |
| `/reports/employee-summary` | The person in the row; counts the tasks they own | Same |
| `/reports/workload` | The person in the row; the open tasks they own, and the hours they logged themselves in the last 7 days | Same |
| `/reports/effort` | The present owner of the task. The hours are those of everybody who worked on it | Same |
| `/reports/task-history` | The present owner of the task, not the person who made the change | Same |
| `/reports/dependencies` | The person the dependency is allocated to, not the owner of the main task | Same |
| `/reports/blockers` | The person it waits for: task owner, person a dependency is allocated to, or person an issue is assigned to | Same |
| `/reports/trends` | Tasks created and completed: tasks they own. Submissions, updates and hours: their own, on any task | Not available |
| `/reports/daily-updates`, `/submissions`, `/submission-compliance`, `/submissions/status`, `/submissions/missing` | The person who submits the daily report | Not available |
| `/work-logs`, `/work-logs/summary` | The person who logged the work, whoever owns the task | Not available |

  Lists differ: `GET /tasks` has only `assigned_to` (the present owner), and `GET /dependencies` has `allocated_employee_id`. The drill-down links already use the right name.
- **`status` and `priority`** accept several values separated by commas.
- **`/reports/client-summary`, `/project-progress` and `/data-quality`** need `report:org`.
- **Sorting:** `sort=<column>` and `order=asc|desc` (default `asc`). The allowed columns per report are in `openapi.json`; another one gives 422. All filtered rows are sorted first and then cut into pages. Empty values come last in both directions.
- **Paging:** `page` and `pageSize` (at most 200). `meta.total` counts all filtered rows and `totals` adds up all of them, not one page.
- **CSV:** `format=csv` with the same filters, sort and order returns every filtered row; `page` is ignored. It works for every report, and for `/work-logs`, `/work-logs/summary` (Hours Logged) and `/submissions/status` (Day-by-day Status).
- **Drill-down:** rows and `totals` have `drilldown` with a link per number, for example `"open": "/tasks?project_id=…&bucket=open"`. The link is relative to the base URL and already holds the filters and the scope. Add only `page`, `pageSize`, `sort` and `order`. The number of records it returns equals the count.
- Rows such as "Unassigned", "No project", "No client" and "No team" have links too. They use the `/tasks` filters `unassigned`, `no_project`, `no_client` and `no_team`.

**Estimated against actual.** `estimated_hours` and `actual_hours` are those of the whole task, `hours_in_period` the part logged between `from` and `to`. `forecast_variance_hours` is actual plus remaining minus estimated, over tasks with an estimate; above 0 means more than planned. Hours of deleted tasks are left out of all reports.

**Business day.** "Today", overdue and every day boundary follow `APP_TIMEZONE`, also inside the database.
