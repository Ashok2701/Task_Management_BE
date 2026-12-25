'use strict';

/** Corrections before the Phase 1 approval: transfers, expected submissions, several roles, configuration rights, dashboard counts. */
const fs = require('fs');
const path = require('path');
const { resetDb, seedOrg, as, clearTokens, prisma } = require('./helpers');
const { businessDate, addDays, asDate } = require('../src/utils/dates');
const { runDailyUpdateReminder } = require('../src/jobs/reminder.job');
const { runOverdueCheck, runScheduledOverdueCheck } = require('../src/jobs/overdue.job');

let org;
let u;
let teams;
let roles;
const today = businessDate();
const setting = (user, key, value) => as(user).put(`/api/v1/settings/${key}`, { value });
const mk = async (user, body) => (await as(user).post('/api/v1/tasks', { confirm_duplicate: true, ...body })).body.data;
const names = (list) => list.map((e) => e.employee_name).sort();
const lastAudit = (action, entityId) => prisma.audit_logs.findFirst({ where: { action, ...(entityId ? { entity_id: entityId } : {}) }, orderBy: { occurred_at: 'desc' } });

beforeAll(async () => {
  await resetDb();
  clearTokens();
  org = await seedOrg();
  u = org.users;
  teams = org.teams;
  await prisma.roles.create({ data: { role_name: 'Scrum Master' } });
  await prisma.roles.create({ data: { role_name: 'Management' } });
  roles = Object.fromEntries((await prisma.roles.findMany()).map((r) => [r.role_name, r.role_id]));
  await setting(u.admin, 'calendar.weeklyOffDays', []); // the suite must pass on a Sunday too
  await prisma.employees.updateMany({ data: { created_at: asDate(addDays(today, -60)) } });
});
afterAll(() => prisma.$disconnect());

describe('Task transfer', () => {
  const transfer = (user, id, body) => as(user).post(`/api/v1/tasks/${id}/transfer`, { team_id: teams.x3.team_id, reason: 'Belongs to X3', ...body });

  test('without task:assign nobody can be named, and a refused attempt changes nothing', async () => {
    const t = await mk(u.john, { task_title: 'Hand over', assigned_to: u.john.id });
    expect(t.permissions).toMatchObject({ can_transfer: true, can_transfer_to_employee: false, can_assign_others: false });
    for (const assigned_to of [u.paul.id, u.x3Lead.id]) {
      const r = await transfer(u.john, t.task_id, { assigned_to });
      expect([r.status, r.body.error.code]).toEqual([403, 'ASSIGNEE_OUT_OF_SCOPE']);
    }
    expect(await prisma.tasks.findUnique({ where: { task_id: t.task_id } })).toMatchObject({ team_id: teams.fs.team_id, assigned_to: u.john.id });
    expect(await prisma.task_team_transfers.count({ where: { task_id: t.task_id } })).toBe(0);
  });

  test('the task goes to the queue of the receiving team, with history and audit', async () => {
    const t = await mk(u.john, { task_title: 'To the queue', assigned_to: u.john.id });
    const r = await transfer(u.john, t.task_id);
    expect(r.status).toBe(200);
    expect(r.body.data).toMatchObject({ task_number: t.task_number, team_id: teams.x3.team_id, assigned_to: null, status: 'New', created_by: u.john.id });
    const queue = await as(u.paul).get('/api/v1/tasks?view=team_unassigned');
    expect(queue.body.data.map((x) => x.task_id)).toContain(t.task_id);
    expect((await as(u.x3Lead).get(`/api/v1/tasks/${t.task_id}/transfers`)).body.data[0]).toMatchObject({ reason: 'Belongs to X3', from_employee: { employee_name: 'John' } });
    const log = await lastAudit('TASK_TRANSFER', t.task_id);
    expect(log).toMatchObject({ actor_employee_id: u.john.id, old_values: { assigned_to: u.john.id }, new_values: { assigned_to: null, reason: 'Belongs to X3' } });
    const ended = await prisma.task_assignments.findFirst({ where: { task_id: t.task_id, employee_id: u.john.id } });
    expect(ended.unassigned_at).not.toBeNull(); // kept, not deleted
    // still the creator, but not a way round the rule
    expect((await as(u.john).post(`/api/v1/tasks/${t.task_id}/assign`, { employee_id: u.paul.id })).status).toBe(403);
    expect((await as(u.paul).post(`/api/v1/tasks/${t.task_id}/claim`)).status).toBe(200);
  });

  test('a Team Lead may still name a person of the receiving team', async () => {
    const t = await mk(u.john, { task_title: 'Lead decides', assigned_to: u.john.id });
    const r = await transfer(u.fsLead, t.task_id, { assigned_to: u.paul.id });
    expect(r.status).toBe(200);
    expect(await prisma.tasks.findUnique({ where: { task_id: t.task_id } })).toMatchObject({ assigned_to: u.paul.id, status: 'Assigned' });
  });
});

describe('Expected daily submissions', () => {
  const past = addDays(today, -7);
  const missing = async (user, date, extra = '') => (await as(user).get(`/api/v1/submissions/missing?date=${date}${extra}`)).body.data;
  const preview = async (user, date) => (await as(user).post('/api/v1/reminders', { type: 'daily_update', date, dry_run: true })).body.data;
  const calendar = (user, body) => as(user).post('/api/v1/calendar', { date_from: past, date_to: past, title: 'Test', ...body });
  const drop = (r) => as(u.admin).del(`/api/v1/calendar/${r.body.data.calendar_id}`);
  const report = async (path_) => (await as(u.management).get(`/api/v1/reports/${path_}?from=${past}&to=${past}`)).body.data.rows;

  /** Missing list, reminder preview, status list and both reports must name the same people. */
  async function expectMissing(date, expected) {
    const m = await missing(u.management, date);
    expect(names(m.employees)).toEqual(expected);
    expect(m.count).toBe(expected.length);
    const others = expected.filter((n) => n !== 'Manager'); // nobody reminds themselves
    expect((await preview(u.management, date)).sent.map((s) => s.employee.employee_name).sort()).toEqual(others);
    const status = await as(u.management).get(`/api/v1/submissions/status?from=${date}&to=${date}&status=Missing&pageSize=100`);
    expect(names(status.body.data)).toEqual(expected);
    expect(names((await report('submission-compliance')).filter((r) => r.missing))).toEqual(expected);
    expect(names((await report('submissions')).filter((r) => r.days_missing))).toEqual(expected);
  }
  const everyone = ['Dept Head', 'FS Lead', 'John', 'Olga', 'Paul', 'X3 Lead']; // not Management and Administrators: optional by default

  test('nobody is missing on a weekly day off or a holiday', async () => {
    await expectMissing(past, everyone);
    await setting(u.admin, 'calendar.weeklyOffDays', [asDate(past).getUTCDay()]);
    await expectMissing(past, []);
    expect(await missing(u.fsLead, past)).toMatchObject({ is_working_day: false, count: 0, employees: [] });
    expect((await preview(u.fsLead, past)).skipped.every((s) => s.reason === 'NON_WORKING_DAY')).toBe(true);
    await setting(u.admin, 'calendar.weeklyOffDays', []);

    const holiday = await calendar(u.management, { entry_type: 'Holiday' });
    await expectMissing(past, []);
    expect(await missing(u.fsLead, past)).toMatchObject({ is_working_day: false, holiday: 'Test', count: 0 });
    await drop(holiday);
    await expectMissing(past, everyone);
  });

  test('leave and exemptions take out only that person, and are listed separately', async () => {
    const leave = await calendar(u.x3Lead, { entry_type: 'Leave', employee_id: u.paul.id });
    const exemption = await calendar(u.fsLead, { entry_type: 'Exemption', employee_id: u.john.id });
    expect([leave.status, exemption.status]).toEqual([201, 201]);
    await expectMissing(past, everyone.filter((n) => !['John', 'Paul'].includes(n)));
    const m = await missing(u.management, past);
    expect([names(m.on_leave), names(m.exempt)]).toEqual([['Paul'], ['John']]);
    expect((await preview(u.fsLead, past)).skipped).toEqual([expect.objectContaining({ employee_id: u.john.id, reason: 'EXEMPT' })]);
    const row = (await report('submission-compliance')).find((r) => r.employee_name === 'John');
    expect(row).toMatchObject({ expected_days: 0, exempt: 1, missing: 0, compliance_percent: null });
    await drop(leave);
    await drop(exemption);
  });

  test('who may record an exemption, and what it needs', async () => {
    const body = { entry_type: 'Exemption', employee_id: u.john.id };
    expect((await calendar(u.john, body)).status).toBe(403);
    expect((await calendar(u.x3Lead, body)).status).toBe(403); // not their team
    expect((await calendar(u.management, { entry_type: 'Exemption' })).status).toBe(422);
    const r = await calendar(u.management, body);
    expect((await calendar(u.fsLead, body)).status).toBe(409);
    expect(await lastAudit('CALENDAR_CREATE', r.body.data.calendar_id)).toMatchObject({ new_values: { entry_type: 'Exemption' } });
    expect((await as(u.paul).get(`/api/v1/calendar?from=${past}`)).body.data).toEqual([]); // private, like leave
    expect((await drop(r)).status).toBe(204);
    expect(await lastAudit('CALENDAR_DELETE', r.body.data.calendar_id)).not.toBeNull();
  });

  test('today: dashboards, missing list and automatic reminders agree', async () => {
    const at = { date_from: today, date_to: today };
    const exemption = await calendar(u.management, { ...at, entry_type: 'Exemption', employee_id: u.john.id });
    const team = (await as(u.fsLead).get('/api/v1/dashboards/team')).body.data;
    expect(names(team.missing_daily_submission_today)).toEqual(['FS Lead']);
    expect(team.daily_submissions_today).toEqual({ date: today, expected: 1, submitted: 0, pending: 1, missing: 0, on_leave: 0, exempt: 1, non_working: 0, not_required: 0 });
    expect(names((await missing(u.fsLead, today)).employees)).toEqual(['FS Lead']);
    expect((await as(u.management).get('/api/v1/dashboards/management')).body.data.daily_submissions_today).toMatchObject({ expected: 5, pending: 5, missing: 0, exempt: 1, not_required: 3 });
    expect((await as(u.john).get('/api/v1/dashboards/me')).body.data.daily_submission_status_today).toBe('Exempt');
    // an exempt person gets no other reminder either
    const custom = await as(u.fsLead).post('/api/v1/reminders', { type: 'custom', message: 'Hello', employee_ids: [u.john.id] });
    expect(custom.body.data).toMatchObject({ sent_count: 0, skipped: [{ reason: 'EXEMPT' }] });

    await setting(u.admin, 'reminders.dailyUpdate', { enabled: true, time: '18:00' });
    await runDailyUpdateReminder(new Date(`${today}T23:59:00Z`));
    expect(await prisma.reminder_log.count({ where: { recipient_id: u.john.id } })).toBe(0);
    expect(await prisma.reminder_log.count({ where: { recipient_id: u.paul.id } })).toBe(1);
    await setting(u.admin, 'reminders.dailyUpdate', { enabled: false, time: '18:00' });

    const holiday = await calendar(u.management, { ...at, entry_type: 'Holiday' });
    const off = (await as(u.fsLead).get('/api/v1/dashboards/team')).body.data;
    expect(off.missing_daily_submission_today).toEqual([]);
    await drop(holiday);
    await drop(exemption);
  });

  test('the automatic overdue message is off until it is switched on, and skips exempt people', async () => {
    const t = await mk(u.paul, { task_title: 'Overdue one', assigned_to: u.paul.id, task_date: addDays(today, -9), due_date: addDays(today, -2) });
    const told = (user) => prisma.notifications.count({ where: { employee_id: user.id, title: `${t.task_number} is overdue` } });
    expect(await runScheduledOverdueCheck()).toBe('off');
    expect(await told(u.paul)).toBe(0);
    const e = await calendar(u.management, { date_from: today, date_to: today, entry_type: 'Exemption', employee_id: u.paul.id });
    await runOverdueCheck();
    expect([await told(u.paul), await told(u.x3Lead)]).toEqual([0, 1]);
    await drop(e);
  });
});

describe('Several roles', () => {
  const put = (user, id, body) => as(user).put(`/api/v1/employees/${id}/roles`, body);
  const held = (r) => r.body.data.roles.map((x) => x.role_name);
  const id = () => u.outsider.id;

  test('changing the primary role keeps the secondary ones', async () => {
    let r = await put(u.management, id(), { role_ids: [roles['Team Lead'], roles['Scrum Master']], primary_role_id: roles['Team Lead'] });
    expect(held(r)).toEqual(['Team Lead', 'Scrum Master']); // Employee was the primary role and is replaced
    expect(r.body.data).toMatchObject({ primary_role_id: roles['Team Lead'], api_role: 'TEAM_LEAD', kept_roles: [] });

    r = await put(u.management, id(), { role_ids: [roles.Management] }); // what the Edit employee form sends
    expect(held(r)).toEqual(['Management', 'Scrum Master']);
    expect(r.body.data.kept_roles).toEqual([{ role_id: roles['Scrum Master'], role_name: 'Scrum Master' }]);
    expect((await lastAudit('EMPLOYEE_ROLE_CHANGE', id())).new_values).toMatchObject({ primary_role: 'Management', removed: ['Team Lead'], kept: ['Scrum Master'] });

    r = await put(u.management, id(), { role_ids: [roles.Employee] }); // a demotion really takes the access away
    expect(held(r)).toEqual(['Employee', 'Scrum Master']);
    expect(r.body.data.api_role).toBe('SCRUM_MASTER');
  });

  test('a secondary role goes only when it is named, by someone who may', async () => {
    const remove = { role_ids: [roles.Employee], remove_role_ids: [roles['Scrum Master']] };
    expect((await put(u.fsLead, id(), remove)).status).toBe(403);
    expect((await put(u.management, id(), { role_ids: [roles.Employee], remove_role_ids: [roles.Employee] })).status).toBe(400);
    expect((await put(u.management, id(), { role_ids: [roles.Employee], primary_role_id: roles.Management })).status).toBe(400);
    expect(held(await as(u.admin).get(`/api/v1/employees/${id()}`))).toEqual(['Employee', 'Scrum Master']); // nothing half done
    const r = await put(u.management, id(), remove);
    expect(held(r)).toEqual(['Employee']);
    // still no way to grant Administrator
    expect((await put(u.management, id(), { role_ids: [roles.Administrator] })).status).toBe(403);
  });

  test('one person can be Team Lead of one team and Scrum Master of another', async () => {
    await put(u.management, u.x3Lead.id, { role_ids: [roles['Team Lead'], roles['Scrum Master']] });
    await as(u.management).put(`/api/v1/employees/${u.x3Lead.id}/scrum-teams`, { team_ids: [teams.fs.team_id] });
    const me = (await as(u.x3Lead).get('/api/v1/auth/me')).body;
    expect(me).toMatchObject({ role: 'TEAM_LEAD', managed_team_ids: [teams.x3.team_id], scrum_team_ids: [teams.fs.team_id] });
    expect(me.viewable_team_ids.sort()).toEqual([teams.x3.team_id, teams.fs.team_id].sort());
    expect(me.roles.map((r) => r.api_role)).toEqual(['TEAM_LEAD', 'SCRUM_MASTER']);
    const seen = (await as(u.x3Lead).get('/api/v1/dashboards/team')).body.data.teams.map((t) => t.team_name).sort();
    expect(seen).toEqual(['Full Stack', 'X3']);
    // full rights on the led team, view only on the other
    const theirs = await mk(u.john, { task_title: 'Watched only', assigned_to: u.john.id });
    expect((await as(u.x3Lead).get(`/api/v1/tasks/${theirs.task_id}`)).body.data.permissions).toMatchObject({ can_edit: false, can_assign: false });
    const leave = (e) => as(u.x3Lead).post('/api/v1/calendar', { entry_type: 'Leave', employee_id: e.id, date_from: addDays(today, 30), date_to: addDays(today, 30), title: 'Leave' });
    expect([(await leave(u.paul)).status, (await leave(u.john)).status]).toEqual([201, 403]);
  });
});

describe('Configuration rights', () => {
  const daily = { enabled: false, time: '17:00' };

  test('Administrators change the weekly days off; the change is audited with the previous value', async () => {
    const r = await setting(u.opsAdmin, 'calendar.weeklyOffDays', [6, 0, 6]);
    expect(r.status).toBe(200);
    expect(r.body.data.setting_value).toEqual([0, 6]);
    expect(await lastAudit('SETTING_UPDATE')).toMatchObject({
      actor_employee_id: u.opsAdmin.id, old_values: { setting_key: 'calendar.weeklyOffDays', setting_value: [] }, new_values: { setting_value: [0, 6] },
    });
    expect((await setting(u.opsAdmin, 'calendar.weeklyOffDays', [7])).status).toBe(422);
    for (const user of [u.management, u.fsLead, u.john]) expect((await setting(user, 'calendar.weeklyOffDays', [])).status).toBe(403);
    await setting(u.admin, 'calendar.weeklyOffDays', []);
  });

  test('automatic reminders: Super Admin, and Administrators only when named by one', async () => {
    const writable = async () => Object.fromEntries((await as(u.opsAdmin).get('/api/v1/settings')).body.data.map((s) => [s.setting_key, s.writable]));
    expect(await writable()).toEqual({ 'calendar.weeklyOffDays': true, 'reminders.overdue': false, 'reminders.dailyUpdate': false, 'reminders.escalation': false });
    expect((await setting(u.opsAdmin, 'reminders.dailyUpdate', daily)).status).toBe(403);
    expect((await setting(u.opsAdmin, 'reminders.administrators', [u.opsAdmin.id])).status).toBe(403); // not by themselves
    expect((await setting(u.admin, 'reminders.administrators', [u.management.id])).status).toBe(400); // not an Administrator

    expect((await setting(u.admin, 'reminders.administrators', [u.opsAdmin.id])).status).toBe(200);
    expect(Object.values(await writable()).every(Boolean)).toBe(true);
    expect((await as(u.opsAdmin).get('/api/v1/auth/me')).body.permissions).toContain('settings:reminders');
    expect((await setting(u.opsAdmin, 'reminders.dailyUpdate', daily)).status).toBe(200);
    expect(await lastAudit('SETTING_UPDATE')).toMatchObject({ actor_employee_id: u.opsAdmin.id, new_values: { setting_key: 'reminders.dailyUpdate', setting_value: daily } });
    expect((await setting(u.opsAdmin, 'task.claimEnabled', false)).status).toBe(403); // nothing else

    await setting(u.admin, 'reminders.administrators', []);
    expect((await setting(u.opsAdmin, 'reminders.dailyUpdate', daily)).status).toBe(403);
  });

  test('every automatic reminder is off by default', async () => {
    await prisma.application_settings.deleteMany({ where: { setting_key: { startsWith: 'reminders.' } } });
    const all = (await as(u.admin).get('/api/v1/settings')).body.data.filter((s) => ['reminders.overdue', 'reminders.dailyUpdate', 'reminders.escalation'].includes(s.setting_key));
    expect(all.map((s) => s.setting_value.enabled)).toEqual([false, false, false]);
  });
});

test('team dashboard: open and pending-verification counts match the task list, within the scope', async () => {
  for (const [title, status] of [['Verify me', 'Ready_for_Testing'], ['Being tested', 'Testing'], ['Done', 'Completed'], ['Dropped', 'Cancelled']]) {
    const t = await mk(u.john, { task_title: title, assigned_to: u.john.id });
    expect((await as(u.john).post(`/api/v1/tasks/${t.task_id}/status`, { status })).status).toBe(200);
  }
  const d = (await as(u.fsLead).get('/api/v1/dashboards/team')).body.data;
  expect(d.teams.map((t) => t.team_name)).toEqual(['Full Stack']);
  const [team] = d.teams;
  expect(team.pending_verification_tasks).toBe(2);
  expect(team.total_tasks - team.open_tasks).toBe(2); // the completed and the cancelled one
  expect(d.summary).toMatchObject({ open_tasks: team.open_tasks, pending_verification_tasks: 2, total_tasks: team.total_tasks });
  for (const k of ['open_tasks', 'pending_verification_tasks']) {
    expect((await as(u.fsLead).get(`/api/v1${team.drilldown[k]}`)).body.meta.total).toBe(team[k]);
  }
  expect((await as(u.fsLead).get(`/api/v1/dashboards/team?team_id=${teams.x3.team_id}`)).status).toBe(403);
  expect((await as(u.john).get('/api/v1/dashboards/team')).status).toBe(403);
  const all = (await as(u.management).get('/api/v1/dashboards/management')).body.data;
  expect(all.summary.pending_verification_tasks).toBe(2);
  expect((await as(u.management).get(`/api/v1${all.summary.drilldown.open_tasks}`)).body.meta.total).toBe(all.summary.open_tasks);
});

test('db/010 can run again without changing anything', async () => {
  const { Client } = require('pg');
  const url = new URL(process.env.DATABASE_URL);
  url.searchParams.delete('schema');
  const db = new Client({ connectionString: url.toString() });
  await db.connect();
  const state = async () => (await db.query('SELECT (SELECT json_agg(r ORDER BY employee_role_id) FROM tema_nexus.employee_roles r) AS roles, (SELECT json_agg(c ORDER BY calendar_id) FROM tema_nexus.work_calendar c) AS calendar')).rows;
  const before = await state();
  await db.query(fs.readFileSync(path.join(__dirname, '../db/010_roles_calendar_corrections.sql'), 'utf8'));
  expect(await state()).toEqual(before);
  await db.end();
});
