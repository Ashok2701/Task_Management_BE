'use strict';

/**
 * Review feedback (Dec 2026): department mapping, clickable counts, client standup summary,
 * remaining effort, latest update / overdue duration, standup outlook, activity trends.
 */
const { resetDb, seedOrg, as, clearTokens, prisma } = require('./helpers');

let org;
const today = new Date().toISOString().slice(0, 10);
const daysAgo = (n) => new Date(Date.now() - n * 86400000).toISOString().slice(0, 10);
const T = {};

beforeAll(async () => {
  await resetDb();
  clearTokens();
  org = await seedOrg();
  const mk = async (user, body) => (await as(user).post('/api/v1/tasks', { confirm_duplicate: true, ...body })).body.data;
  // John (Full Stack): one overdue Coke task with an estimate, one blocked task, one done
  T.overdue = await mk(org.users.john, {
    task_title: 'Coke invoice export',
    client_id: org.client.client_id,
    assigned_to: org.users.john.id,
    task_date: daysAgo(10),
    due_date: daysAgo(3),
    estimated_hours: 16,
  });
  T.blocked = await mk(org.users.john, { task_title: 'Route planner map tiles', assigned_to: org.users.john.id });
  await as(org.users.john).post(`/api/v1/tasks/${T.blocked.task_id}/status`, { status: 'Blocked', blocker_reason: 'Waiting for map API key' });
  T.done = await mk(org.users.john, { task_title: 'Login page polish', client_id: org.client.client_id, assigned_to: org.users.john.id });
  await as(org.users.john).post(`/api/v1/tasks/${T.done.task_id}/status`, { status: 'Completed' });
  // Paul (X3)
  T.x3 = await mk(org.users.paul, { task_title: 'X3 label layout', assigned_to: org.users.paul.id });

  // An imported, already-completed sheet row: closed_at missing, only actual_completion_date (old import)
  const created = new Date(`${daysAgo(2)}T09:00:00Z`);
  T.imported = await prisma.tasks.create({
    data: {
      task_title: 'Imported sheet row',
      created_by: org.users.john.id,
      assigned_to: org.users.john.id,
      team_id: org.teams.fs.team_id,
      client_id: org.client.client_id,
      status: 'Completed',
      percentage_completed: 100,
      source: 'Import',
      task_date: new Date(`${daysAgo(2)}T00:00:00Z`),
      actual_completion_date: created,
      created_at: created,
    },
  });
  // A team that belongs to no department (what db/002 created in production)
  T.mobile = await prisma.teams.create({ data: { team_name: 'Mobile' } });
});
afterAll(() => prisma.$disconnect());

describe('Department dashboard', () => {
  test('management sees Full Stack under Engineering and teams without a department', async () => {
    const res = await as(org.users.management).get('/api/v1/dashboards/department');
    expect(res.status).toBe(200);
    const eng = res.body.data.departments.find((d) => d.department_name === 'Engineering');
    expect(eng.teams.map((t) => t.team_name)).toEqual(['Full Stack']);
    expect(eng.totals.total_tasks).toBe(4);
    expect(eng.drilldown.total_tasks).toBe(`/tasks?department_id=${org.depts.eng.department_id}&bucket=all`);
    expect(res.body.data.teams_without_department.map((t) => t.team_name)).toEqual(['Mobile']);
  });

  test('department head: own department only; employees forbidden', async () => {
    const res = await as(org.users.deptHead).get('/api/v1/dashboards/department');
    expect(res.status).toBe(200);
    expect(res.body.data.departments.map((d) => d.department_name)).toEqual(['Engineering']);
    expect(res.body.data.teams_without_department).toBeUndefined();
    expect((await as(org.users.deptHead).get(`/api/v1/dashboards/department?department_id=${org.depts.erp.department_id}`)).status).toBe(403);
    expect((await as(org.users.john).get('/api/v1/dashboards/department')).status).toBe(403);
  });

  test('department drill-down lists the same tasks', async () => {
    const res = await as(org.users.management).get(`/api/v1/tasks?department_id=${org.depts.eng.department_id}&bucket=all&limit=100`);
    expect(res.body.meta.total).toBe(4);
  });
});

describe('Clickable dashboard counts', () => {
  test('every management count drills down to exactly that many tasks', async () => {
    const dash = (await as(org.users.management).get('/api/v1/dashboards/management')).body.data;
    const check = async (row) => {
      for (const [field, url] of Object.entries(row.drilldown)) {
        const res = await as(org.users.management).get(`/api/v1${url}&limit=100`);
        expect(res.status).toBe(200);
        expect([field, res.body.meta.total]).toEqual([field, Number(row[field])]);
      }
    };
    await check(dash.summary);
    for (const t of dash.teams) await check(t);
    for (const c of dash.clients_with_open_work) await check(c);
    expect(dash.summary.drilldown.overdue_tasks).toBe('/tasks?bucket=overdue');
    expect(dash.teams.find((t) => t.team_name === 'Full Stack').task_filter).toEqual({ team_id: org.teams.fs.team_id });
  });

  test('team dashboard employee rows drill down by assignee', async () => {
    const dash = (await as(org.users.fsLead).get('/api/v1/dashboards/team')).body.data;
    const john = dash.employees.find((e) => e.employee_id === org.users.john.id);
    const res = await as(org.users.fsLead).get(`/api/v1${john.drilldown.total_tasks}&limit=100`);
    expect(res.body.meta.total).toBe(Number(john.total_tasks));
  });
});

describe('Latest update and overdue duration', () => {
  test('task list shows overdue days and the latest update', async () => {
    await as(org.users.john).post(`/api/v1/tasks/${T.overdue.task_id}/updates`, { update_text: 'Export mapping done', progress_percentage: 25, hours_spent: 4 });
    await as(org.users.john).post(`/api/v1/tasks/${T.overdue.task_id}/updates`, { update_text: 'CSV layout agreed with Coke', hours_spent: 2 });
    const res = await as(org.users.john).get('/api/v1/tasks?bucket=overdue');
    expect(res.body.data).toHaveLength(1);
    const t = res.body.data[0];
    expect(t.overdue_days).toBe(3);
    expect(t.latest_update.update_text).toBe('CSV layout agreed with Coke');
    expect(t.latest_update.employee.employee_name).toBe('John');
    expect(t.days_since_last_update).toBe(0);
    expect(t.planning.estimated_hours).toBe(16);
    const other = (await as(org.users.john).get(`/api/v1/tasks/${T.blocked.task_id}`)).body.data;
    expect(other).toMatchObject({ overdue_days: 0, latest_update: null, is_overdue: false });
  });
});

describe('Remaining effort', () => {
  test('planning endpoint: assignee sets remaining hours; outsiders cannot', async () => {
    const res = await as(org.users.john).put(`/api/v1/tasks/${T.blocked.task_id}/planning`, {
      estimated_hours: 10,
      remaining_hours: 6,
      expected_completion_date: daysAgo(-5),
      next_action: 'Ask client for API key',
    });
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ remaining_hours: 6, next_action: 'Ask client for API key' });
    expect((await as(org.users.paul).put(`/api/v1/tasks/${T.blocked.task_id}/planning`, { remaining_hours: 1 })).status).toBe(404);
    expect((await as(org.users.john).put(`/api/v1/tasks/${T.blocked.task_id}/planning`, {})).status).toBe(422);
  });

  test('team dashboard and workload report: reported remaining hours, else estimate x (100 - %)', async () => {
    // overdue task: 16h estimate at 25% -> 12h; blocked task: 6h reported -> 18h total
    const dash = (await as(org.users.fsLead).get('/api/v1/dashboards/team')).body.data;
    const john = dash.employees.find((e) => e.employee_id === org.users.john.id);
    expect(john).toMatchObject({ open_tasks: 2, remaining_effort_hours: 18, remaining_effort_days: 2.3, unestimated_open_tasks: 0, hours_logged_last_7_days: 6 });
    const w = await as(org.users.fsLead).get('/api/v1/reports/workload');
    expect(w.status).toBe(200);
    expect(w.body.data.rows.map((r) => r.employee_name)).toEqual(['John', 'FS Lead']);
    const csv = await as(org.users.fsLead).get('/api/v1/reports/workload?format=csv');
    expect(csv.text.split('\n')[0]).toContain('remaining_effort_hours');
  });
});

describe('Daily work updates for standups', () => {
  test('submission task updates carry next action and expected date; report shows them with blockers', async () => {
    const sub = await as(org.users.john).post('/api/v1/submissions', {
      work_in_progress: 'Coke export',
      plan_for_tomorrow: 'Finish CSV export',
      task_updates: [
        { task_id: T.overdue.task_id, update_text: 'Export started', hours_spent: 3, remaining_hours: 5, expected_completion_date: daysAgo(-2), next_action: 'Share sample file with Coke' },
      ],
    });
    expect(sub.status).toBe(201);
    const res = await as(org.users.fsLead).get(`/api/v1/reports/daily-updates?from=${today}&to=${today}`);
    const row = res.body.data.rows.find((r) => r.employee_id === org.users.john.id);
    expect(row.hours_logged).toBe(9);
    // plan for tomorrow first, then each open task's next action by expected completion date
    expect(row.next_planned_activities.split('\n')).toEqual([
      'Finish CSV export',
      `${T.overdue.task_number}: Share sample file with Coke`,
      `${T.blocked.task_number}: Ask client for API key`,
    ]);
    expect(row.blocked_tasks).toEqual([expect.objectContaining({ task_number: T.blocked.task_number, blocker_reason: 'Waiting for map API key' })]);
    const outlook = row.open_tasks_outlook.find((t) => t.task_id === T.overdue.task_id);
    expect(outlook).toMatchObject({ expected_completion_date: `${daysAgo(-2)}T00:00:00.000Z`, remaining_hours: 5, overdue_days: 3 });
  });
});

describe('Client-wise daily standup', () => {
  test('groups the day\'s work per client with blockers and people', async () => {
    const res = await as(org.users.management).get(`/api/v1/reports/client-standup?date=${today}`);
    expect(res.status).toBe(200);
    const coke = res.body.data.clients.find((c) => c.client_name === 'Coke');
    expect(coke.counts).toMatchObject({ worked_on: 2, completed_on_day: 1, open_tasks: 1, overdue_tasks: 1 });
    expect(coke.employees.map((e) => e.employee_name)).toEqual(['John']);
    expect(coke.worked_on.find((t) => t.task_id === T.overdue.task_id)).toMatchObject({ update_text: 'Export started', overdue_days: 3 });
    const none = res.body.data.clients.find((c) => c.client_name === 'No client');
    expect(none.blockers).toEqual([expect.objectContaining({ blocker_reason: 'Waiting for map API key' })]);
    // imported sheet rows count on their sheet date
    const past = await as(org.users.management).get(`/api/v1/reports/client-standup?date=${daysAgo(2)}`);
    expect(past.body.data.clients.find((c) => c.client_name === 'Coke').counts).toMatchObject({ worked_on: 1, completed_on_day: 1 });
  });

  test('team lead sees only their teams; employees forbidden', async () => {
    const res = await as(org.users.x3Lead).get(`/api/v1/reports/client-standup?date=${today}`);
    expect(res.body.data.clients.map((c) => c.client_name)).toEqual(['No client']);
    expect((await as(org.users.john).get('/api/v1/reports/client-standup')).status).toBe(403);
  });
});

describe('Activity trends', () => {
  test('completions count imported tasks without closed_at; submissions and hours per day', async () => {
    const res = await as(org.users.management).get('/api/v1/reports/trends');
    expect(res.status).toBe(200);
    expect(res.body.data.rows).toHaveLength(30);
    const byDay = Object.fromEntries(res.body.data.rows.map((r) => [r.date, r]));
    expect(byDay[daysAgo(2)]).toMatchObject({ tasks_completed: 1, tasks_created: 1 });
    expect(byDay[today]).toMatchObject({ tasks_completed: 1, daily_submissions: 1, task_updates: 3, hours_logged: 9 });
    expect(res.body.data.last_activity_date).toBe(today);
    const lead = await as(org.users.x3Lead).get('/api/v1/reports/trends');
    expect(lead.body.data.totals).toMatchObject({ tasks_completed: 0, daily_submissions: 0 });
    expect((await as(org.users.management).get('/api/v1/reports/trends?from=2020-01-01&to=2026-01-01')).status).toBe(422);
  });

  test('task report counts imported completions too', async () => {
    const res = await as(org.users.management).get(`/api/v1/reports/tasks?group_by=client&from=${daysAgo(5)}`);
    expect(res.body.data.rows.find((r) => r.label === 'Coke').completed).toBe(2);
  });
});
