# TEMA NEXUS – backend corrections before Phase 1 approval

23 December 2026. Baseline: the version you deployed on the server earlier today.

**Status:** all six points are implemented. 223 of 223 automated tests pass on a test database. Nothing was run on the live server or the production database, and no Phase 2 integration was started.

**Three things to know before you deploy**

1. **One database script must run before the new code: `db/010_roles_calendar_corrections.sql`.** Without it the new version cannot read employees, so sign-in fails.
2. **Automatic messages about overdue tasks stop.** Until now they ran by themselves with no setting to control them. You asked for scheduled reminders to stay disabled, so they now have the setting `reminders.overdue`, which is off. Reminders sent by hand are not affected.
3. **Lovable has to change how it removes a role.** A role that is left out of the list is no longer removed; it must be named in `remove_role_ids`. Until the frontend does this, unticking Scrum Master leaves the role in place.

## 1. Task transfer security

| Before | Now |
|---|---|
| An Employee could name a person of another team in `POST /tasks/{id}/transfer` | Naming somebody else needs the permission `task:assign`. Otherwise `403 ASSIGNEE_OUT_OF_SCOPE`, and the task stays exactly as it was |

- Without `assigned_to` the task goes to the unassigned queue of the receiving team, and its Team Lead is notified. Employees and Scrum Masters can still do this with tasks they own or created.
- Team Leads, Management and Administrators can still name a member of the receiving team.
- Task id, number, creator, comments, work entries and earlier assignments stay. The transfer, the closed assignment and the audit entry are saved together.
- The task's `permissions` now include `can_transfer_to_employee` and `can_assign_others`, so the frontend knows when to show the person field.

## 2. Missing daily submissions

One calculation now decides who should submit. The missing list, the Scrum Master, department and Management dashboards, the reports, and manual and automatic reminders all use it.

| Situation | Result |
|---|---|
| Weekly day off or holiday | Nobody is missing. `/submissions/missing` is empty and names the holiday |
| Employee on leave | Not missing, listed under `on_leave`, not reminded |
| Employee exempt | Not missing, listed under `exempt`, not reminded (`EXEMPT`) |
| Work submitted on such a day anyway | Counts as submitted |

**Reminder exemptions did not exist on the server.** Your request calls them existing, but the backend never had them (item N4 in the Lovable file: `/reminder-exemptions` 404). They are now calendar entries: `POST /calendar` with `entry_type: "Exemption"`, `employee_id`, `date_from`, `date_to` and `title`. The people who may record leave may record them: the Team Lead for their own teams, Management and Administrators. Exemptions kept anywhere else must be entered once.

The weekly days off are one setting for all dates. Changing it also changes how past days are counted in the reports.

## 3. Multiple employee roles

- `PUT /employees/{id}/roles` adds the roles in `role_ids` and replaces the primary role. Every other role stays and is listed in `kept_roles`.
- A secondary role is removed only when it is named in `remove_role_ids`, by someone who may change roles. The Super Admin restrictions are unchanged.
- One person can be Team Lead and Scrum Master at the same time, also of different teams. The rights add up. `GET /auth/me` returns both `managed_team_ids` and `scrum_team_ids`.
- Roles have `is_primary`. The primary role is a label only. Until somebody changes it, the highest role counts as primary.
- The audit entry holds the roles and the primary role before and after, what was removed and what was kept.

**When you demote somebody**, check `kept_roles`. A Management role held as a secondary role stays, with its access, until it is named in `remove_role_ids`.

## 4. Administrative permissions

| Setting | Super Admin | Administrator | Others |
|---|:-:|:-:|:-:|
| Weekly days off, `calendar.weeklyOffDays` | ✓ | ✓ | – |
| Automatic reminders, `reminders.dailyUpdate`, `reminders.escalation`, `reminders.overdue` | ✓ | only if named | – |
| Who is named, `reminders.administrators` | ✓ | – | – |
| All other settings, audit trail | ✓ | – | – |

- A Super Admin names an Administrator with `PUT /settings/reminders.administrators` and `{ "value": ["<employee_id>"] }`. Only people with the role Administrator are accepted, and the right ends when they lose that role.
- `GET /settings` shows an Administrator only the settings in the first two rows, with `writable`.
- Every change is saved together with an audit entry that has the previous and the new value. If the audit entry cannot be written, the change is not saved.
- All three automatic reminders are off by default.

## 5. Dashboard counts

`GET /dashboards/team` returns `open_tasks` and `pending_verification_tasks` for each team, and the totals in `summary`. Pending verification means Ready for Testing or Testing. Only teams the signed-in person may see are included. Each number has a `drilldown` link that opens the same tasks. The Management and department dashboards have both counts too.

## 6. API compatibility

Paths, methods and existing response fields are unchanged; new fields were added. These behaviours changed on purpose:

| Call | Change |
|---|---|
| `POST /tasks/{id}/transfer` with another person, without `task:assign` | 403 instead of 200 |
| `PUT /employees/{id}/roles` | Secondary roles stay unless named in `remove_role_ids` |
| `GET /submissions/missing` | Empty on days off and holidays |
| `GET /settings`, and the settings module in `GET /me/modules` | Open to Administrators, limited to the settings above |

`openapi.json`, `API-ENDPOINTS.md`, `API-EXAMPLES.md`, `INTEGRATION.md` and `LOVABLE-INSTRUCTIONS.md` (steps 2 and 4) are updated.

## 7. Database and configuration changes

**Database: `db/010_roles_calendar_corrections.sql`.** It adds the column `employee_roles.is_primary` with an index, and allows the entry type `Exemption` in `work_calendar`. It changes and removes no existing row and can be run again. The version now on the server keeps working after it: all 207 tests of that version pass on a database with this script.

**Settings:** two new ones, `reminders.overdue` (off) and `reminders.administrators` (empty). They work without being created.

**`.env`, `web.config` and npm packages:** no change.

## 8. Deployment on the IIS server

1. **Back up the database.**
2. Run `db/010_roles_calendar_corrections.sql` as the owner of the tables or `postgres`. In DBeaver, execute it as a script (Alt+X).
3. Stop the application pool. Windows otherwise keeps a Prisma file locked.
4. Keep a copy of the present `src`, `prisma` and `scripts` folders in `D:\TMS\TASK_MGMT\Backend`.
5. Copy `src`, `prisma`, `scripts`, `db` and `docs` from the updated project folder. Leave `.env`, `web.config`, `uploads` and `node_modules` as they are.
6. In that folder:
   ```bat
   set PATH=C:\Program Files\nodejs_new;%PATH%
   npx prisma generate
   npm run db:check
   ```
   `db:check` must show `010 … done`. **Do not skip `prisma generate`:** the database model changed.
7. Start the application pool and open `/health`. It must answer `{"status":"ok","db":"up"}`.
8. Sign in as Super Admin and open `GET /settings`. `reminders.dailyUpdate`, `reminders.escalation` and `reminders.overdue` must show `"enabled": false`. If one was switched on earlier, switch it off.
9. Give Lovable the new `openapi.json` and steps 2 and 4 of `LOVABLE-INSTRUCTIONS.md`.

**Going back:** stop the pool, put the three saved folders back, run `npx prisma generate`, start the pool. Script 010 can stay. The old version treats an exemption like leave and ignores the primary role.

## 9. Checks on the live server, with ZZ-TEST records only

| Sign in as | Do | Expect |
|---|---|---|
| ZZ-TEST Employee | Transfer their own ZZ-TEST task to another team with `assigned_to` | 403 `ASSIGNEE_OUT_OF_SCOPE`, task unchanged |
| ZZ-TEST Employee | The same without `assigned_to` | 200, task unassigned in the other team, entry in the timeline |
| ZZ-TEST Team Lead | `GET /submissions/missing?date=` of a past weekly day off | `is_working_day: false`, empty list |
| ZZ-TEST Team Lead | Add an exemption for a ZZ-TEST employee today, then `POST /reminders` with `dry_run: true` for that person | Skipped with `EXEMPT`. Delete the exemption afterwards |
| ZZ-TEST Admin | Give a ZZ-TEST employee Team Lead and Scrum Master, then change only the primary role | The second role is still there, listed in `kept_roles` |
| ZZ-TEST Admin | `GET /settings` | Weekly days off writable, reminders not writable |
| ZZ-TEST Admin | `PUT /settings/reminders.dailyUpdate` | 403 |
| ZZ-TEST Scrum Master | `GET /dashboards/team` | Only their teams, with both counts |

Do not test by changing the weekly days off: that setting applies to everybody. To check only the right to save, send the present value again; this just adds an audit entry.

## 10. Tests

223 of 223 pass: the 207 of the last delivery and 16 new ones in `tests/phase1-corrections.test.js`. Seven earlier tests were adjusted because they described the old rules for transfers and Administrator settings. The full list is in `TEST-RESULTS.md`.

Not tested: a real IIS server, the Lovable frontend with this version, and your production data.

## 11. Still open, not part of this request

Two questions in the Lovable file are still waiting for your decision, and nothing was built for them: Q3 (permissions on dependencies) and Q4 (contributors in task lists).
