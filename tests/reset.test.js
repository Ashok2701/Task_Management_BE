'use strict';

/** Clean start before go-live: db/reset_to_base_data.sql. */
const fs = require('fs');
const path = require('path');
const { Client } = require('pg');
const { resetDb, seedOrg, as, clearTokens, prisma, request, app, PASSWORD } = require('./helpers');

const read = (f) => fs.readFileSync(path.join(__dirname, '../db', f), 'utf8');
const RESET = read('reset_to_base_data.sql');
const fill = (email, confirm) =>
  RESET.replace("keep_admin_email = ''", `keep_admin_email = '${email}'`).replace("tema_reset.confirm = ''", `tema_reset.confirm = '${confirm}'`);

async function run(sql) {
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

/** Row count of every table. */
async function counts() {
  const tables = await prisma.$queryRawUnsafe("SELECT tablename::text AS t FROM pg_tables WHERE schemaname = 'tema_nexus' ORDER BY 1");
  const out = {};
  for (const { t } of tables) out[t] = Number((await prisma.$queryRawUnsafe(`SELECT count(*) AS n FROM tema_nexus."${t}"`))[0].n);
  return out;
}

let org;
let admin;
let db;
let before;

beforeAll(async () => {
  await resetDb();
  clearTokens();
  org = await seedOrg();
  admin = org.users.admin;
  db = new URL(process.env.DATABASE_URL).pathname.slice(1);
  await prisma.tasks.create({ data: { task_title: 'Old task', created_by: org.users.john.id, assigned_to: org.users.john.id, team_id: org.teams.fs.team_id } });
  await prisma.work_calendar.create({ data: { entry_type: 'Holiday', date_from: new Date('2026-12-25'), date_to: new Date('2026-12-25'), title: 'Christmas' } });
  before = await counts();
});
afterAll(() => prisma.$disconnect());

test.each([
  ['unchanged, it only previews', () => RESET, /PREVIEW ONLY.*tasks 1/],
  ['a confirmation for another database', () => fill(admin.email, 'RESET somewhere_else'), /does not match/],
  ['an unknown admin', () => fill('nobody@tema.test', `RESET ${db}`), /not an active Super Admin/],
  ['someone who is not Super Admin', () => fill(org.users.john.email, `RESET ${db}`), /not an active Super Admin/],
  ['an error at the end', () => fill(admin.email, `RESET ${db}`).replace(/COMMIT;\s*$/, 'SELECT 1/0; COMMIT;'), /division by zero/],
])('changes nothing: %s', async (_name, sql, message) => {
  await expect(run(sql())).rejects.toThrow(message);
  expect(await counts()).toEqual(before);
});

describe('after the reset', () => {
  beforeAll(async () => {
    await run(fill(admin.email.toUpperCase(), `RESET ${db}`));
    clearTokens();
  });

  it('only the basic data is left', async () => {
    const { roles, teams, audit_logs: audit, ...rest } = await counts();
    const left = Object.fromEntries(Object.entries(rest).filter(([, n]) => n));
    expect(left).toEqual({ departments: 1, employees: 1, employee_credentials: 1, employee_roles: 1, application_settings: 1 });
    expect(roles).toBe(6);
    expect(audit).toBe(3);
    const rows = await prisma.teams.findMany({ include: { department: true } });
    expect(rows).toHaveLength(teams);
    expect(rows.every((t) => t.department.department_name === 'ERP' && !t.team_lead_employee_id)).toBe(true);
    expect(rows.map((t) => t.team_name).sort()).toEqual(['Full Stack', 'Functional', 'Mobile', 'QA', 'X3']);
    expect(rows.map((t) => t.team_id)).toEqual(expect.arrayContaining(Object.values(org.teams).map((t) => t.team_id)));
  });

  it('006 and 009 afterwards change nothing', async () => {
    const now = await counts();
    await run(read('006_fix_dashboard_data.sql'));
    await run(read('009_roles_and_teams.sql'));
    expect(await counts()).toEqual(now);
  });

  it('refuses a second run, so live data is not erased by accident', async () => {
    const now = await counts();
    await expect(run(fill(admin.email, `RESET ${db}`))).rejects.toThrow(/already reset/);
    expect(await counts()).toEqual(now);
  });

  it('the Super Admin signs in and builds the organisation up again', async () => {
    const boss = as(admin);
    const roles = (await boss.get('/api/v1/roles')).body.data;
    expect(roles.map((r) => r.role_name)).toEqual(['Administrator', 'Employee', 'Management', 'Scrum Master', 'SuperAdmin', 'Team Lead']);
    const x3 = (await boss.get('/api/v1/teams')).body.data.find((t) => t.team_name === 'X3');
    const client = await boss.post('/api/v1/clients', { client_name: 'First client', client_code: 'FIRST' });
    expect(client.status).toBe(201);
    const emp = await boss.post('/api/v1/employees', { employee_name: 'New Person', email: 'new@tema.test', team_id: x3.team_id, password: PASSWORD });
    expect(emp.status).toBe(201);
    const task = await boss.post('/api/v1/tasks', { task_title: 'First task', team_id: x3.team_id, client_id: client.body.data.client_id, assigned_to: emp.body.data.employee_id });
    expect(task.status).toBe(201);
    expect(task.body.data.task_number).toMatch(/-0*1$/);
    const login = await request(app).post('/api/v1/auth/login').send({ email: 'new@tema.test', password: PASSWORD });
    expect(login.status).toBe(200);
    const dash = (await boss.get('/api/v1/dashboards/department')).body.data.departments;
    expect(dash.map((d) => [d.department_name, d.totals.total_tasks])).toEqual([['ERP', 1]]);
  });
});
