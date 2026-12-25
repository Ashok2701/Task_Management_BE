'use strict';

/**
 * Last corrections before Phase 1 UAT: missing and pending days, people who do not have to report,
 * the employee filters of the reports, and the protection of roles. ZZ-TEST data only, in the
 * business time zone of the live server.
 */
process.env.APP_TIMEZONE = 'Asia/Kolkata';
const { prisma, resetDb, seedOrg, as, clearTokens } = require('./helpers');
const { businessDate, asDate, addDays } = require('../src/utils/dates');
const compliance = require('../src/modules/submissions/compliance.service');
const { build } = require('../src/docs/openapi');

const today = businessDate();
const yesterday = addDays(today, -1);
const from = addDays(today, -5);
let org, u, teams;

const get = async (user, url, status = 200) => {
  const r = await as(user).get(`/api/v1${url}`);
  if (r.status !== status) throw new Error(`${url}: ${r.status} ${JSON.stringify(r.body)}`);
  return r.body;
};
const names = (rows) => [...new Set(rows.map((r) => r.employee_name))].sort();
const submit = (e, day) => prisma.daily_submissions.create({ data: { employee_id: e.id, submission_date: asDate(day), completed_work: 'ZZ-TEST', submitted_at: new Date(`${day}T10:00:00Z`), first_submitted_at: new Date(`${day}T10:00:00Z`) } });
const task = (title, owner, extra = {}) => prisma.tasks.create({ data: { task_title: `ZZ-TEST ${title}`, created_by: u.management.id, assigned_to: owner.id, team_id: teams.fs.team_id, status: 'Assigned', ...extra } });
const work = (t, e, hours, day) => prisma.task_updates.create({ data: { task_id: t.task_id, employee_id: e.id, update_text: 'ZZ-TEST', hours_spent: hours, work_date: asDate(day) } });

beforeAll(async () => {
  await resetDb();
  org = await seedOrg();
  ({ users: u, teams } = org);
  clearTokens();
  await prisma.employees.updateMany({ data: { created_at: asDate(addDays(today, -400)) } });
  await prisma.application_settings.create({ data: { setting_key: 'calendar.weeklyOffDays', setting_value: [] } });
});
afterAll(() => prisma.$disconnect());

describe('V1: missing and pending', () => {
  beforeAll(async () => {
    const t = await task('Hours', u.john);
    for (let n = 1; n <= 5; n += 1) {
      await submit(u.fsLead, addDays(today, -n)); // nothing missing, only today still open
      if (n > 2) await submit(u.john, addDays(today, -n)); // two days missing
    }
    await work(t, u.john, 3, yesterday); // work logged, day never submitted
    await work(t, u.fsLead, 1, today); // work logged today, not submitted yet
  });

  test.each(['submission-compliance', 'submissions'])('/reports/%s: every count equals its list, up to and including today', async (report) => {
    const field = report === 'submissions' ? 'days_missing' : 'missing';
    for (const user of [u.fsLead, u.management]) {
      const { rows } = (await get(user, `/reports/${report}?from=${from}&to=${today}`)).data;
      expect(rows.length).toBeGreaterThan(1);
      for (const r of rows) {
        for (const k of [field, 'pending_today']) {
          const list = await get(user, `${r.drilldown[k]}&page=1&pageSize=100`);
          expect([r.employee_name, k, list.meta.total]).toEqual([r.employee_name, k, r[k]]);
          expect(list.data.every((d) => (k === 'pending_today' ? d.date === today : d.date < today))).toBe(true);
        }
      }
      expect(rows.find((r) => r.employee_name === 'FS Lead')).toMatchObject({ [field]: 0, pending_today: 1, expected_days: 5 });
      expect(rows.find((r) => r.employee_name === 'John')).toMatchObject({ [field]: 2, pending_today: 1, expected_days: 5 });
    }
  });

  test('missing list and dashboards tell pending and missing apart', async () => {
    const now = (await get(u.fsLead, `/submissions/missing?date=${today}`)).data;
    expect(now).toMatchObject({ count: 2, missing_count: 0, pending_count: 2 });
    expect(now.employees.map((e) => [e.employee_name, e.status])).toEqual([['FS Lead', 'InProgress'], ['John', 'Pending']]);
    const past = (await get(u.fsLead, `/submissions/missing?date=${yesterday}`)).data;
    expect(past).toMatchObject({ count: 1, missing_count: 1, pending_count: 0, employees: [{ employee_name: 'John', status: 'Missing' }] });
    expect((await get(u.fsLead, '/dashboards/team')).data.daily_submissions_today).toMatchObject({ expected: 2, submitted: 0, pending: 2, missing: 0 });
  });

  test('a day turns from pending to missing at midnight in the business time zone, not in UTC', async () => {
    const at = async (time) => {
      jest.useFakeTimers({ now: new Date(time), doNotFake: ['nextTick', 'setImmediate', 'clearImmediate', 'setInterval', 'clearInterval', 'setTimeout', 'clearTimeout', 'queueMicrotask', 'hrtime', 'performance'] });
      try {
        const rows = await compliance.dailyStatus({ from: yesterday, to: today, employeeIds: [u.paul.id] });
        return rows.map((r) => [r.date, r.status]);
      } finally {
        jest.useRealTimers();
      }
    };
    expect(await at(`${yesterday}T18:29:00Z`)).toEqual([[yesterday, 'Pending']]); // 23:59 in India
    expect(await at(`${yesterday}T18:31:00Z`)).toEqual([[today, 'Pending'], [yesterday, 'Missing']]); // 00:01, still yesterday in UTC
  });

  test('days to come are neither pending nor missing; planned leave is shown', async () => {
    const next = addDays(today, 1);
    const leave = await as(u.management).post('/api/v1/calendar', { entry_type: 'Leave', employee_id: u.john.id, date_from: next, date_to: next, title: 'ZZ-TEST' });
    const { data } = await get(u.fsLead, `/submissions/status?from=${today}&to=${addDays(today, 2)}&page=1&pageSize=100`);
    expect(data.filter((r) => r.date > today).map((r) => [r.date, r.employee_name, r.status])).toEqual([[next, 'John', 'OnLeave']]);
    await as(u.management).del(`/api/v1/calendar/${leave.body.data.calendar_id}`);
  });

  test('the link still works for a report over a whole year', async () => {
    const { rows } = (await get(u.fsLead, `/reports/submissions?from=${addDays(today, -300)}&to=${today}`)).data;
    const john = rows.find((r) => r.employee_name === 'John');
    expect((await get(u.fsLead, `${john.drilldown.days_missing}&pageSize=1`)).meta.total).toBe(john.days_missing);
    await get(u.fsLead, `/submissions/status?from=${addDays(today, -300)}&to=${today}`, 422); // for everybody the limit stays
  });
});

describe('V2: people who do not have to report', () => {
  const set = (value) => as(u.opsAdmin).patch(`/api/v1/employees/${u.john.id}`, { daily_reporting_required: value });
  beforeAll(() => set(false));
  afterAll(() => set(null));
  const span = `from=${from}&to=${today}&page=1&pageSize=100`;

  test('team, department, employee and no filter give the same days', async () => {
    const days = async (user, filter) => (await get(user, `/submissions/status?${span}${filter}`)).data.filter((r) => r.employee_id === u.john.id).map((r) => [r.date, r.status]);
    const expected = [0, 1, 2, 3, 4, 5].map((n) => [addDays(today, -n), n > 2 ? 'Submitted' : 'NotRequired']);
    for (const user of [u.fsLead, u.management]) {
      for (const filter of ['', `&team_id=${teams.fs.team_id}`, `&department_id=${org.depts.eng.department_id}`, `&employee_id=${u.john.id}`]) expect(await days(user, filter)).toEqual(expected);
    }
    const team = await get(u.fsLead, `/submissions/status?${span}&team_id=${teams.fs.team_id}`);
    expect(team.meta.counts.NotRequired).toBe(3);
    const csv = await as(u.fsLead).get(`/api/v1/submissions/status?${span}&format=csv`);
    expect(csv.text.match(/NotRequired/g)).toHaveLength(3);
    expect(await days(u.x3Lead, '')).toEqual([]); // another team's lead still sees nothing
  });

  test('they stay out of missing, the compliance figures and reminders', async () => {
    expect((await get(u.fsLead, `/submissions/missing?date=${yesterday}`)).data).toMatchObject({ count: 0, not_required: [{ employee_name: 'John' }] });
    expect(names((await get(u.fsLead, `/reports/submission-compliance?from=${from}&to=${today}`)).data.rows)).toEqual(['FS Lead']);
    const own = (await get(u.fsLead, `/reports/submissions?from=${from}&to=${today}`)).data.rows.find((r) => r.employee_name === 'John');
    expect(own).toMatchObject({ days_submitted: 3, expected_days: 0, days_missing: 0, pending_today: 0 });
    const preview = await as(u.fsLead).post('/api/v1/reminders', { type: 'daily_update', date: yesterday, dry_run: true });
    expect(preview.body.data.skipped).toContainEqual(expect.objectContaining({ employee_id: u.john.id, reason: 'NOT_REQUIRED' }));
    expect(await prisma.reminder_log.count()).toBe(0);
  });
});

describe('V3: the employee filters', () => {
  let mine, theirs;
  beforeAll(async () => {
    const at = { client_id: org.client.client_id };
    mine = await task('Owned by Lead', u.fsLead, { ...at, is_blocked: true, blocker_reason: 'x', status: 'Blocked' });
    theirs = await task('Owned by Olga', u.outsider, at);
    await work(theirs, u.fsLead, 2, yesterday); // the lead works on a task Olga owns
    await prisma.task_dependencies.create({ data: { main_task_id: theirs.task_id, dependency_team_id: teams.x3.team_id, allocated_employee_id: u.paul.id, dependency_description: 'ZZ-TEST', assigned_by: u.management.id } });
  });
  const params = () => build().paths;
  const q = (e) => `employee_id=${e.id}&client_id=${org.client.client_id}`;

  test('assigned_to gives exactly the result of employee_id wherever both exist', async () => {
    const both = Object.entries(params()).filter(([p, x]) => p.startsWith('/reports/') && ['employee_id', 'assigned_to'].every((n) => x.get.parameters.some((y) => y.name === n)));
    expect(both.length).toBe(11);
    for (const [path] of both) {
      const extra = path === '/reports/dependencies' ? u.paul : u.fsLead;
      const one = (await get(u.management, `${path}?employee_id=${extra.id}`)).data;
      expect((await get(u.management, `${path}?assigned_to=${extra.id}`)).data).toEqual(one);
      expect((await get(u.management, `${path}?assigned_to=${u.outsider.id}&employee_id=${extra.id}`)).data).toEqual(one);
    }
  });

  test('each report means the employee its description says', async () => {
    const data = async (url) => (await get(u.management, url)).data;
    expect((await data(`/reports/tasks?${q(u.fsLead)}`)).totals.open).toBe(1); // the owner
    const effort = async (e) => (await data(`/reports/effort?group_by=task&${q(e)}`)).rows.map((r) => [r.key, r.actual_hours]);
    expect(await effort(u.fsLead)).toEqual([[mine.task_id, 0]]);
    expect(await effort(u.outsider)).toEqual([[theirs.task_id, 2]]); // her task, hours of the lead
    expect(await data(`/work-logs/summary?from=${from}&to=${today}&${q(u.fsLead)}`)).toMatchObject({ total_hours: 2 }); // who logged it
    expect(await data(`/work-logs/summary?from=${from}&to=${today}&${q(u.outsider)}`)).toMatchObject({ total_hours: 0 });
    expect((await data(`/reports/trends?from=${from}&to=${today}&${q(u.fsLead)}`)).totals).toMatchObject({ tasks_created: 1, task_updates: 1, hours_logged: 2 });
    expect((await data(`/reports/dependencies?${q(u.paul)}`)).totals.received).toBe(1); // the person it is allocated to
    expect((await data(`/reports/dependencies?${q(u.outsider)}`)).totals.received).toBe(0); // not the owner of the main task
    expect((await data(`/reports/blockers?${q(u.paul)}`)).counts).toMatchObject({ task: 0, dependency: 1 });
    expect((await data(`/reports/blockers?${q(u.fsLead)}`)).counts).toMatchObject({ task: 1, dependency: 0 });
    // changed by the database user or somebody else: the history follows the owner of the task
    expect(new Set((await data(`/reports/task-history?${q(u.fsLead)}`)).rows.map((r) => r.task_number)).size).toBe(1);
  });

  test('OpenAPI describes both filters on every report that has them', () => {
    for (const [path, x] of Object.entries(params())) {
      if (!/^\/(reports|submissions|work-logs)/.test(path) || !x.get) continue;
      for (const y of x.get.parameters.filter((z) => ['employee_id', 'assigned_to'].includes(z.name))) expect([path, y.name, (y.description || '').length > 20]).toEqual([path, y.name, true]);
    }
  });
});

describe('Roles', () => {
  const role = {};
  const url = (e) => `/api/v1/employees/${e.id}`;
  const roles = (actor, e, body) => as(actor).put(`${url(e)}/roles`, body);
  const held = async (e) => (await prisma.employee_roles.findMany({ where: { employee_id: e.id }, select: { role: { select: { role_name: true } } } })).map((r) => r.role.role_name).sort();
  const superAdmins = () => prisma.employees.count({ where: { account_status: 'Active', deleted_at: null, employee_roles: { some: { role_id: role.SuperAdmin } } } });
  const second = async () => {
    await prisma.employees.update({ where: { employee_id: u.outsider.id }, data: { account_status: 'Active', deleted_at: null } });
    await prisma.employee_roles.deleteMany({ where: { employee_id: { in: [u.outsider.id, u.admin.id] } } });
    await prisma.employee_roles.createMany({ data: [u.outsider, u.admin].map((e) => ({ employee_id: e.id, role_id: role.SuperAdmin })) });
    clearTokens();
  };
  beforeAll(async () => {
    await prisma.roles.create({ data: { role_name: 'Scrum Master' } });
    for (const r of await prisma.roles.findMany()) role[r.role_name] = r.role_id;
  });

  test('empty role_ids never leave an employee without a role', async () => {
    await roles(u.management, u.x3Lead, { role_ids: [role['Team Lead'], role['Scrum Master']], primary_role_id: role['Team Lead'] });
    // the call that emptied the roles on the live server
    const r = await roles(u.management, u.x3Lead, { role_ids: [], remove_role_ids: [role['Scrum Master']] });
    expect([r.status, r.body.data.primary_role_id]).toEqual([200, role['Team Lead']]);
    expect(await held(u.x3Lead)).toEqual(['Team Lead']);
    const audits = await prisma.audit_logs.count({ where: { action: 'EMPLOYEE_ROLE_CHANGE' } });
    const none = await roles(u.management, u.x3Lead, { role_ids: [], remove_role_ids: [role['Team Lead']] });
    expect([none.status, none.body.error.code]).toEqual([400, 'ROLE_REQUIRED']);
    expect(await held(u.x3Lead)).toEqual(['Team Lead']);
    expect(await prisma.audit_logs.count({ where: { action: 'EMPLOYEE_ROLE_CHANGE' } })).toBe(audits);
    expect((await roles(u.management, u.x3Lead, { role_ids: [] })).status).toBe(200);
    expect(await held(u.x3Lead)).toEqual(['Team Lead']);
  });

  test('taking Scrum Master away removes the teams, whichever way it is taken', async () => {
    const give = async () => {
      await roles(u.management, u.john, { role_ids: [role.Employee, role['Scrum Master']], primary_role_id: role.Employee });
      return as(u.management).put(`${url(u.john)}/scrum-teams`, { team_ids: [teams.x3.team_id] });
    };
    const state = async () => (await get(u.management, `/employees/${u.john.id}/scrum-teams`)).data;
    expect((await give()).body.data.teams).toHaveLength(1);
    await roles(u.management, u.john, { role_ids: [role['Team Lead']] }); // another change keeps them
    expect((await state()).teams).toHaveLength(1);
    await roles(u.management, u.john, { role_ids: [role.Employee], remove_role_ids: [role['Scrum Master']] });
    expect(await state()).toMatchObject({ has_scrum_master_role: false, teams: [] });
    const log = await prisma.audit_logs.findFirst({ where: { action: 'EMPLOYEE_ROLE_CHANGE', entity_id: u.john.id }, orderBy: { occurred_at: 'desc' } });
    expect(log.new_values).toMatchObject({ removed: expect.arrayContaining(['Scrum Master']), scrum_teams_removed: ['X3'] });
    // given again, it starts without teams
    await roles(u.management, u.john, { role_ids: [role.Employee, role['Scrum Master']], primary_role_id: role['Scrum Master'] });
    expect(await state()).toMatchObject({ has_scrum_master_role: true, teams: [] });
    // as the primary role it goes when another one replaces it
    await as(u.management).put(`${url(u.john)}/scrum-teams`, { team_ids: [teams.x3.team_id] });
    await roles(u.management, u.john, { role_ids: [role.Employee] });
    expect((await state()).teams).toEqual([]);
    expect(await held(u.john)).toEqual(['Employee']);
  });

  test('the last Super Admin cannot be removed, by others or by themselves', async () => {
    expect(await superAdmins()).toBe(1);
    for (const actor of [u.management, u.opsAdmin]) {
      expect((await roles(actor, u.admin, { role_ids: [role.Employee], remove_role_ids: [role.SuperAdmin] })).status).toBe(403);
      expect((await as(actor).patch(url(u.admin), { account_status: 'Inactive' })).status).toBe(403);
      expect((await as(actor).del(url(u.admin))).status).toBe(403);
    }
    expect((await roles(u.admin, u.admin, { role_ids: [role.Employee] })).status).toBe(400);
    expect((await as(u.admin).patch(url(u.admin), { account_status: 'Inactive' })).status).toBe(400);
    expect((await as(u.admin).del(url(u.admin))).status).toBe(400);
    expect(await superAdmins()).toBe(1);
  });

  test('two Super Admins acting on each other at the same moment leave one', async () => {
    const acts = {
      roles: (a, b) => roles(a, b, { role_ids: [role.Employee], remove_role_ids: [role.SuperAdmin] }),
      deactivate: (a, b) => as(a).patch(url(b), { account_status: 'Inactive' }),
      delete: (a, b) => as(a).del(url(b)),
    };
    for (const act of Object.values(acts)) {
      for (let n = 0; n < 4; n += 1) {
        await second();
        await Promise.all([get(u.admin, '/auth/me'), get(u.outsider, '/auth/me')]); // both signed in
        await Promise.all([act(u.admin, u.outsider), act(u.outsider, u.admin)]);
        expect(await superAdmins()).toBe(1);
        await prisma.employees.updateMany({ where: { employee_id: { in: [u.admin.id, u.outsider.id] } }, data: { account_status: 'Active', deleted_at: null } });
      }
    }
    // the guard itself, when the acting account has lost its login in the meantime
    await second();
    const users = require('../src/modules/users/users.service');
    await prisma.employees.update({ where: { employee_id: u.admin.id }, data: { account_status: 'Inactive' } });
    const actor = { id: u.admin.id, role: 'SUPER_ADMIN' };
    const last = { status: 409, code: 'LAST_SUPER_ADMIN' };
    await expect(users.setRoles(actor, u.outsider.id, { role_ids: [role.Employee] }, { actorId: actor.id })).rejects.toMatchObject(last);
    await expect(users.update(actor, u.outsider.id, { account_status: 'Inactive' }, { actorId: actor.id })).rejects.toMatchObject(last);
    await expect(users.remove(actor, u.outsider.id, { actorId: actor.id })).rejects.toMatchObject(last);
    expect(await superAdmins()).toBe(1);
  });
});
