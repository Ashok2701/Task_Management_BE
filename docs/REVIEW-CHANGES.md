# Review feedback changes (December 2026)

What changed in the backend after the TEMA NEXUS review, and what the frontend needs to call.

## 1. Data fixes (run once, in this order)

| Step | File | What it does |
|---|---|---|
| 1 | `db/diagnose_dashboard_data.sql` | Read only. Shows teams without a department, closed tasks without `closed_at`, and activity per day for the last 30 days. |
| 2 | `db/006_fix_dashboard_data.sql` | Puts every team in the ERP department, fills `closed_at` / `closed_by` on completed imported tasks, and adds one progress update per imported sheet row. Safe to re-run. |
| 3 | `db/007_task_planning.sql` | Adds the new `task_planning` table (estimate, remaining hours, expected completion date, next action). Additive only. |

Why the dashboards were wrong:

- **Department dashboard showed 0 Full Stack tasks.** `db/002_roles_and_teams.sql` and the standup import created the X3, Mobile, Full Stack and QA teams with no `department_id`. A department only "owns" teams whose `department_id` points to it, so the department had no teams. The Full Stack team itself had all ~490 imported tasks.
- **Completion trends were empty.** The import marked finished sheet rows `Completed` but only set `actual_completion_date`. Completion reports count by `closed_at`, which was empty for all ~1,740 imported completions.
- **Daily reporting / update trends were empty.** The import created daily submissions but no task updates, and the database trigger stamped every imported task's status history with the import day.

`scripts/import-standup.js` now sets `closed_at` / `closed_by`, keeps the sheet date on the status history, and writes each sheet row as the task's update, so a fresh import doesn't need step 2 (except the departments).

Reports now also fall back to `actual_completion_date` when `closed_at` is empty.

## 2. New and changed endpoints

### Clickable dashboard counts
Every row of `/dashboards/management`, `/dashboards/team` and `/dashboards/department` now has:

```json
"task_filter": { "team_id": "…" },
"drilldown": { "total_tasks": "/tasks?team_id=…&bucket=all", "overdue_tasks": "/tasks?team_id=…&bucket=overdue", … }
```

Open the `drilldown` URL (prefixed with `/api/v1`) when a count is clicked. `GET /tasks` has new filters:

| Param | Values |
|---|---|
| `bucket` | `all`, `open`, `completed`, `in_progress`, `new`, `on_hold`, `blocked`, `overdue` – the same definitions the dashboard counts use |
| `department_id` | tasks of teams in that department |
| `no_team`, `no_client` | `true` for tasks without a team or client |

### Department dashboard
`GET /dashboards/department[?department_id=]` – departments with their teams, totals and drill-downs. Management/Admin also get `teams_without_department`, so an unmapped team is visible instead of silently missing. Department Heads see their own department. `/me/modules` now points Department Heads here.

### Client-wise daily standup summary
`GET /reports/client-standup?date=YYYY-MM-DD[&client_id=][&team_id=]` – one block per client: counts (worked on that day, completed that day, open, in progress, blocked, overdue, due in the next 7 days), who worked on it, each task worked on with that day's update text, hours, expected completion date and next action, and the blockers. Team Leads get their teams only.

### Estimated remaining effort per employee
- `PUT /tasks/{id}/planning` `{ estimated_hours, remaining_hours, expected_completion_date, next_action }` – editors and assignees. The same fields are accepted on `POST /tasks`, `PATCH /tasks/{id}`, `POST /tasks/{id}/updates` and in each `task_updates[]` item of `POST /submissions`.
- `/dashboards/team` employee rows now include `open_tasks`, `remaining_effort_hours`, `remaining_effort_days` (8 h days), `estimated_open_tasks`, `unestimated_open_tasks`, `next_expected_completion` and `hours_logged_last_7_days`.
- `GET /reports/workload[?team_id=][&format=csv]` – the same per employee, sorted by remaining effort.

Remaining effort per task = the `remaining_hours` last reported, otherwise `estimated_hours × (100 − % complete)`. Tasks with neither are counted in `unestimated_open_tasks`. The imported sheet has no estimates, so these numbers start at 0 until people enter them.

### Latest update and overdue duration on tasks
Each task in `GET /tasks` and `GET /tasks/{id}` now has `latest_update` (text, %, hours, who, when), `overdue_days`, `days_since_last_update`, `planning` and `expected_completion_date` (reported date, else due date).

### Daily work updates for standups
`GET /reports/daily-updates` rows now also have `hours_logged`, `tasks_updated`, `next_planned_activities` (plan for tomorrow, then each open task's next action), `blocked_tasks` (with reasons) and `open_tasks_outlook` (open tasks with expected completion date, remaining hours, overdue days and next action).

### Activity trends
`GET /reports/trends[?from=&to=][&team_id=]` – one row per day (default: last 30 days) with `tasks_created`, `tasks_completed`, `daily_submissions`, `task_updates` and `hours_logged`, plus totals and `last_activity_date`. Use this for the "recent completion" and "daily reporting" charts. When the range has no activity, `last_activity_date` tells the UI when the last activity was.

## 3. Known data effect

The standup sheet was imported as one task per row, so a piece of work reported on 10 days became 10 tasks. Rows still "In Progress" on their last day stay open, which makes open and overdue counts high (about 720 open tasks across clients). Closing or merging those is a separate clean-up.
