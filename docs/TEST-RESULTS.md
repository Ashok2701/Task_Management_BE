# Automated test results

Run on 25 December 2026 with Node 22 and PostgreSQL 16, on a test database built from the reference schema plus `db/001`, `007`, `008`, `010` and `011`. The production database was not used.

**298 of 298 tests passed, 0 failed.** 123 existed before and still pass, with the role names updated; 175 are new (`transfer-review`, `phase1-uat`, `reports-uat`, `phase1-corrections`, `departments`, `reset`, `roles-teams`, `start`, `task-scope`, `worklogs`, `ownership` and `oversight`).

Also checked:

- 25, 50 and 100 people at the same time from one address (`tests/load/concurrent-users.js`): results in `PHASE1-FINAL-REPORT.md`, section 2.
- Backup, restore and rollback on a test copy, compared with `db/verify_backup.sql`: section 5 of the same report.
- The new tests of `phase1-uat` against the version before: they fail there for V1, V2, V3 and the role defects, so they do detect them.
- `011` on a copy with data: it runs twice without error, changes no value, and the previous version passes all of its 223 tests on a database with it. So it can run before the new code.
- The complete suite once more with `APP_TIMEZONE=Asia/Kolkata`: 296 of 298. The other two simulate the evening as 23:59 UTC, which is already the next day in India. This is the way the tests are written, not a fault in the API; reminders in Indian time are covered by `reports-uat`, and the change of day by `phase1-uat`.
- Large data (previous delivery, not repeated): 50,000 tasks, 300,000 work entries, 310 employees. Every report, export and list answered; the times are in `REPORTING-UAT-REPORT.md`, section 6.
- `010` on a copy that already had `001` to `009`: it runs twice without error, `009` can be run again after it, and the Prisma schema matches the result exactly.
- The version deployed before these corrections, on a database with `010`: all of its 207 tests pass, so the script can run before the new code.
- Start under IIS, simulated on Linux: iisnode's own launcher script with Node 24, started from `src` on a socket instead of a port. The API started, answered `/health` and wrote its logs. Not tested on a real IIS server.
- Roles and teams (`009`) on a copy in the state your reset left: both the old and the new API version give the two Super Admin logins full access afterwards, and loading employees and the sheet fills all five teams (Functional: 2 people, 32 tasks).
- Clean start on a copy filled with your standup sheet (2,461 tasks, 41 employees): the backup restores, the preview changes nothing, and the reset leaves only the basic data, also when `007` and `008` run after it. Loading the sheet again gives the same 2,461 tasks, numbered from 1.
- ERP change on a production-like copy (the reference schema, `001`, `002`, `003`, 2,400 imported tasks, and teams mapped to Engineering by the earlier `006`): all four teams moved to ERP. Tasks and existing status history were unchanged, and running `006` twice more after `007` and `008` changed nothing further.
- On that copy, every GET endpoint was called as seven roles (539 calls): no server errors. All 30 department dashboard counts equal the task list behind them. The task report per team adds up to the ERP total.
- `001`, `002`, `006`, `007`, `008` run in this order on an empty copy of the schema, and `008` runs twice without error.
- The Prisma schema matches the resulting database exactly (empty difference).
- `db/diagnose_master_data.sql` runs.
- The OpenAPI document is valid, and every documented operation exists.

Not tested here: the Lovable frontend (its own report covers the live server), a real IIS server including the new `httpErrors` line, your production data, and email or WhatsApp delivery.

Repeat with `npm test` (needs a local PostgreSQL, see README §10).

## transfer-review.test.js (new): 4/4

- ✓ the receiving Team Lead becomes reviewer, verifies and closes
- ✓ nobody else gains the right
- ✓ a lead who does the work cannot sign it off as reviewer
- ✓ open dependencies still block closing, also for the reviewer

## phase1-uat.test.js (new): 15/15

- ✓ V1: missing and pending › /reports/submission-compliance: every count equals its list, up to and including today
- ✓ V1: missing and pending › /reports/submissions: every count equals its list, up to and including today
- ✓ V1: missing and pending › missing list and dashboards tell pending and missing apart
- ✓ V1: missing and pending › a day turns from pending to missing at midnight in the business time zone, not in UTC
- ✓ V1: missing and pending › days to come are neither pending nor missing; planned leave is shown
- ✓ V1: missing and pending › the link still works for a report over a whole year
- ✓ V2: people who do not have to report › team, department, employee and no filter give the same days
- ✓ V2: people who do not have to report › they stay out of missing, the compliance figures and reminders
- ✓ V3: the employee filters › assigned_to gives exactly the result of employee_id wherever both exist
- ✓ V3: the employee filters › each report means the employee its description says
- ✓ V3: the employee filters › OpenAPI describes both filters on every report that has them
- ✓ Roles › empty role_ids never leave an employee without a role
- ✓ Roles › taking Scrum Master away removes the teams, whichever way it is taken
- ✓ Roles › the last Super Admin cannot be removed, by others or by themselves
- ✓ Roles › two Super Admins acting on each other at the same moment leave one

## reports-uat.test.js (new): 53/53

- ✓ Records behind the counts › management: every count equals the list it opens
- ✓ Records behind the counts › Team Lead: every count equals the list it opens
- ✓ Records behind the counts › Scrum Master: every count equals the list it opens
- ✓ Records behind the counts › unassigned, no project and no client have a list
- ✓ Records behind the counts › dashboards: dependency counts, and the hours summary
- ✓ Records behind the counts › data quality: all records of a check, not only the first 50
- ✓ Sorting, paging and CSV › task-report sorts by every column over all rows
- ✓ Sorting, paging and CSV › dependency-report sorts by every column over all rows
- ✓ Sorting, paging and CSV › submission-report sorts by every column over all rows
- ✓ Sorting, paging and CSV › daily-updates sorts by every column over all rows
- ✓ Sorting, paging and CSV › employee-summary sorts by every column over all rows
- ✓ Sorting, paging and CSV › task-history sorts by every column over all rows
- ✓ Sorting, paging and CSV › activity-trends sorts by every column over all rows
- ✓ Sorting, paging and CSV › workload sorts by every column over all rows
- ✓ Sorting, paging and CSV › task-ageing sorts by every column over all rows
- ✓ Sorting, paging and CSV › blockers sorts by every column over all rows
- ✓ Sorting, paging and CSV › submission-compliance sorts by every column over all rows
- ✓ Sorting, paging and CSV › effort sorts by every column over all rows
- ✓ Sorting, paging and CSV › data-quality sorts by every column over all rows
- ✓ Sorting, paging and CSV › data-quality-records sorts by every column over all rows
- ✓ Sorting, paging and CSV › client-summary sorts by every column over all rows
- ✓ Sorting, paging and CSV › project-progress sorts by every column over all rows
- ✓ Sorting, paging and CSV › task-report: the pages and the CSV file hold the same rows in the same order
- ✓ Sorting, paging and CSV › dependency-report: the pages and the CSV file hold the same rows in the same order
- ✓ Sorting, paging and CSV › submission-report: the pages and the CSV file hold the same rows in the same order
- ✓ Sorting, paging and CSV › daily-updates: the pages and the CSV file hold the same rows in the same order
- ✓ Sorting, paging and CSV › employee-summary: the pages and the CSV file hold the same rows in the same order
- ✓ Sorting, paging and CSV › task-history: the pages and the CSV file hold the same rows in the same order
- ✓ Sorting, paging and CSV › activity-trends: the pages and the CSV file hold the same rows in the same order
- ✓ Sorting, paging and CSV › workload: the pages and the CSV file hold the same rows in the same order
- ✓ Sorting, paging and CSV › task-ageing: the pages and the CSV file hold the same rows in the same order
- ✓ Sorting, paging and CSV › blockers: the pages and the CSV file hold the same rows in the same order
- ✓ Sorting, paging and CSV › submission-compliance: the pages and the CSV file hold the same rows in the same order
- ✓ Sorting, paging and CSV › effort: the pages and the CSV file hold the same rows in the same order
- ✓ Sorting, paging and CSV › data-quality: the pages and the CSV file hold the same rows in the same order
- ✓ Sorting, paging and CSV › data-quality-records: the pages and the CSV file hold the same rows in the same order
- ✓ Sorting, paging and CSV › client-summary: the pages and the CSV file hold the same rows in the same order
- ✓ Sorting, paging and CSV › project-progress: the pages and the CSV file hold the same rows in the same order
- ✓ Sorting, paging and CSV › tasks, dependencies and work entries: every sort gives each record once over all pages
- ✓ Sorting, paging and CSV › Hours Logged: the CSV file has the rows of the report, with the same filters and people
- ✓ Sorting, paging and CSV › Day-by-day Status: the CSV file has the rows of all pages, with the same filters and people
- ✓ Sorting, paging and CSV › negative numbers stay numbers in CSV, text formulas do not
- ✓ Filters and scope › team, department, employee, client, project, status and priority narrow every task report
- ✓ Filters and scope › the period: creation day in the business time zone, or the days worked for effort
- ✓ Filters and scope › a Team Lead and a Scrum Master get only their teams, whatever they ask for
- ✓ estimated, actual and remaining hours of known tasks
- ✓ Daily Work Reporting Required › by role: required for Employee, Scrum Master and Team Lead; optional for Management, Administrator and SuperAdmin
- ✓ Daily Work Reporting Required › an Administrator sets it per employee; it applies everywhere and is audited
- ✓ Daily Work Reporting Required › only Administrators and Super Admins may set it
- ✓ Daily Work Reporting Required › several roles: the highest one decides
- ✓ Daily Work Reporting Required › inactive accounts are left out
- ✓ Daily Work Reporting Required › a report sent without having to does not change the compliance figures
- ✓ Daily Work Reporting Required › the automatic reminder leaves them out too, and is off by default

## departments.test.js (new): 11/11

- ✓ db/006_fix_dashboard_data.sql › puts every team and its members in the existing ERP department and changes nothing else
- ✓ db/006_fix_dashboard_data.sql › fills the closing date of the imported task and gives its work entry a work date
- ✓ db/006_fix_dashboard_data.sql › keeps the previous departments in the audit log
- ✓ db/006_fix_dashboard_data.sql › a second run changes nothing and keeps a department an administrator chose later
- ✓ db/006_fix_dashboard_data.sql › is transactional: a failure at the end leaves no trace
- ✓ Dashboard and filters with one department › the department dashboard has every team under ERP, and each count opens the same number of tasks
- ✓ Dashboard and filters with one department › department filters and reports
- ✓ Dashboard and filters with one department › Team Leads still see only their own team
- ✓ Default department for new teams › ERP unless an administrator picks another one
- ✓ Default department for new teams › the default can be changed, and an inactive default is refused
- ✓ ERP is created when it does not exist, and an existing one is reused whatever its case

## oversight.test.js (new): 19/19

- ✓ Scrum Master › sees nothing extra until teams are given, and only Management or Admin can give them
- ✓ Scrum Master › monitors the given team only
- ✓ Scrum Master › cannot change work, people, passwords, roles or delete anything
- ✓ Scrum Master › taking the role away removes the view at once
- ✓ Reminders › daily update: previews, sends once, and skips people outside the scope
- ✓ Reminders › overdue, blocked, dependency, single task and custom reminders
- ✓ Reminders › people on leave are not reminded
- ✓ Reminders › escalation reaches the lead once a day and shows on the timeline
- ✓ Scheduled jobs › are off by default, then send once and respect leave and holidays
- ✓ Scheduled jobs › the overdue job leaves people on leave alone
- ✓ Modules and permission matrix › Super Admin can hide a module for a role; the API still decides access
- ✓ Modules and permission matrix › role matrix: Management and Admin keep what they had, Scrum Master gets no administration
- ✓ Reports › task ageing with buckets, filter and paging
- ✓ Reports › blockers list tasks and dependencies of the team
- ✓ Reports › effort compares estimate, actual and remaining hours
- ✓ Reports › daily updates use the work date, filter by employee and page
- ✓ Reports › data quality lists missing master data for Management
- ✓ Reports › completed tasks ending "today" are inside a report that ends today
- ✓ old rows without first_submitted_at still count as submitted

## ownership.test.js (new): 11/11

- ✓ Transfer › moves team and owner, keeps the id, history and creator, and tells the receiving lead
- ✓ Transfer › assigned_to must belong to the receiving team; the previous owner can stay as contributor
- ✓ Dependencies › reason, acknowledgement by the lead, work in parallel, and completion leaves the task open
- ✓ Comments, mentions and timeline › replies, mentions only for people with access, edits and deletes
- ✓ Comments, mentions and timeline › the timeline shows every kind of event once and in order
- ✓ Lifecycle and task permissions › published rules match what the API does
- ✓ Lifecycle and task permissions › a reviewer may close, but not while they are the owner
- ✓ Lifecycle and task permissions › permissions on lists, completion date and date filters
- ✓ Claiming and queues › only one of several simultaneous claims wins
- ✓ Claiming and queues › claiming can be switched off
- ✓ Claiming and queues › each queue count equals the list behind it

## phase1-corrections.test.js (new): 16/16

- ✓ Task transfer › without task:assign nobody can be named, and a refused attempt changes nothing
- ✓ Task transfer › the task goes to the queue of the receiving team, with history and audit
- ✓ Task transfer › a Team Lead may still name a person of the receiving team
- ✓ Expected daily submissions › nobody is missing on a weekly day off or a holiday
- ✓ Expected daily submissions › leave and exemptions take out only that person, and are listed separately
- ✓ Expected daily submissions › who may record an exemption, and what it needs
- ✓ Expected daily submissions › today: dashboards, missing list and automatic reminders agree
- ✓ Expected daily submissions › the automatic overdue message is off until it is switched on, and skips exempt people
- ✓ Several roles › changing the primary role keeps the secondary ones
- ✓ Several roles › a secondary role goes only when it is named, by someone who may
- ✓ Several roles › one person can be Team Lead of one team and Scrum Master of another
- ✓ Configuration rights › Administrators change the weekly days off; the change is audited with the previous value
- ✓ Configuration rights › automatic reminders: Super Admin, and Administrators only when named by one
- ✓ Configuration rights › every automatic reminder is off by default
- ✓ team dashboard: open and pending-verification counts match the task list, within the scope
- ✓ db/010 can run again without changing anything

## reset.test.js (new): 9/9

- ✓ changes nothing: unchanged, it only previews
- ✓ changes nothing: a confirmation for another database
- ✓ changes nothing: an unknown admin
- ✓ changes nothing: someone who is not Super Admin
- ✓ changes nothing: an error at the end
- ✓ after the reset › only the basic data is left
- ✓ after the reset › 006 and 009 afterwards change nothing
- ✓ after the reset › refuses a second run, so live data is not erased by accident
- ✓ after the reset › the Super Admin signs in and builds the organisation up again

## roles-teams.test.js (new): 7/7

- ✓ a database with the old names › has exactly the confirmed roles and teams
- ✓ a database with the old names › everybody keeps the access they had
- ✓ a database with the old names › people, tasks and scrum teams of a duplicate move to the real team, and its lead stays
- ✓ a database with the old names › running it again never turns an Administrator into a SuperAdmin, even if "Admin" comes back
- ✓ a SuperAdmin role added by hand is merged, and roles in use that are not in the list stay
- ✓ a database that already uses the new names keeps them
- ✓ an error at the end changes nothing

## start.test.js (new): 8/8

- ✓ starts from src/ on a pipe, finds .env, and limits logins per caller
- ✓ sign-in, session renewal and other calls have separate limits
- ✓ one office address: every employee has a limit of their own
- ✓ trying many accounts from one address is stopped
- ✓ passwords are checked beside the main thread, also when a thread fails
- ✓ web.config lets the error responses of the API through IIS
- ✓ a wrong PORT and missing settings are explained, with the .env that was looked for
- ✓ a relative UPLOAD_DIR and TRUST_PROXY=1 work from any folder

## task-scope.test.js (new): 7/7

- ✓ an employee creates tasks only for themselves, or unassigned, in their own team
- ✓ a Scrum Master has the same limits as an employee
- ✓ leads create tasks for the people and teams they lead, Management and above for everyone
- ✓ converting a call or an action item follows the same rule
- ✓ an employee cannot hand their own task to somebody else afterwards; a transfer goes to the other team
- ✓ task_create_team_ids tells the app which teams to offer
- ✓ a request that cannot be read gets a JSON answer, not a 500

## worklogs.test.js (new): 15/15

- ✓ Work entries › several entries per task and day, for an earlier work date, with blockers and next action
- ✓ Work entries › a retry with the same client_entry_id returns the first entry, also when sent in parallel
- ✓ Work entries › a day cannot exceed 24 hours, even with parallel requests
- ✓ Work entries › future dates are refused, old dates only for the employee themselves
- ✓ Work entries › a late entry for an older day does not turn progress back
- ✓ Work entries › corrections keep before and after, tell the author, and are limited to author, lead and management
- ✓ Daily submission and work entries together › sending the same day again does not double the hours
- ✓ Daily submission and work entries together › editing changes the same entries; a removed line is voided
- ✓ Daily submission and work entries together › work already logged from the task page is reused, not added again
- ✓ Daily submission and work entries together › without task_updates only the summary changes; append only adds
- ✓ Daily submission and work entries together › task_update_id edits one entry and must belong to that day
- ✓ Daily submission and work entries together › entries logged elsewhere count towards the 24 hour limit, and nothing is half saved
- ✓ Daily submission and work entries together › day view and list show the total
- ✓ Daily status › submitted, late, missing with work logged, leave, holiday and weekend
- ✓ Daily status › who may change the calendar

## auth.test.js: 14/14

- ✓ Authentication › health endpoint reports DB up
- ✓ Authentication › login returns tokens, employee without credentials, role and permissions
- ✓ Authentication › wrong password → 401 INVALID_CREDENTIALS and failed login is audited
- ✓ Authentication › validation errors use the standard error envelope
- ✓ Authentication › protected route without token → 401
- ✓ Authentication › tampered / wrong-algorithm token is rejected
- ✓ Authentication › /me returns profile with team and mapped role
- ✓ Authentication › refresh rotates the token and detects reuse
- ✓ Authentication › inactive users cannot log in
- ✓ Authentication › role names from tema_nexus.roles map onto API roles; leading a team grants TEAM_LEAD
- ✓ Authentication › repeated wrong passwords lock the account (423)
- ✓ Authentication › unknown route → 404 ROUTE_NOT_FOUND
- ✓ Authentication › disallowed CORS origin is rejected, allowed one is echoed
- ✓ Authentication › change password invalidates existing access tokens

## collaboration.test.js: 13/13

- ✓ Notifications › unread count, list, mark read, archive, mark all read – scoped to the current employee
- ✓ Notifications › preferences: turning in-app off for an event stops those notifications
- ✓ Notifications › overdue reminders notify assignee and team lead, once per window
- ✓ Daily work submissions › submit, replace same day, and task updates flow to the main task
- ✓ Daily work submissions › empty submissions, hours > 24 and future dates are rejected
- ✓ Daily work submissions › team lead sees the team and lists missing submissions; other teams cannot
- ✓ Meetings, calls and action items › create meeting with participants and action items; invitees and owners notified
- ✓ Meetings, calls and action items › ends_at before starts_at is rejected
- ✓ Meetings, calls and action items › non-participants cannot see the meeting
- ✓ Meetings, calls and action items › participants cannot edit; anyone attending records minutes; attendance is self-only for participants
- ✓ Meetings, calls and action items › action item owner sees it in their list and can complete it
- ✓ Meetings, calls and action items › convert an action item into a main task (linked, source Meeting) only once
- ✓ Meetings, calls and action items › log a call and turn it into a task (source Call)

## directory.test.js: 16/16

- ✓ Employee & team directory › any employee can search the directory; credentials never leak
- ✓ Employee & team directory › roles list maps role_name onto API roles
- ✓ Employee & team directory › only admin can create employees (with optional login)
- ✓ Employee & team directory › weak password is rejected by validation
- ✓ Employee & team directory › employees may edit only their own name
- ✓ Employee & team directory › admin role change is audited
- ✓ Employee & team directory › teams list and detail include lead and members
- ✓ Employee & team directory › team management requires org:manage
- ✓ Employee & team directory › deleting an employee is soft, blocks login and hides them from the directory
- ✓ Employee & team directory › invalid UUID param → 422
- ✓ Employee & team directory › enum catalogue gives labels with spaces
- ✓ Clients › employees see clients without contact details; leads see contacts
- ✓ Clients › only Department Head+ can create/update clients
- ✓ Clients › SQL-injection style input is treated as plain data
- ✓ Projects › create project; date validation; manager may update but not reassign
- ✓ Projects › list filters by client

## docs.test.js: 3/3

- ✓ API documentation › OpenAPI document is valid
- ✓ API documentation › spec and Swagger UI are served
- ✓ API documentation › every documented operation is routed (no ROUTE_NOT_FOUND)

## insights.test.js: 16/16

- ✓ Attachments › upload a valid PNG to a task; random stored name; sha256 audited
- ✓ Attachments › spoofed content (exe bytes labelled as PDF) is rejected and not kept on disk
- ✓ Attachments › disallowed MIME type is rejected
- ✓ Attachments › outsider cannot upload to, list, or download task files
- ✓ Attachments › dependency assignee can attach via the dependency; it lands on the task
- ✓ Attachments › download forces attachment with safe headers
- ✓ Attachments › only uploader / task owner can delete
- ✓ Audit logs › only super admin can query the audit trail
- ✓ Dashboards & reports › my dashboard: Paul has an open dependency; John has an overdue task
- ✓ Dashboards & reports › X3 lead team dashboard shows the incoming dependency; employees forbidden
- ✓ Dashboards & reports › department head sees teams in their department
- ✓ Dashboards & reports › management dashboard uses the reporting views
- ✓ Dashboards & reports › task report grouped by client, JSON and CSV
- ✓ Dashboards & reports › team lead reports are limited to their own team; org-only reports are forbidden
- ✓ Dashboards & reports › submission + daily updates reports
- ✓ Settings › admin-only, validated, stored in application_settings

## intake.test.js: 14/14

- ✓ Extraction rules › greetings are not tasks; requests are
- ✓ Extraction rules › deadline parsing
- ✓ WhatsApp webhook › verification handshake
- ✓ WhatsApp webhook › rejects unsigned / wrongly signed deliveries
- ✓ WhatsApp webhook › task-like message → raw event + message row → draft with client/priority/deadline/team → X3 lead notified
- ✓ WhatsApp webhook › webhook retries are idempotent
- ✓ WhatsApp webhook › chit-chat is stored but not drafted
- ✓ WhatsApp webhook › the same text re-sent within 24h is marked Duplicate of the first message
- ✓ Email intake › signed email becomes a draft; quoted reply text stripped; stale timestamp rejected
- ✓ Draft review workflow › employees and other teams’ leads cannot see or act on the draft
- ✓ Draft review workflow › reviewer corrects the draft, then confirms and assigns → main task (source WhatsApp) & audit
- ✓ Draft review workflow › a follow-up message about the same issue shows duplicate candidates and can be merged
- ✓ Draft review workflow › manual review: a low-score message can be turned into a draft, or ignored
- ✓ Draft review workflow › manual message entry by a reviewer

## review.test.js: 13/13

- ✓ Department dashboard › management sees Full Stack under Engineering and teams without a department
- ✓ Department dashboard › department head: own department only; employees forbidden
- ✓ Department dashboard › department drill-down lists the same tasks
- ✓ Clickable dashboard counts › every management count drills down to exactly that many tasks
- ✓ Clickable dashboard counts › team dashboard employee rows drill down by assignee
- ✓ Latest update and overdue duration › task list shows overdue days and the latest update
- ✓ Remaining effort › planning endpoint: assignee sets remaining hours; outsiders cannot
- ✓ Remaining effort › team dashboard and workload report: reported remaining hours, else estimate x (100 - %)
- ✓ Daily work updates for standups › submission task updates carry next action and expected date; report shows them with blockers
- ✓ Client-wise daily standup › groups the day's work per client with blockers and people
- ✓ Client-wise daily standup › team lead sees only their teams; employees forbidden
- ✓ Activity trends › completions count imported tasks without closed_at; submissions and hours per day
- ✓ Activity trends › task report counts imported completions too

## roles.test.js: 12/12

- ✓ Modules by role (/me/modules) › employee gets their own work only
- ✓ Modules by role (/me/modules) › team lead gets team scope and team work status
- ✓ Modules by role (/me/modules) › management manages clients, projects, tasks and employees org-wide
- ✓ Modules by role (/me/modules) › admin can manage employees, clients and projects and reaches settings, but not the audit trail
- ✓ Modules by role (/me/modules) › super admin gets every module
- ✓ Modules by role (/me/modules) › /auth/me carries the same module list
- ✓ Role rules enforced by the API › management can create, update and delete clients and projects
- ✓ Role rules enforced by the API › management can add, edit, deactivate and reactivate employees but not touch Admin accounts
- ✓ Role rules enforced by the API › management can edit and delete any task
- ✓ Role rules enforced by the API › admin adds employees, clients and projects
- ✓ Role rules enforced by the API › admin sees only the working-day and reminder settings, and not the audit trail
- ✓ Role rules enforced by the API › only super admin can grant SuperAdmin or Administrator, or change an Admin account

## tasks.test.js: 22/22

- ✓ Task management › create task: DB-generated task number, assignment row, trigger-written history
- ✓ Task management › due_date before task_date is rejected
- ✓ Task management › duplicate main task is blocked unless explicitly confirmed
- ✓ Task management › duplicate candidates the user cannot see are masked
- ✓ Task management › project must belong to client
- ✓ Task management › row-level visibility: outsider cannot see the task; management can
- ✓ Task management › progress update moves task to In Progress; the trigger records who did it
- ✓ Task management › field edits are audited with before/after
- ✓ Task management › others cannot edit; filters & overdue work
- ✓ Task management › blocking needs a reason and sets is_blocked; leaving Blocked clears it
- ✓ Task management › reassignment keeps one main record, closes the old assignment, and notifies assignee + their lead
- ✓ Task management › contributors can be added; employees cannot assign tasks they did not create
- ✓ Cross-team dependency workflow (John → Paul / X3) › John allocates a dependency to Paul; the DB trigger notifies Paul and the X3 lead exactly once
- ✓ Cross-team dependency workflow (John → Paul / X3) › it shows in Paul's list and the X3 lead's team list; John keeps visibility; management sees it
- ✓ Cross-team dependency workflow (John → Paul / X3) › only the dependency side can progress; John cannot complete on Paul’s behalf
- ✓ Cross-team dependency workflow (John → Paul / X3) › blocking a dependency flags the main task blocked; resuming clears it
- ✓ Cross-team dependency workflow (John → Paul / X3) › main task cannot be closed while the dependency is open
- ✓ Cross-team dependency workflow (John → Paul / X3) › Paul completes the dependency → main task stays open and John is asked to verify
- ✓ Cross-team dependency workflow (John → Paul / X3) › only the original owner verifies and closes the main task
- ✓ Cross-team dependency workflow (John → Paul / X3) › multiple dependencies across multiple teams
- ✓ Cross-team dependency workflow (John → Paul / X3) › optional Team Lead acceptance when configured
- ✓ Issues › raise an issue that blocks the task; resolving lifts the block
