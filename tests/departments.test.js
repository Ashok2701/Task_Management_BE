'use strict';

/** All teams in the ERP department: db/006_fix_dashboard_data.sql, default for new teams, dashboard and filters. */
const fs = require('fs');
const path = require('path');
const { Client } = require('pg');
const { resetDb, seedOrg, as, clearTokens, prisma } = require('./helpers');

const SQL = fs.readFileSync(path.join(__dirname, '../db/006_fix_dashboard_data.sql'), 'utf8');
async function run006(sql = SQL) {
  const url = new URL(process.env.DATABASE_URL);
  url.searchParams.delete('schema');
  const db = new Client({ connectionString: url.toString() });
  await db.connect();
  try {
    await db.query(sql);
  } finally {
    await db.query('ROLLBACK').catch(() => {});
    await db.end();
  }
}
/** Everything the script must leave alone. */
const snapshot = async () => ({
  teams: await prisma.teams.findMany({ select: { team_id: true, team_name: true, team_lead_employee_id: true, is_active: true }, orderBy: { team_id: 'asc' } }),
  people: await prisma.employees.findMany({ select: { employee_id: true, team_id: true, reporting_manager_id: true, account_status: true }, orderBy: { employee_id: 'asc' } }),
  tasks: await prisma.tasks.findMany({ omit: { closed_at: true, closed_by: true }, orderBy: { task_id: 'asc' } }),
  history: await prisma.task_status_history.findMany({ orderBy: { status_history_id: 'asc' } }),
  assignments: await prisma.task_assignments.findMany({ orderBy: { task_assignment_id: 'asc' } }),
  updates: await prisma.task_updates.findMany({ where: { update_source: { not: 'Import' } }, orderBy: { task_update_id: 'asc' } }),
});

let org;
let u;
let erp;
let mobile;
let before;
let imported;
const deptOf = async (id) => (await prisma.teams.findUnique({ where: { team_id: id } })).department_id;

beforeAll(async () => {
  await resetDb();
  clearTokens();
  org = await seedOrg(); // Full Stack is in Engineering, X3 and QA in ERP
  u = org.users;
  erp = org.depts.erp.department_id;
  mobile = await prisma.teams.create({ data: { team_name: 'Mobile' } });
  await prisma.employees.update({ where: { employee_id: u.outsider.id }, data: { department_id: null } });
  for (const [user, title] of [[u.john, 'Portal login'], [u.john, 'Portal menu'], [u.paul, 'X3 labels']]) {
    await as(user).post('/api/v1/tasks', { task_title: title, assigned_to: user.id, confirm_duplicate: true });
  }
  await prisma.tasks.create({ data: { task_title: 'Tracking screen', created_by: u.management.id, team_id: mobile.team_id } });
  // a finished sheet row as the import left it: no closing date, no work entry
  imported = await prisma.tasks.create({
    data: { task_title: 'Sheet row', created_by: u.john.id, assigned_to: u.john.id, team_id: org.teams.fs.team_id, status: 'Completed', percentage_completed: 100, source: 'Import', created_at: new Date('2026-11-02T03:30:00Z'), actual_completion_date: new Date('2026-11-02T12:00:00Z') },
  });
  before = await snapshot();
  await run006();
});
afterAll(() => prisma.$disconnect());

describe('db/006_fix_dashboard_data.sql', () => {
  test('puts every team and its members in the existing ERP department and changes nothing else', async () => {
    expect(await prisma.departments.count({ where: { department_name: 'ERP' } })).toBe(1);
    for (const t of await prisma.teams.findMany()) expect([t.team_name, t.department_id]).toEqual([t.team_name, erp]);
    for (const p of await prisma.employees.findMany({ where: { team_id: { not: null } } })) expect([p.employee_name, p.department_id]).toEqual([p.employee_name, erp]);
    // no team: not touched
    expect((await prisma.employees.findUnique({ where: { employee_id: u.deptHead.id } })).department_id).toBe(org.depts.eng.department_id);
    expect(await snapshot()).toEqual(before);
  });

  test('fills the closing date of the imported task and gives its work entry a work date', async () => {
    const t = await prisma.tasks.findUnique({ where: { task_id: imported.task_id } });
    expect(t.closed_at.toISOString()).toBe('2026-11-02T12:00:00.000Z');
    const [e] = await prisma.task_updates.findMany({ where: { task_id: imported.task_id } });
    expect(e.work_date.toISOString().slice(0, 10)).toBe('2026-11-02');
  });

  test('keeps the previous departments in the audit log', async () => {
    const [log] = await prisma.audit_logs.findMany({ where: { action: 'DEPARTMENT_MAPPING_ERP' } });
    expect(log.old_values.teams).toEqual({ [org.teams.fs.team_id]: org.depts.eng.department_id, [mobile.team_id]: null });
    expect(log.old_values.employees[u.john.id]).toBe(org.depts.eng.department_id);
  });

  test('a second run changes nothing and keeps a department an administrator chose later', async () => {
    const eng = org.depts.eng.department_id;
    expect((await as(u.admin).patch(`/api/v1/teams/${mobile.team_id}`, { department_id: eng })).status).toBe(200);
    const [teams, updates, logs] = [await prisma.teams.findMany({ orderBy: { team_id: 'asc' } }), await prisma.task_updates.count(), await prisma.audit_logs.count()];
    await run006();
    expect(await prisma.teams.findMany({ orderBy: { team_id: 'asc' } })).toEqual(teams);
    expect(await deptOf(mobile.team_id)).toBe(eng);
    expect(await prisma.task_updates.count()).toBe(updates);
    expect(await prisma.audit_logs.count()).toBe(logs);
    // but a team without a department is filled in
    await prisma.teams.update({ where: { team_id: mobile.team_id }, data: { department_id: null } });
    await run006();
    expect(await deptOf(mobile.team_id)).toBe(erp);
  });

  test('is transactional: a failure at the end leaves no trace', async () => {
    await prisma.teams.update({ where: { team_id: mobile.team_id }, data: { department_id: null } });
    await expect(run006(SQL.replace(/COMMIT;\s*$/, 'SELECT 1/0; COMMIT;'))).rejects.toThrow(/division by zero/);
    expect(await deptOf(mobile.team_id)).toBeNull();
    await run006();
  });
});

describe('Dashboard and filters with one department', () => {
  test('the department dashboard has every team under ERP, and each count opens the same number of tasks', async () => {
    const d = (await as(u.management).get('/api/v1/dashboards/department')).body.data;
    expect(d.teams_without_department).toEqual([]);
    const row = d.departments.find((x) => x.department_name === 'ERP');
    expect(row.teams.map((t) => t.team_name)).toEqual(['Full Stack', 'Mobile', 'QA', 'X3']);
    expect(row.totals.total_tasks).toBe(5);
    expect(row.totals.total_tasks).toBe(row.teams.reduce((n, t) => n + Number(t.total_tasks), 0));
    for (const r of [row, ...row.teams]) {
      for (const [field, url] of Object.entries(r.drilldown)) {
        expect([url, (await as(u.management).get(`/api/v1${url}`)).body.meta.total]).toEqual([url, Number((r.totals || r)[field])]);
      }
    }
  });

  test('department filters and reports', async () => {
    const get = async (url) => (await as(u.management).get(`/api/v1${url}`)).body;
    expect((await get(`/tasks?department_id=${erp}`)).meta.total).toBe(5);
    expect((await get(`/tasks?department_id=${org.depts.eng.department_id}`)).meta.total).toBe(0);
    expect((await get(`/teams?department_id=${erp}`)).data).toHaveLength(4);
    expect((await get(`/employees?department_id=${erp}`)).meta.total).toBe(5);
    const report = (await get('/reports/tasks?group_by=team&from=2026-01-01')).data.rows;
    expect(Object.fromEntries(report.map((r) => [r.label, r.created]))).toEqual({ 'Full Stack': 3, X3: 1, Mobile: 1 });
    const one = (await get(`/reports/tasks?group_by=team&from=2026-01-01&team_id=${org.teams.x3.team_id}`)).data.rows;
    expect(one.map((r) => r.label)).toEqual(['X3']);
    const quality = Object.fromEntries((await get('/reports/data-quality')).data.rows.map((r) => [r.key, r.count]));
    expect(quality).toMatchObject({ teams_without_department: 0, employees_department_mismatch: 0 });
  });

  test('Team Leads still see only their own team', async () => {
    const r = await as(u.fsLead).get('/api/v1/reports/tasks?group_by=team&from=2026-01-01');
    expect(r.body.data.rows.map((x) => x.label)).toEqual(['Full Stack']);
    expect((await as(u.fsLead).get('/api/v1/dashboards/department')).status).toBe(403);
  });
});

describe('Default department for new teams', () => {
  const create = (user, body) => as(user).post('/api/v1/teams', body);

  test('ERP unless an administrator picks another one', async () => {
    const list = (await as(u.admin).get('/api/v1/departments')).body.data;
    expect(list.filter((d) => d.is_default).map((d) => d.department_name)).toEqual(['ERP']);
    expect((await create(u.opsAdmin, { team_name: 'Data' })).body.data.department.department_name).toBe('ERP');
    expect((await create(u.opsAdmin, { team_name: 'Cloud', department_id: null })).body.data.department.department_name).toBe('ERP');
    expect((await create(u.opsAdmin, { team_name: 'Tools', department_id: org.depts.eng.department_id })).body.data.department.department_name).toBe('Engineering');
    expect((await create(u.fsLead, { team_name: 'Mine' })).status).toBe(403);
    expect((await create(u.management, { team_name: 'Mine' })).status).toBe(403);
    expect((await create(u.admin, { team_name: 'Ghost', department_id: u.john.id })).status).toBe(400);
  });

  test('the default can be changed, and an inactive default is refused', async () => {
    const eng = org.depts.eng.department_id;
    await as(u.admin).put('/api/v1/settings/org.defaultDepartmentId', { value: eng });
    expect((await create(u.admin, { team_name: 'Web' })).body.data.department_id).toBe(eng);
    await as(u.admin).patch(`/api/v1/departments/${eng}`, { is_active: false });
    const r = await create(u.admin, { team_name: 'Web 2' });
    expect(r.status).toBe(400);
    expect(r.body.error.message).toMatch(/default department/);
  });
});

test('ERP is created when it does not exist, and an existing one is reused whatever its case', async () => {
  for (const [name, expected] of [[null, 'ERP'], ['Erp', 'Erp']]) {
    await resetDb();
    if (name) await prisma.departments.create({ data: { department_name: name, is_active: false } });
    const t = await prisma.teams.create({ data: { team_name: 'X3' } });
    await run006();
    const all = await prisma.departments.findMany();
    expect(all.map((d) => [d.department_name, d.is_active])).toEqual([[expected, true]]);
    expect(await deptOf(t.team_id)).toBe(all[0].department_id);
  }
});
