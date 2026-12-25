# TEMA NEXUS – last backend corrections before Phase 1 UAT

23 December 2026. Baseline: the reporting version now on your server (scripts 007 to 011 done).

**Status:** V1, V2 and V3 are resolved. Of the three earlier defects you asked about, **two were still open and one was only partly protected**; all three are now fixed and have regression tests. 291 of 291 automated tests pass on a test database with ZZ-TEST data. Nothing was run on the live server or the production database.

**This time there is no database script,** no change to `.env`, `web.config` or npm packages, and `npx prisma generate` is not needed.

## 1. V1: missing count and its records

The count left today out, but the link behind it asked for today's open day too. Both now use the same statuses:

| Status | When | Counted in |
|---|---|---|
| Pending | Today, nothing yet | `pending_today` |
| InProgress | Today, work logged but not submitted | `pending_today` |
| Missing | A past working day that was not submitted, with or without work logged | `missing`, `days_missing` |

- Compliance and Submission days have a new column `pending_today` with its own link.
- `GET /submissions/missing` has `missing_count` and `pending_count`. `employees` still holds everybody who has not submitted, each with a status, and `count` is still their number.
- `daily_submissions_today` on the dashboards has `pending`. Its `missing` is now 0, because today cannot be missing yet.
- Days to come are neither pending nor missing.
- The link behind missing days also works for a report longer than 92 days. Before, it was refused.

**Submission cut-off:** the system has no setting for one, and none was added because that would be new functionality. A day can be submitted in time until midnight in the business time zone (`APP_TIMEZONE`, Asia/Kolkata). The time 18:00 in the reminder setting only says when a reminder would go out. This is tested one minute before and one minute after midnight in India.

## 2. V2: people who do not have to report

- `GET /submissions/status` and its CSV file now always include them as `NotRequired`. The result is the same with a team, department or employee filter, or none, and within what the signed-in person may see.
- They stay out of missing and pending counts, expected days, the compliance percentage and reminders.
- In `/reports/submissions`, days somebody submitted voluntarily were still counted as expected. They no longer are.

## 3. V3: `employee_id` and `assigned_to`

In reports they are the same filter. `assigned_to` is the earlier name, exists only on reports about tasks, and gives the identical result. If both are sent, `employee_id` is used. The frontend is right to send `employee_id`.

What differs is whom the filter means in each report:

| Report | `employee_id` means |
|---|---|
| Task summary, ageing, client summary, project progress, client standup | The present owner of the task |
| Employee tasks, workload | The person in the row, with the tasks they own |
| Effort | The present owner; the hours are those of everybody on the task |
| Task history | The present owner, not the person who made the change |
| Dependencies | The person the dependency is allocated to |
| Blockers | The person it waits for |
| Trend | Tasks: owned by this person. Submissions, updates and hours: their own |
| Daily updates, submission days, compliance, day-by-day status | The person who submits the report |
| Work entries, Hours logged | The person who logged the work |

These texts are now on both parameters of every report in `openapi.json`, and in `INTEGRATION.md` section 11 and `LOVABLE-INSTRUCTIONS.md` step 5.

## 4. Earlier defects

| Defect | Before this version | Now |
|---|---|---|
| Empty roles (U1) | Open. `role_ids: []` with a secondary role in `remove_role_ids` left the employee without any role | Empty `role_ids` keep the primary role. Removing every role gives 400 `ROLE_REQUIRED` and changes nothing |
| Last SuperAdmin | Partly protected: nobody could remove, deactivate or delete themselves. Two Super Admins acting on each other at the same moment were not covered | One active Super Admin with a login always remains, otherwise 409 `LAST_SUPER_ADMIN`. Covers changing roles, deactivating and deleting |
| Scrum Master teams (U2) | Open. The teams stayed stored and came back with the role | They are removed together with the role and named in the audit trail |

Teams stored by an earlier removal are not cleaned up, because that would change existing records. If you see any in the Scrum Master teams dialog, save it with no teams selected.

U3 (exemptions for a whole team or role) is not a defect and was not requested, so nothing was built.

## 5. What existing screens may notice

- The day-by-day status has more rows, those with `NotRequired`.
- A past day with work logged but not submitted now says Missing instead of InProgress. The logged hours are still in the row.
- A dashboard tile that shows `daily_submissions_today.missing` shows 0 until Lovable uses `pending`.

## 6. Deployment on the IIS server

1. Back up the database. This version does not change its structure, but keep the habit.
2. Stop the application pool.
3. In `D:\TMS\TASK_MGMT\Backend`, keep a copy of the present `src` folder.
4. Copy `src` and `docs` from the updated project folder. Leave `.env`, `web.config`, `uploads` and `node_modules` as they are.
5. Start the pool and open `/health`. It must answer `{"status":"ok","db":"up"}`.
6. Check that the new version runs: sign in as Super Admin and open `GET /submissions/missing`. The answer must contain `pending_count`.
7. Open `GET /settings`. `reminders.dailyUpdate`, `reminders.escalation` and `reminders.overdue` must show `"enabled": false`.
8. Give Lovable the new `openapi.json` and steps 1, 4 and 5 of `LOVABLE-INSTRUCTIONS.md`.

If a server does not yet have the reporting version, follow `REPORTING-UAT-REPORT.md` section 8 instead, with these files.

**Going back:** stop the pool, put the saved `src` back, start the pool.

## 7. Checks on the live server, with ZZ-TEST records only

| Sign in as | Do | Expect |
|---|---|---|
| ZZ-TEST Team Lead | Compliance up to and including today, then open the links of `missing` and `pending_today` | Each list has exactly the number shown |
| ZZ-TEST Admin | Set ZZ-TEST Employee A2 to Optional, then day-by-day status with the team filter and with the employee filter | `NotRequired` for A2 both times. Set A2 back to By role |
| ZZ-TEST Admin | `PUT /employees/{id}/roles` for ZZ-TEST Lead B with `role_ids: []` and the Scrum Master role in `remove_role_ids` | 200, still Team Lead, Scrum Master teams empty |
| ZZ-TEST Admin | The same with the Team Lead role in `remove_role_ids` | 400 `ROLE_REQUIRED`, still Team Lead. Then give Lead B the Scrum Master role and teams back |

Do not try the last SuperAdmin rule on the live server; the automated tests cover it. Use only `dry_run: true` for reminders.

## 8. Tests

291 of 291 pass: the 276 of the last delivery and 15 new ones in `tests/phase1-uat.test.js`. Five earlier expectations were adjusted to the new rules. The full list is in `TEST-RESULTS.md`.

Not tested: a real IIS server, the Lovable frontend with this version, and your production data.
