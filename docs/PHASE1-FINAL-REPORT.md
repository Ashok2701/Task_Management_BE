# TEMA NEXUS – final checks before Phase 1 approval

25 December 2026. Baseline: Update 8 (V1, V2, V3, U1, U2), now on your server.

| Point | Status |
|---|---|
| 1. W1, request limits behind one office address | **Resolved** in this version. Limits now count per employee |
| 2. Concurrent users | **Tested** with 25, 50 and 100 people on a test system, no errors. Not tested on the IIS server |
| 3. W2, receiving Team Lead as reviewer | **Confirmed.** No change was needed; now covered by tests |
| 4. Last SuperAdmin | **Covered** by automated tests, never run on the live server |
| 5. Backup, restore, rollback | **Procedure rehearsed** on a test copy. Your production backup still has to be made and checked by you (section 5) |
| 6. Database migrations | **None remaining.** No change to `.env`, `web.config` or npm packages is needed |

298 of 298 automated tests pass, 7 of them new. No production data, setting or reminder was touched.

## 1. W1: request limits

**The problem.** All limits were counted per network address, so an office shared 500 calls and 20 sign-ins per 15 minutes. With these defaults, 5 of 25 people with correct passwords could not sign in at the same moment in our test. Raising `RATE_LIMIT_MAX` and `AUTH_RATE_LIMIT_MAX`, as you did, removes the block, but then the limits hardly protect any more, and one runaway browser can still use up the allowance of the whole office.

**Now:**

| What | Counted per | Limit in 15 minutes |
|---|---|---|
| Calls of a signed-in employee | Employee, from any address or device | 2000 (`USER_RATE_LIMIT_MAX`) |
| Calls without a valid sign-in | Address | `RATE_LIMIT_MAX` |
| Failed sign-ins and password changes | Account and address | `AUTH_RATE_LIMIT_MAX` |
| Failed sign-ins of all accounts together | Address | 300 (`AUTH_ADDRESS_RATE_LIMIT_MAX`) |
| Failed session renewals | Address | 1000 (`REFRESH_RATE_LIMIT_MAX`) |

- At the pace of the load test, one person makes about 400 calls in 15 minutes, a fifth of the limit.
- Somebody who mistypes the password only affects their own account. It is locked after 5 wrong passwords, as before.
- Successful sign-ins and renewals no longer use up anything.

**A second cause was found and fixed.** Checking a password is slow on purpose, and it held up the whole API. When many people signed in together, everybody waited until the last password was checked, including those already working. These checks now run beside the main program.

**Your `.env`:** the values you already set can stay. They now only apply to calls without a sign-in and to failed attempts per account. The two new settings do not have to be added.

## 2. Concurrent users

Everybody comes from one address, signs in at the same second, and then works normally: dashboards, task lists, work logs, comments, reports, submissions, with 2 to 6 seconds between steps. Database with 5,000 tasks and 30,000 work entries, ZZ-TEST data only.

| People | Everybody signed in after: Update 8 | Now | Sign-ins refused: Update 8 | Now |
|---|---|---|---|---|
| 25 | 6.6 s (default limits) | 3.1 s | 5 | 0 |
| 50 | 18.1 s (limits raised) | 5.7 s | 0 | 0 |
| 100 | 35.2 s (limits raised) | 11.1 s | 0 | 0 |

"Now" was measured with the default limits. After signing in, with this version:

| People | Duration | Calls | Typical answer | 95% within | Slowest | Errors |
|---|---|---|---|---|---|---|
| 25 | 1 min | 672 | 80 ms | 148 ms | 294 ms | 0 |
| 50 | 1 min | 1,354 | 81 ms | 183 ms | 476 ms | 0 |
| 100 | 2 min | 5,348 | 95 ms | 251 ms | 661 ms | 0 |

**No data was lost or doubled.** Tasks, work entries, hours, comments and submissions in the database equal exactly what was confirmed to the users, and all task numbers are different. In addition, at the same moment:

| Situation | Result |
|---|---|
| 14 people claim the same task | 1 gets it, 13 are refused |
| The same work entry is sent 10 times | Stored once |
| 5 hours are logged 10 times for one day | 4 accepted (20 h), the rest refused by the 24-hour rule |
| The same day is submitted 10 times | Stored once |

**What this proves, and what not.** It proves how the API behaves with many people at once: limits, locking and correctness. It ran on Linux with 4 processor cores, one API process as on your server, PostgreSQL 16 on the same machine and 1 ms added to each trip to the database in each direction. It does not prove the speed of your Windows server, IIS, network or production database. Fewer cores make simultaneous sign-ins slower.

**Short check on the server,** from the office network: let 5 to 10 people sign in to ZZ-TEST accounts at the same moment and work for five minutes. Nobody should see "Too many requests". Ask your administrator as well whether *Dynamic IP Restrictions* is switched on for the IIS site. It is an IIS feature that limits calls per address before they reach the API.

The test can be repeated with `tests/load/concurrent-users.js`. It refuses any database whose name does not end in `_test`.

## 3. W2: receiving Team Lead

Confirmed. After a transfer, the Team Lead of the receiving team can enter themselves as reviewer, then verify and close the task:

1. Edit the task and choose themselves as reviewer (`PATCH /tasks/{id}` with `reviewer_id`).
2. The employee moves it to Ready for Testing. The lead gets a notification.
3. The lead moves it to Testing and to Completed, or back.

Until they are reviewer, "Completed" gives 403, as Lovable saw. This is the approved rule: only the creator, the reviewer, Management and Administrators close a task.

| Limit | Result |
|---|---|
| The assigned employee, the lead of the giving team or somebody from another team makes themselves reviewer | Refused |
| The lead does the work themselves | Cannot be the reviewer who signs it off |
| Dependencies are still open | 409 `TASK_HAS_OPEN_ITEMS`, also for the reviewer |
| Creator, task number, comments and history | Unchanged by the transfer |

Tests: `tests/transfer-review.test.js`, 4 of 4 pass.

## 4. Last SuperAdmin

Tests in `tests/phase1-uat.test.js`, on a test database only:

| Test | What it does | Result |
|---|---|---|
| The last Super Admin cannot be removed, by others or by themselves | Management and an Administrator try to take the role away, deactivate and delete: 403 each time. The Super Admin tries the same on themselves: 400 each time | ✓ passed |
| Two Super Admins acting on each other at the same moment leave one | Both take the role from, deactivate or delete each other at the same instant, 4 rounds each, 12 in all. Exactly one active Super Admin remains every time. The rule itself is also called directly and answers 409 `LAST_SUPER_ADMIN` in all three cases | ✓ passed |

To repeat: `npx jest tests/phase1-uat.test.js -t "Super Admin" --verbose`, on a development computer with a local PostgreSQL (README §10).

## 5. Backup, restore and rollback

The commands for your server are in `DEPLOYMENT.md`, section 8. They were rehearsed on a test copy with 5,030 tasks and 30,094 updates, using an ordinary database account:

| Step | Result |
|---|---|
| Back up the schema `tema_nexus` | 39 tables |
| Restore into a separate database | Every table, sequence, index, constraint and trigger identical |
| Damage the data on purpose (comments deleted, titles overwritten, a column added), then roll back | Damage detected; after the rollback identical to the backup |
| Start this version on the restored database | Health, sign-in and list work; a new task gets the next number |
| Data entered before the rollback | Still there, in a schema set aside |

**What I cannot confirm from here:** whether a production backup exists and can be restored. Please do 8a and 8b once and fill in:

| | Date | By | Result |
|---|---|---|---|
| Backup made (8a), including `uploads` and `.env` | | | |
| Restored into `restore_check` and compared (8b) | | | |
| Daily backup set up, stored on another machine | | | |

**Rollback:** if this version causes trouble, only the `src` folder goes back (8c), without loss of data. The database is rolled back only if data is damaged (8d).

## 6. Deployment

**Database migrations: none remaining.** `001` and `006` to `011` are done on your server. `002` to `005` are for test data and are not needed. **Never run `reset_to_base_data.sql` on the live database again:** it deletes all data. `verify_backup.sql` only reads.

1. In `D:\TMS\TASK_MGMT\Backend`, run `npm run db:check` with the new Node first in the path (`DEPLOYMENT.md`, section 7). `007` to `011` must say "done".
2. Copy `db` from the updated project folder to the server. It contains the new `verify_backup.sql`.
3. Stop the application pool.
4. Back up (`DEPLOYMENT.md`, 8a), and keep a copy of the present `src` folder.
5. Look at `RATE_LIMIT_MAX` and `AUTH_RATE_LIMIT_MAX` in `.env`. Both must be plain numbers above 0. If they are 10000 and 100, leave them. Change nothing else.
6. Copy `src` and `docs`. Leave `.env`, `web.config`, `uploads` and `node_modules` as they are. `npm ci` and `npx prisma generate` are not needed.
7. Start the pool and open `/health`. It must answer `{"status":"ok","db":"up"}`.
8. Check that the new version runs: sign in to the app, open the browser's developer tools (F12), Network, and choose any call to `/api/v1/`. The answer header `RateLimit-Policy` must be `2000;w=900`. If it shows your `RATE_LIMIT_MAX` instead, the old `src` is still running.
9. Check the value from your `.env`: open `/api/v1/auth/me` directly in the browser. It answers 401, and its `RateLimit-Policy` shows your `RATE_LIMIT_MAX`, for example `10000;w=900`.
10. Open `GET /settings`. `reminders.dailyUpdate`, `reminders.escalation` and `reminders.overdue` must show `"enabled": false`.
11. Do the short check in section 2 with ZZ-TEST accounts.

**Lovable has nothing to change.** Addresses, fields and error codes are the same. `openapi.json` only has new texts for sign-in and session renewal.

## 7. Left as it is

- **W3:** an employee of another team gets 404 instead of 403 for a dependency that is not theirs. The access is refused either way.
- **W4:** printing covers the rows on screen. Export CSV holds all rows.
- **U3:** exemptions are set per person, as you accepted for Phase 1.
- Automatic reminders stay off. Nothing from Phase 2 was started.
