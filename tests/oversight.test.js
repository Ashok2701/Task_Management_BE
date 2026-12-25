'use strict';

/** Scrum Master role, reminders, escalation, scheduled jobs, module visibility and the new reports. */
const { resetDb, seedOrg, as, clearTokens, prisma } = require('./helpers');
const { businessDate, addDays, asDate } = require('../src/utils/dates');
const { runDailyUpdateReminder, runEscalationDigest } = require('../src/jobs/reminder.job');
const { runOverdueCheck } = require('../src/jobs/overdue.job');
const calendar = require('../src/modules/calendar/calendar.service');

let org;
let u;
let teams;
let scrum;
let T;
const today = businessDate();
const mk = async (user, body) => (await as(user).post('/api/v1/tasks', { confirm_duplicate: true, ...body })).body.data;
const remind = (user, body) => as(user).post('/api/v1/reminders', body);
const setting = (key, value) => as(u.admin).put(`/api/v1/settings/${key}`, { value });
const inbox = (user, title) => prisma.notifications.count({ where: { employee_id: user.id, title: { contains: title } } });

beforeAll(async () => {
  await resetDb();
  clearTokens();
  org = await seedOrg();
  u = org.users;
  teams = org.teams;
  await setting('calendar.weeklyOffDays', []); // the suite must pass on a Sunday too
  const role = await prisma.roles.create({ data: { role_name: 'Scrum Master' } });
  const made = await as(u.admin).post('/api/v1/employees', { employee_name: 'Sam Scrum', email: 'sam@test.local', password: 'Passw0rd!Test', role_ids: [role.role_id] });
  scrum = { ...made.body.data, id: made.body.data.employee_id };

  T = {
    overdue: await mk(u.john, { task_title: 'Old invoice', assigned_to: u.john.id, client_id: org.client.client_id, task_date: addDays(today, -20), due_date: addDays(today, -5), estimated_hours: 10 }),
    blocked: await mk(u.john, { task_title: 'Stuck map', assigned_to: u.john.id }),
    x3: await mk(u.paul, { task_title: 'X3 secret', assigned_to: u.paul.id }),
  };
  await as(u.john).post(`/api/v1/tasks/${T.blocked.task_id}/status`, { status: 'Blocked', blocker_reason: 'No key' });
  await as(u.john).post(`/api/v1/tasks/${T.overdue.task_id}/updates`, { update_text: 'Half', hours_spent: 6, progress_percentage: 50 });
  await as(u.john).post(`/api/v1/tasks/${T.blocked.task_id}/dependencies`, { dependency_team_id: teams.x3.team_id, allocated_employee_id: u.paul.id, dependency_description: 'Need key' });
});
afterAll(() => prisma.$disconnect());

describe('Scrum Master', () => {
  test('sees nothing extra until teams are given, and only Management or Admin can give them', async () => {
    expect((await as(scrum).get('/api/v1/submissions/missing')).status).toBe(403);
    const url = `/api/v1/employees/${scrum.id}/scrum-teams`;
    expect((await as(u.fsLead).put(url, { team_ids: [teams.fs.team_id] })).status).toBe(403);
    expect((await as(scrum).put(url, { team_ids: [teams.fs.team_id] })).status).toBe(403);
    const r = await as(u.management).put(url, { team_ids: [teams.fs.team_id] });
    expect(r.status).toBe(200);
    expect(r.body.data).toMatchObject({ has_scrum_master_role: true, teams: [{ team_name: 'Full Stack' }] });
  });

  test('monitors the given team only', async () => {
    const me = await as(scrum).get('/api/v1/me/modules');
    expect(me.body.data).toMatchObject({ role: 'SCRUM_MASTER', scope: 'team', managed_team_ids: [], viewable_team_ids: [teams.fs.team_id] });
    const keys = me.body.data.modules.map((m) => m.key);
    expect(keys).toEqual(expect.arrayContaining(['team_status', 'reminders', 'reports', 'daily_updates']));
    for (const k of ['employees', 'audit', 'settings', 'calendar', 'teams']) expect(keys).not.toContain(k);

    expect((await as(scrum).get(`/api/v1/tasks/${T.overdue.task_id}`)).status).toBe(200);
    expect((await as(scrum).get(`/api/v1/tasks/${T.x3.task_id}`)).status).toBe(404);
    for (const p of ['/submissions/missing', '/dashboards/team', '/reports/tasks', '/reports/blockers', '/reports/task-ageing', '/reports/workload', `/reports/submission-compliance?from=${today}&to=${today}`]) {
      expect([p, (await as(scrum).get(`/api/v1${p}`)).status]).toEqual([p, 200]);
    }
    expect((await as(scrum).get(`/api/v1/reports/tasks?team_id=${teams.x3.team_id}`)).status).toBe(403);
    const logs = await as(scrum).get('/api/v1/work-logs');
    expect(logs.body.data.map((x) => x.employee.employee_name)).toEqual(['John']);
  });

  test('cannot change work, people, passwords, roles or delete anything', async () => {
    const s = as(scrum);
    const t = `/api/v1/tasks/${T.overdue.task_id}`;
    const e = `/api/v1/employees/${u.john.id}`;
    const entry = await prisma.task_updates.findFirst({ where: { task_id: T.overdue.task_id, entry_type: 'WorkLog' } });
    const tries = {
      edit: await s.patch(t, { task_title: 'Changed' }),
      status: await s.post(`${t}/status`, { status: 'Cancelled' }),
      assign: await s.post(`${t}/assign`, { employee_id: u.fsLead.id }),
      transfer: await s.post(`${t}/transfer`, { team_id: teams.x3.team_id, reason: 'Trying' }),
      delete: await s.del(t),
      hours: await s.patch(`${t}/updates/${entry.task_update_id}`, { hours_spent: 1 }),
      employee: await s.post('/api/v1/employees', { employee_name: 'New One', email: 'n@test.local' }),
      editEmployee: await s.patch(e, { account_status: 'Inactive' }),
      password: await s.post(`${e}/password`, { newPassword: 'Another1!Pass' }),
      roles: await s.put(`${e}/roles`, { role_ids: [org.roles.SuperAdmin.role_id] }),
      ownRoles: await s.put(`/api/v1/employees/${scrum.id}/roles`, { role_ids: [org.roles.SuperAdmin.role_id] }),
      leave: await s.post('/api/v1/calendar', { entry_type: 'Leave', employee_id: u.john.id, date_from: today, date_to: today, title: 'No' }),
      settings: await s.put('/api/v1/settings/task.claimEnabled', { value: false }),
      quality: await s.get('/api/v1/reports/data-quality'),
    };
    expect(Object.fromEntries(Object.entries(tries).map(([k, r]) => [k, r.status]))).toEqual(Object.fromEntries(Object.keys(tries).map((k) => [k, 403])));
    const p = (await s.get(t)).body.data.permissions;
    expect(p).toMatchObject({ can_edit: false, can_assign: false, can_close: false, can_delete: false, can_transfer: false, can_comment: true, can_escalate: true, allowed_transitions: [] });
  });

  test('taking the role away removes the view at once', async () => {
    const roles = [org.roles.Employee.role_id];
    await as(u.admin).put(`/api/v1/employees/${scrum.id}/roles`, { role_ids: roles });
    expect((await as(scrum).get(`/api/v1/tasks/${T.overdue.task_id}`)).status).toBe(404);
    const sm = await prisma.roles.findFirst({ where: { role_name: 'Scrum Master' } });
    await as(u.admin).put(`/api/v1/employees/${scrum.id}/roles`, { role_ids: [sm.role_id] });
    await as(u.admin).put(`/api/v1/employees/${scrum.id}/scrum-teams`, { team_ids: [teams.fs.team_id] }); // the teams went with the role
    expect((await as(scrum).get(`/api/v1/tasks/${T.overdue.task_id}`)).status).toBe(200);
  });
});

describe('Reminders', () => {
  test('daily update: previews, sends once, and skips people outside the scope', async () => {
    const preview = await remind(scrum, { type: 'daily_update', dry_run: true });
    expect(preview.body.data.sent.map((s) => s.employee.employee_name).sort()).toEqual(['FS Lead', 'John']);
    expect(await inbox(u.john, 'daily update')).toBe(0);

    await as(u.fsLead).post('/api/v1/submissions', { completed_work: 'Done' });
    const both = await Promise.all([remind(scrum, { type: 'daily_update' }), remind(u.management, { type: 'daily_update', team_id: teams.fs.team_id })]);
    expect(both.reduce((n, r) => n + r.body.data.sent_count, 0)).toBe(1); // John, from whoever was first
    expect(both.flatMap((r) => r.body.data.skipped.map((s) => s.reason)).sort()).toEqual(['ALREADY_REMINDED', 'ALREADY_SUBMITTED', 'ALREADY_SUBMITTED']);
    expect(await inbox(u.john, 'daily update')).toBe(1);

    const wide = await remind(scrum, { type: 'daily_update', employee_ids: [u.paul.id] });
    expect(wide.body.data).toMatchObject({ sent_count: 0, skipped: [{ employee_id: u.paul.id, employee: null, reason: 'OUT_OF_SCOPE' }] });
    expect((await remind(scrum, { type: 'daily_update', team_id: teams.x3.team_id })).status).toBe(403);
    expect((await remind(u.john, { type: 'daily_update' })).status).toBe(403);
  });

  test('overdue, blocked, dependency, single task and custom reminders', async () => {
    const over = await remind(u.fsLead, { type: 'overdue_tasks', message: 'Before Friday please' });
    expect(over.body.data.sent).toHaveLength(1);
    expect(over.body.data.sent[0]).toMatchObject({ employee: { employee_name: 'John' }, items: 1 });
    expect(over.body.data.sent[0].message).toContain('Old invoice');
    expect((await remind(u.fsLead, { type: 'blocked_tasks' })).body.data.sent_count).toBe(1);
    expect((await remind(u.management, { type: 'open_dependencies' })).body.data.sent[0].employee.employee_name).toBe('Paul');
    expect((await remind(scrum, { type: 'task', task_id: T.overdue.task_id })).body.data.sent_count).toBe(1);
    expect((await remind(scrum, { type: 'task', task_id: T.overdue.task_id })).body.data.sent_count).toBe(0);
    expect((await remind(u.x3Lead, { type: 'task', task_id: T.overdue.task_id })).status).toBe(404);
    const dep = await prisma.task_dependencies.findFirst();
    expect((await remind(scrum, { type: 'dependency', dependency_id: dep.dependency_id })).body.data.sent[0].employee.employee_name).toBe('Paul');
    expect((await remind(scrum, { type: 'custom' })).status).toBe(422);
    expect((await remind(scrum, { type: 'custom', message: 'Standup at 10', employee_ids: [u.john.id] })).body.data.sent_count).toBe(1);
    const log = await as(scrum).get('/api/v1/reminders?pageSize=100');
    expect(log.body.data.every((r) => r.sender.employee_name === 'Sam Scrum' || r.recipient.team_id !== teams.x3.team_id)).toBe(true);
    expect(log.body.data[0]).not.toHaveProperty('dedupe_key');
  });

  test('people on leave are not reminded', async () => {
    await as(u.x3Lead).post('/api/v1/calendar', { entry_type: 'Leave', employee_id: u.paul.id, date_from: today, date_to: today, title: 'Sick' });
    const r = await remind(u.x3Lead, { type: 'custom', message: 'Hello' });
    expect(r.body.data).toMatchObject({ sent_count: 0, skipped: [{ reason: 'ON_LEAVE' }] });
    const d = await remind(u.x3Lead, { type: 'daily_update' });
    expect(d.body.data.skipped[0].reason).toBe('ON_LEAVE');
  });

  test('escalation reaches the lead once a day and shows on the timeline', async () => {
    const url = `/api/v1/tasks/${T.overdue.task_id}/escalate`;
    const r = await as(scrum).post(url, { reason: 'Client is waiting' });
    expect(r.status).toBe(200);
    expect(r.body.data.notified.map((e) => e.employee_name)).toEqual(['FS Lead']);
    expect((await as(scrum).post(url, { reason: 'Client is waiting' })).body.error.code).toBe('ALREADY_ESCALATED');
    expect((await as(u.outsider).post(url, { reason: 'Me too' })).status).toBe(404);
    const tl = await as(u.john).get(`/api/v1/tasks/${T.overdue.task_id}/timeline?types=escalation`);
    expect(tl.body.data[0]).toMatchObject({ event: 'escalated', text: 'Client is waiting' });
  });
});

describe('Scheduled jobs', () => {
  const evening = new Date(`${today}T23:59:00Z`); // tests run in UTC

  test('are off by default, then send once and respect leave and holidays', async () => {
    await prisma.reminder_log.deleteMany();
    expect((await runDailyUpdateReminder(evening)).sent).toBe(0);
    await setting('reminders.dailyUpdate', { enabled: true, time: '18:00' });
    expect((await runDailyUpdateReminder(new Date(`${today}T10:00:00Z`))).sent).toBe(0); // before the time
    const runs = await Promise.all([runDailyUpdateReminder(evening), runDailyUpdateReminder(evening)]);
    // John, X3 Lead and Olga; Paul is on leave, FS Lead submitted, people without a team are not chased
    expect(runs[0].sent + runs[1].sent).toBe(3);

    await setting('reminders.escalation', { enabled: true, overdueDays: 3, time: '08:00' });
    expect((await runEscalationDigest(evening)).sent).toBe(1);
    expect((await runEscalationDigest(evening)).sent).toBe(0);

    await prisma.reminder_log.deleteMany();
    const h = await as(u.admin).post('/api/v1/calendar', { entry_type: 'Holiday', date_from: today, date_to: today, title: 'Holiday' });
    expect((await runDailyUpdateReminder(evening)).sent).toBe(0);
    expect((await runEscalationDigest(evening)).sent).toBe(0);
    expect(await calendar.dayInfo(today)).toEqual({ is_working_day: false, holiday: 'Holiday' });
    await as(u.admin).del(`/api/v1/calendar/${h.body.data.calendar_id}`);
  });

  test('the overdue job leaves people on leave alone', async () => {
    const t = await mk(u.paul, { task_title: 'Paul is away', assigned_to: u.paul.id, task_date: addDays(today, -9), due_date: addDays(today, -2) });
    await runOverdueCheck();
    expect(await inbox(u.paul, `${t.task_number} is overdue`)).toBe(0);
    expect(await inbox(u.x3Lead, `${t.task_number} is overdue`)).toBe(1);
  });
});

describe('Modules and permission matrix', () => {
  test('Super Admin can hide a module for a role; the API still decides access', async () => {
    await setting('modules.hiddenByRole', { EMPLOYEE: ['calls', 'dashboard'] });
    const keys = (await as(u.john).get('/api/v1/me/modules')).body.data.modules.map((m) => m.key);
    expect(keys).not.toContain('calls');
    expect(keys).toContain('dashboard'); // always shown
    expect((await as(u.john).get('/api/v1/calls')).status).toBe(200); // hiding is not a permission
    expect((await as(u.opsAdmin).put('/api/v1/settings/modules.hiddenByRole', { value: {} })).status).toBe(403);
    await setting('modules.hiddenByRole', {});
  });

  test('role matrix: Management and Admin keep what they had, Scrum Master gets no administration', async () => {
    const m = Object.fromEntries((await as(u.john).get('/api/v1/meta/role-permissions')).body.data.map((r) => [r.role, r.permissions]));
    expect(m.MANAGEMENT).toEqual(expect.arrayContaining(['user:create', 'user:update', 'user:deactivate', 'user:change_role', 'task:delete', 'client:write', 'project:write']));
    expect(m.ADMIN).toEqual(expect.arrayContaining(['org:manage', 'user:change_role', 'task:delete']));
    expect(m.ADMIN).not.toEqual(expect.arrayContaining(['settings:manage']));
    for (const p of ['user:create', 'user:update', 'user:deactivate', 'user:change_role', 'task:delete', 'task:assign', 'org:manage', 'settings:manage', 'audit:read', 'calendar:manage']) expect(m.SCRUM_MASTER).not.toContain(p);
  });
});

describe('Reports', () => {
  test('task ageing with buckets, filter and paging', async () => {
    const r = await as(u.fsLead).get('/api/v1/reports/task-ageing?page=1&pageSize=1');
    expect(r.body.meta).toMatchObject({ total: 2, totalPages: 2 });
    expect(r.body.data.rows).toHaveLength(1);
    expect(r.body.data.rows[0]).toMatchObject({ task_title: 'Old invoice', age_days: 20, overdue_days: 5, days_since_last_work: 0 });
    expect(r.body.data.buckets.find((b) => b.bucket === '15-30').tasks).toBe(1);
    expect((await as(u.fsLead).get('/api/v1/reports/task-ageing?min_age_days=10')).body.data.rows).toHaveLength(1);
  });

  test('blockers list tasks and dependencies of the team', async () => {
    const r = await as(u.fsLead).get('/api/v1/reports/blockers');
    expect(r.body.data.counts).toEqual({ task: 1, dependency: 1, issue: 0 });
    const x3 = await as(u.x3Lead).get('/api/v1/reports/blockers');
    expect(x3.body.data.counts).toEqual({ task: 0, dependency: 1, issue: 0 });
    const issue = await as(u.john).post(`/api/v1/tasks/${T.overdue.task_id}/issues`, { title: 'Printer offline' });
    expect(issue.status).toBe(201);
    const only = await as(u.fsLead).get('/api/v1/reports/blockers?kind=issue&page=1');
    expect(only.body.data.rows[0]).toMatchObject({ kind: 'issue', task_title: 'Old invoice', client_name: 'Coke', status: 'Open' });
  });

  test('effort compares estimate, actual and remaining hours', async () => {
    const r = await as(u.fsLead).get('/api/v1/reports/effort?group_by=client');
    expect(r.body.data.rows.find((x) => x.label === 'Coke')).toMatchObject({ estimated_hours: 10, actual_hours: 6, remaining_hours: 5, forecast_variance_hours: 1 });
    expect(r.body.data.totals.tasks_without_estimate).toBe(1);
  });

  test('daily updates use the work date, filter by employee and page', async () => {
    const yesterday = addDays(today, -1);
    await as(u.john).post(`/api/v1/tasks/${T.overdue.task_id}/updates`, { update_text: 'Yesterday', hours_spent: 3, work_date: yesterday });
    await as(u.john).post('/api/v1/submissions', { submission_date: yesterday, completed_work: 'A' });
    await as(u.john).post('/api/v1/submissions', { submission_date: today, completed_work: 'B' });
    const q = `/api/v1/reports/daily-updates?from=${yesterday}&to=${today}&employee_id=${u.john.id}`;
    const all = await as(u.fsLead).get(q);
    expect(all.body.data.rows.map((x) => x.hours_logged)).toEqual([6, 3]);
    expect(all.body.meta).toBeUndefined(); // as before when no page is asked for
    const p2 = await as(u.fsLead).get(`${q}&page=2&pageSize=1`);
    expect(p2.body.data.rows.map((x) => x.hours_logged)).toEqual([3]);
    expect(p2.body.meta.total).toBe(2);
    const csv = await as(u.fsLead).get(`${q}&page=2&pageSize=1&format=csv`);
    expect(csv.text.split('\n')).toHaveLength(3); // CSV always has every row
    const trend = await as(u.fsLead).get(`/api/v1/reports/trends?from=${yesterday}&to=${today}`);
    expect(trend.body.data.rows.map((x) => x.hours_logged)).toEqual([3, 6]);
  });

  test('data quality lists missing master data for Management', async () => {
    await prisma.teams.create({ data: { team_name: 'Mobile' } });
    const r = await as(u.management).get('/api/v1/reports/data-quality');
    expect(r.status).toBe(200);
    const by = Object.fromEntries(r.body.data.rows.map((x) => [x.key, x]));
    expect(by.teams_without_department.items.map((i) => i.name)).toEqual(['Mobile']);
    expect(by.teams_without_lead.items.map((i) => i.name)).toEqual(['Mobile', 'QA']);
    expect((await as(u.fsLead).get('/api/v1/reports/data-quality')).status).toBe(403);
  });

  test('completed tasks ending "today" are inside a report that ends today', async () => {
    const t = await mk(u.john, { task_title: 'Quick one', assigned_to: u.john.id });
    await as(u.john).post(`/api/v1/tasks/${t.task_id}/status`, { status: 'Completed' });
    const r = await as(u.fsLead).get(`/api/v1/reports/tasks?from=${today}&to=${today}`);
    expect(r.body.data.rows[0].completed).toBe(1);
  });
});

test('old rows without first_submitted_at still count as submitted', async () => {
  await prisma.daily_submissions.create({ data: { employee_id: u.outsider.id, submission_date: asDate(today), completed_work: 'x' } });
  const r = await as(u.outsider).get('/api/v1/submissions/day');
  expect(r.body.data.status).toBe('Submitted');
});
