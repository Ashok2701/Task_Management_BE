# TEMA NEXUS – backend reporting changes before final UAT

23 December 2026. This version contains everything delivered before it, including the Phase 1 corrections.

**Status:** all six points are implemented. 276 of 276 automated tests pass on a test database with ZZ-TEST data. Nothing was run on the live server or the production database, and no Phase 2 integration was started.

**Before you deploy**

1. **Run `db/011_daily_reporting_required.sql` before the new code.** Without it the new version cannot read employees, so sign-in fails.
2. **The steps in section 8 work whether or not the previous version is already live.** If it is not, this version replaces it directly.
3. **`APP_TIMEZONE=Asia/Kolkata` must be in `.env`.** It now also decides what "today" and "overdue" mean inside the database. Until now this followed the clock of the database server.

## 1. Daily Work Reporting Required

A value per employee, `daily_reporting_required`. Nobody has one at first, so the role decides:

| Role | Default |
|---|---|
| Employee, Scrum Master, Team Lead, Department Head | Required |
| Management, Administrator, SuperAdmin | Optional |

- With several roles the highest decides. A Team Lead who is also in Management is optional.
- An Administrator or Super Admin sets `true`, `false`, or `null` (back to the rule of the role) with `PATCH /employees/{id}`. Management may edit employees, but gets 403 for this field. Every change is in the audit trail.
- One calculation is used by the missing list, day-by-day status, compliance, the dashboards, `POST /reminders` and the automatic reminders. It leaves out inactive accounts, people who do not have to report, weekly days off, holidays, leave and exemptions.
- People who do not have to report are listed separately as `not_required`, and skipped by reminders with `NOT_REQUIRED`. If they submit anyway, it is shown, but does not count in the compliance figures.
- **The value also applies to past days.** Setting somebody to optional removes their earlier missing days from the reports.

This settles R8 in the Lovable file: "Super Admin (test)" is no longer expected to submit.

## 2. Report filters

Department, team, employee, client, project, status, priority and dates are available on every report where they make sense. The table is in `INTEGRATION.md`, section 11. The signed-in person's scope is applied first, and a filter can only narrow it.

What the period means depends on the report: for example the day a task was created in ageing and workload, and the work date in effort. This is in the same table.

## 3. Sorting and paging

`sort` and `order` work on every report table, on `/work-logs/summary` and on `/submissions/status`. The server sorts all filtered rows and then cuts the page. The tests compare, for every report and every sortable column, all pages together with the complete list, and with the CSV file.

## 4. CSV exports

`format=csv` now also works for Hours Logged (`/work-logs/summary`), Day-by-day Status (`/submissions/status`) and the list of work entries (`/work-logs`). Filters, permissions, sorting and order are those of the screen, and the file holds every row.

The task history file used to stop at 5,000 rows. It is now complete.

## 5. Drill-down

Every count has a link to its records, in `drilldown`. That includes Unassigned, No project, No client, No team, dependency totals per team, blockers, missing days, hours, and all records of each data-quality check. The tests open every link as Management, Team Lead and Scrum Master, and compare the number of records with the count.

## 6. Regression check

| Correction | Result |
|---|---|
| Transfer: nobody can be named without `task:assign` | Passed |
| Secondary roles stay when the primary role changes | Passed |
| Administrators can change the weekly days off; reminders only when named | Passed |
| Scrum Workspace counts equal the task lists | Passed |
| Exemptions, leave, holidays, days off | Passed |
| Automatic reminders off by default | Passed |
| Estimated against actual hours, including forecast | Passed with seeded estimates |
| Role limits on every report, filter, export and link | Passed |

The Step 5 report still lists B3, B4, B5 and Q5 as open. The previous version fixed all four. Lovable probably tested before it was live, so please have them checked again after this deployment.

**Large data.** 50,000 tasks, 300,000 work entries, 310 employees, one year:

| Request | Time |
|---|---|
| Most reports, one page | Under 1 second |
| Daily updates sorted by hours, 90,000 rows | 1.3 seconds |
| All 300,000 work entries as CSV | 1.9 seconds |
| `/reports/submissions` over a whole year | 3.9 seconds |

Measured on the test machine; your server will differ. No extra index was needed.

## 7. Changes that existing screens may notice

Paths and existing fields are unchanged. These results changed on purpose:

| Where | Change |
|---|---|
| Missing list, compliance, dashboards | Management, Administrators and Super Admins are no longer expected |
| `GET /submissions/status` | Leaves out people who do not have to report, unless asked for |
| `/reports/effort` | Also accepts dates; it then lists the tasks worked on in the period |
| All hour totals | Hours of deleted tasks are left out everywhere |
| Overdue and "today" | Follow the business time zone |

**Database:** `db/011_daily_reporting_required.sql` adds one empty column to `employees`. It changes no row and can be run again. The previous version keeps working after it: all of its 223 tests pass on a database with this script.

**`.env`, `web.config` and npm packages:** no change, provided `APP_TIMEZONE` is set.

## 8. Deployment on the IIS server

1. **Back up the database.**
2. In `D:\TMS\TASK_MGMT\Backend`, check that `.env` contains `APP_TIMEZONE=Asia/Kolkata`.
3. Run `db/011_daily_reporting_required.sql` as the owner of the tables or `postgres`. In DBeaver, execute it as a script (Alt+X). Your check of 23 December showed 006 to 010 as done; on another database run the missing ones first.
4. Stop the application pool. Windows otherwise keeps a Prisma file locked.
5. Keep a copy of the present `src`, `prisma` and `scripts` folders.
6. Copy `src`, `prisma`, `scripts`, `db` and `docs` from the updated project folder. Leave `.env`, `web.config`, `uploads` and `node_modules` as they are.
7. In that folder:
   ```bat
   set PATH=C:\Program Files\nodejs_new;%PATH%
   npx prisma generate
   npm run db:check
   ```
   `db:check` must show `Time zone Asia/Kolkata`, and `done` for 007 to 011. **Do not skip `prisma generate`:** the database model changed.
8. Start the application pool and open `/health`. It must answer `{"status":"ok","db":"up"}`.
9. `/health` does not show which version runs. Sign in as Super Admin and open `GET /reports/data-quality/teams_without_lead`: a list means the new version is live, 404 `ROUTE_NOT_FOUND` means the old one still is.
10. Open `GET /settings`. `reminders.dailyUpdate`, `reminders.escalation` and `reminders.overdue` must show `"enabled": false`.
11. Give Lovable the new `openapi.json` and `LOVABLE-INSTRUCTIONS.md`: steps 1, 4 and 5 changed. If Lovable has not yet applied the Phase 1 corrections, also step 2.

**Going back:** stop the pool, put the three saved folders back, run `npx prisma generate`, start the pool. Script 011 can stay; older versions ignore the column.

## 9. Checks on the live server, with ZZ-TEST records only

| Sign in as | Do | Expect |
|---|---|---|
| ZZ-TEST Admin | `GET /submissions/missing?date=` of a past working day | No Management, Administrator or SuperAdmin account in `employees`, unless set to required |
| ZZ-TEST Admin | `PATCH /employees/{id}` of a ZZ-TEST employee with `daily_reporting_required: false` | 200, `daily_reporting.source` is `employee` |
| ZZ-TEST Team Lead | `POST /reminders` with `type: "daily_update"`, `dry_run: true`, for that employee | Skipped with `NOT_REQUIRED`. Then set the value back to `null` |
| ZZ-TEST Management | The same `PATCH` | 403 |
| ZZ-TEST Management | `/reports/tasks?group_by=assignee`, then the link of "Unassigned" | The same number of tasks as the count |
| ZZ-TEST Management | `/reports/dependencies`, then `drilldown.open` of a team | The same number of dependencies |
| ZZ-TEST Management | `/work-logs/summary` and `/submissions/status`, on screen and with `format=csv` | The same rows in the same order |
| ZZ-TEST Team Lead | Any report with the `team_id` of another team | 403 |
| ZZ-TEST Team Lead | Add an estimate to a ZZ-TEST task with hours, then `/reports/effort?group_by=task` | Estimated, actual, remaining and forecast agree with the task (R9) |

Always use `dry_run: true` for reminders, and do not change the weekly days off or holidays.

## 10. Tests

276 of 276 pass: the 223 of the last delivery and 53 new ones in `tests/reports-uat.test.js`. In `phase1-corrections` two expectations were adjusted to the new role defaults. The full list is in `TEST-RESULTS.md`.

Not tested: a real IIS server, your PostgreSQL server, the Lovable frontend with this version, and your production data.

## 11. Still open, not part of this request

Q3 (permissions on dependencies) and Q4 (contributors in task lists) in the Lovable file still wait for your decision. Nothing was built for them.
