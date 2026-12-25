# Instructions for Lovable

Paste one step at a time into Lovable, together with `openapi.json`. Finish and check a step before starting the next.

## Step 0 – Ground rules (send with every step)

```
Use the existing TEMA NEXUS REST API described in openapi.json. Do not invent endpoints, fields or mock data.
- Base URL comes from VITE_API_URL (ends with /api/v1). Send Authorization: Bearer <accessToken>.
- Keep the access token in memory. On 401 TOKEN_EXPIRED call POST /auth/refresh once and repeat the request. Refresh
  tokens work only once, so never run two refreshes at the same time. If the refresh answers 429, keep the session, wait
  the seconds given in the Retry-After header and try again. Sign out only when the refresh answers 401.
- New task form: offer only the teams in task_create_team_ids from GET /auth/me (null means every team). Without the
  task:assign permission the assignee is the signed-in person, or empty for the team's queue.
- Without task:assign, offer no other owner on an existing task either, and only people of the own team as contributors.
  Work for another team is a transfer with a reason, or a dependency.
- Single records are { data }, lists are { data, meta: { page, pageSize, total, totalPages } }. Always page and filter
  on the server.
- Errors are { error: { code, message, details, requestId } }. Show error.message. For 422 show details[].message at
  the field named in details[].path. Treat 404 as "not found or no access".
- Send enum identifiers (In_Progress). Take labels from GET /meta/enums.
- Build the menu from GET /me/modules, and show a create, edit or delete button only if it is in that module's actions.
- On tasks, show buttons only from task.permissions, and fill the status dropdown only from
  permissions.allowed_transitions (ask for a reason when requires_reason is true).
- After every change, reload the affected queries. Disable the submit button while a request is running.
```

## Step 1 – My day (work logs and daily submission)

```
Page "My day" with a date picker (not in the future).
- Load GET /submissions/day?date=YYYY-MM-DD. Show status, total_hours, the submission's six text sections and one row
  per entry: task (search GET /tasks?view=assigned&bucket=open&q=), update_text, hours_spent, progress_percentage,
  blockers, next_action.
- Save with POST /submissions: submission_date, the text sections (at least one is required) and task_updates with ALL
  rows shown. Send task_update_id for rows that were loaded, and a new UUID in client_entry_id for each new row, created
  when the row is added, not when saving. A row that is left out is removed from the day.
- Rows whose submission_id is null were logged on the task page; mark them "from task". Remove such a row with
  DELETE /tasks/{task_id}/updates/{task_update_id}.
- Show 409 DAILY_HOURS_EXCEEDED next to the total.
Team view (roles with submission:review): GET /submissions/status?from&to&team_id with coloured status chips and
meta.counts as filter tabs. Hours: GET /work-logs/summary?group_by=employee|task|client|project|date.
The status NotRequired means this person does not have to report daily: show a neutral chip, never as missing. These
people are now in the list with every filter; do not hide them.
Pending and InProgress exist only for today, Missing only for past days. Show the first two as "Pending today", never as
missing or in red.
On a work entry: "Correct" is PATCH /tasks/{id}/updates/{updateId} with correction_reason; "History" is GET …/history.
```

## Step 2 – Task page: timeline, comments, transfer, dependencies

```
- Activity tab: GET /tasks/{id}/timeline?order=desc&page=. Show title, actor, at and text; choose an icon by type.
  Filter chips use types=comment,work_log,… with the numbers in meta.counts. Do not use /history or /status-history.
- Comments: GET and POST /tasks/{id}/comments, replies with parent_comment_id (one level). "@" opens
  GET /tasks/{id}/mentionable?q=; send the chosen ids in mentions. Show is_edited and is_deleted. Use each comment's
  permissions.can_edit and can_delete.
- Files: POST /attachments/task/{id} as multipart field "files" (at most 5 files). Download with the
  Authorization header and save the blob.
- "Transfer to another team" (can_transfer): team, reason (required), and only if permissions.can_transfer_to_employee
  an optional new owner from that team. Otherwise send no assigned_to: the task goes to that team's queue. Checkbox
  keep_previous_owner. If the response has still_visible=false, go back to the list.
- "Ask another team for help" (can_raise_dependency): POST /tasks/{id}/dependencies with dependency_team_id,
  dependency_description, reason, due_date. Explain in the dialog: transfer gives the task away, a dependency does not.
- People box: participants.teams and participants.employees with their roles.
- Status button: POST /tasks/{id}/status. When permissions.blocking_dependencies > 0 say that Completed is not
  possible until these are closed. Owners who cannot close see "Hand back for verification" (Ready_for_Testing).
- Reviewer field when can_set_reviewer: PATCH /tasks/{id} { reviewer_id }.
```

## Step 3 – Queues

```
Page "My queues": tabs from GET /queues (label and count). Each tab loads the url given in that queue, with page,
pageSize, sort and include_permissions=true for /tasks urls. Do not calculate counts in the frontend.
"Claim" button when permissions.can_claim: POST /tasks/{id}/claim. On 409 ALREADY_CLAIMED show the message and reload.
Team Leads allocate dependencies with POST /dependencies/{id}/accept { allocated_employee_id } and can first
acknowledge with POST /dependencies/{id}/status { "status": "Acknowledged" }.
```

## Step 4 – Scrum Master, reminders, leave

```
- Roles of an employee: show every entry of roles and mark the one with is_primary. Changing the primary role sends
  PUT /employees/{id}/roles { role_ids: [new primary role id], primary_role_id }. All other roles stay. Adding a role
  sends it in role_ids together with the current primary role id. Removing a secondary role needs its own button with a
  confirmation and sends its id in remove_role_ids: leaving a role out of role_ids no longer removes it. This also
  applies to the Scrum Master teams dialog. Removing the Scrum Master role also removes the person's Scrum Master teams:
  say so in the confirmation. 400 ROLE_REQUIRED and 409 LAST_SUPER_ADMIN: show the message, nothing was changed. Afterwards show kept_roles as "Still has: ...".
- One person can be Team Lead and Scrum Master. Use managed_team_ids and scrum_team_ids from GET /auth/me, not role.
- Employees page (Management, Admin): when the employee has the role "Scrum Master", show a team picker:
  GET and PUT /employees/{id}/scrum-teams { team_ids }.
- Team form (Admin): department dropdown from GET /departments, preselect the row with is_default=true (ERP), and let
  the Admin choose another one. Never hard-code a department name or id.
- Scrum Master dashboard: GET /dashboards/team, GET /submissions/missing, GET /reports/blockers. All read-only.
  Open and Pending verification come from open_tasks and pending_verification_tasks per team, and from summary for the
  total. Remove the extra GET /tasks requests that counted them; use the drilldown links when a number is clicked.
- Missing list: show data.employees as it is. When is_working_day is false it is empty; show holiday or "Day off".
  For today the list holds people who are still pending: title it "Pending today" and use pending_count. For a past day
  title it "Missing" and use missing_count. On dashboards show daily_submissions_today.pending as "Pending today";
  daily_submissions_today.missing is always 0 for today.
  Show on_leave, exempt and not_required as separate small lists. Never work out in the frontend who should have
  submitted.
- Employee form: field "Daily Work Reporting Required" with three choices: "By role (required)" or "By role (optional)"
  from daily_reporting.role_default, "Required", "Optional". Send daily_reporting_required as null, true or false, and
  only when the user changed it. Editable only if the employees module has the action manage_daily_reporting
  (Administrator, Super Admin); read-only for everyone else. The present choice is daily_reporting.setting (null = by
  role). In the employee list show daily_reporting_required.
- Reminder dialog: choose type (daily_update, overdue_tasks, blocked_tasks, pending_verification, open_dependencies,
  custom) and team or people. First POST /reminders with dry_run=true and show who will and will not be reminded and
  why (reasons include EXEMPT and NOT_REQUIRED); then send the same body without dry_run. On one task use type "task" with task_id.
- "Escalate" on a task when can_escalate: POST /tasks/{id}/escalate { reason }.
- Leave & holidays page: GET /calendar?from&to, POST /calendar, DELETE /calendar/{id}. Only Management and Admin
  may add a Holiday. entry_type "Exemption" with employee_id, date_from, date_to and title (the reason) excuses one
  person from daily submissions and reminders; offer it when the calendar module has manage_exemptions. Remove any
  exemption list kept in the frontend.
- Settings page: show it when the settings module is in GET /me/modules (now also for Administrators). Show exactly the
  entries of GET /settings and make a field read-only when writable is false. New: reminders.overdue { enabled }, and
  reminders.administrators, a list of Administrators picked by a Super Admin. Keep all three reminders switched off
  unless the user changes them, and ask for confirmation before switching one on.
```

## Step 5 – Reports

```
Pages for GET /reports/tasks, /dependencies, /submissions, /daily-updates, /employee-summary, /task-history, /trends,
/workload, /task-ageing, /blockers, /submission-compliance and /effort, and for Management and Admin /client-summary,
/project-progress and /data-quality. Also "Hours logged" (GET /work-logs/summary) and "Day-by-day status"
(GET /submissions/status).

- The server now filters, sorts, pages, exports and drills down. Remove the frontend versions: sorting only the page
  shown, building CSV files from all pages, and hiding filters that were missing.
- Filters: offer exactly the query parameters openapi.json lists for that report: department, team, employee, client,
  project, status, priority, from and to. Send ids. The employee filter is always employee_id. Never send assigned_to to
  a report: it is an older name for the same filter. Take the label or help text from the parameter's description:
  "Task owner" on /tasks, /task-ageing, /effort, /task-history, /client-summary, /project-progress, /client-standup;
  "Employee" on /employee-summary, /workload, /trends; "Allocated to" on /dependencies; "Waiting on" on /blockers;
  "Submitted by" on /submissions, /daily-updates, /submission-compliance, /submissions/status; "Logged by" on /work-logs.
  Only the task list GET /tasks uses assigned_to, and GET /dependencies uses allocated_employee_id. Several values of status or priority are separated by commas.
  Filling the team list: GET /teams?department_id=. A 403 on team_id means the person may not see that team.
- Sorting: clicking a column header sends sort=<column> and order=asc|desc and goes back to page 1. Make a header
  clickable only if its column is in the enum of the sort parameter in openapi.json.
- Paging: always send page and pageSize. Rows are in data.rows (GET /submissions/status and /work-logs: data), paging
  in meta. Show totals from data.totals, data.total_hours or meta. Never add up the rows of a page.
- "Export CSV" repeats the same request, with the same filters, sort and order, without page, plus format=csv. Send the
  Authorization header and save the response as a file. This now also works for /work-logs/summary and
  /submissions/status.
- Drill-down: when a row or data.totals has drilldown.<column>, make that number a link to a list page that loads this
  URL (relative to the API base URL). Keep all its parameters and add only page, pageSize, sort and order. Do not build
  these links yourself. This includes "Unassigned", "No project", "No client" and all dependency totals.
  The path tells which list to show: /tasks, /dependencies, /work-logs, /submissions, /submissions/status or a report.
- Data quality: a row's drilldown.count opens GET /reports/data-quality/{key}, with paging.
- Effort: show estimated_hours, actual_hours, remaining_hours and forecast_variance_hours. With from and to also show
  hours_in_period, labelled "Logged in this period", because the other columns cover the whole task.
- Compliance and Submission days: show pending_today as its own column "Pending today", next to missing or days_missing.
  Both have a drilldown link whose list has exactly that number of days.
- Compliance lists only people who must report daily. Never filter Administrators out in the frontend.
- Completion date is completed_at on tasks. Keep the existing dashboards and their drilldown links.
```
