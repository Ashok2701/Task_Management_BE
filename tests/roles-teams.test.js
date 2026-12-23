'use strict';

/** Final roles and teams: db/009_roles_and_teams.sql. */
const fs = require('fs');
const path = require('path');
const { Client } = require('pg');
const { resetDb, seedOrg, as, clearTokens, prisma } = require('./helpers');

const SQL = fs.readFileSync(path.join(__dirname, '../db/009_roles_and_teams.sql'), 'utf8');
async function run(sql = SQL) {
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
const rename = (from, to) => prisma.roles.update({ where: { role_name: from }, data: { role_name: to } });
const roleNames = async () => (await prisma.roles.findMany({ orderBy: { role_name: 'asc' } })).map((r) => r.role_name);
const teamNames = async () => (await prisma.teams.findMany({ orderBy: { team_name: 'asc' } })).map((t) => t.team_name);
const apiRole = async (user) => (await as(user).get('/api/v1/auth/me')).body.role;
const ROLES = ['Administrator', 'Employee', 'Management', 'Scrum Master', 'SuperAdmin', 'Team Lead'];
const TEAMS = ['Full Stack', 'Functional', 'Mobile', 'QA', 'X3'];

let org;
let u;
/** The database as it was before: Administrator = full access, Admin = limited admin. */
async function oldNames() {
  await resetDb();
  clearTokens();
  org = await seedOrg();
  u = org.users;
  await rename('Administrator', 'Admin');
  await rename('SuperAdmin', 'Administrator');
}
afterAll(() => prisma.$disconnect());

describe('a database with the old names', () => {
  let task;
  beforeAll(async () => {
    await oldNames();
    await prisma.employee_roles.deleteMany({ where: { role: { role_name: 'Department Head' } } });
    // duplicates that are in use, one of them without its counterpart
    const erp = org.depts.erp.department_id;
    const dup = await prisma.teams.create({ data: { team_name: 'X3 Team', department_id: erp } });
    await prisma.teams.create({ data: { team_name: 'Full Stack Team', team_lead_employee_id: u.paul.id } });
    await prisma.teams.create({ data: { team_name: 'Mobile Team', department_id: erp } });
    await prisma.employees.update({ where: { employee_id: u.outsider.id }, data: { team_id: dup.team_id } });
    await prisma.scrum_master_teams.createMany({ data: [dup.team_id, org.teams.x3.team_id].map((team_id) => ({ employee_id: u.outsider.id, team_id })) });
    task = await prisma.tasks.create({ data: { task_title: 'On the duplicate', created_by: u.outsider.id, assigned_to: u.outsider.id, team_id: dup.team_id } });
    await run();
  });

  test('has exactly the confirmed roles and teams', async () => {
    expect(await roleNames()).toEqual(ROLES);
    expect(await teamNames()).toEqual(TEAMS);
  });

  test('everybody keeps the access they had', async () => {
    expect(await apiRole(u.admin)).toBe('SUPER_ADMIN');
    expect(await apiRole(u.opsAdmin)).toBe('ADMIN');
    expect(await apiRole(u.management)).toBe('MANAGEMENT');
    expect(await apiRole(u.john)).toBe('EMPLOYEE');
    expect((await as(u.opsAdmin).get('/api/v1/audit-logs')).status).toBe(403);
  });

  test('people, tasks and scrum teams of a duplicate move to the real team, and its lead stays', async () => {
    const x3 = org.teams.x3.team_id;
    expect((await prisma.employees.findUnique({ where: { employee_id: u.outsider.id } })).team_id).toBe(x3);
    expect((await prisma.tasks.findUnique({ where: { task_id: task.task_id } })).team_id).toBe(x3);
    expect((await prisma.scrum_master_teams.findMany()).map((s) => s.team_id)).toEqual([x3]);
    expect((await prisma.teams.findUnique({ where: { team_id: org.teams.fs.team_id } })).team_lead_employee_id).toBe(u.fsLead.id);
  });

  test('running it again never turns an Administrator into a SuperAdmin, even if "Admin" comes back', async () => {
    await run();
    await prisma.roles.create({ data: { role_name: 'Admin' } });
    await run();
    expect(await roleNames()).toEqual(ROLES);
    expect(await apiRole(u.opsAdmin)).toBe('ADMIN');
    expect(await apiRole(u.admin)).toBe('SUPER_ADMIN');
    expect(await prisma.audit_logs.count({ where: { action: 'ROLES_TEAMS_CLEANUP' } })).toBe(1);
  });
});

test('a SuperAdmin role added by hand is merged, and roles in use that are not in the list stay', async () => {
  await oldNames();
  await prisma.roles.create({ data: { role_name: 'SuperAdmin' } });
  await run();
  expect(await roleNames()).toEqual([...ROLES, 'Department Head'].sort());
  expect(await apiRole(u.admin)).toBe('SUPER_ADMIN');
  expect(await apiRole(u.opsAdmin)).toBe('ADMIN');
});

test('a database that already uses the new names keeps them', async () => {
  await resetDb();
  clearTokens();
  u = (await seedOrg()).users;
  await run();
  expect(await apiRole(u.admin)).toBe('SUPER_ADMIN');
  expect(await apiRole(u.opsAdmin)).toBe('ADMIN');
});

test('an error at the end changes nothing', async () => {
  await oldNames();
  const before = [await roleNames(), await teamNames()];
  await expect(run(SQL.replace(/COMMIT;\s*$/, 'SELECT 1/0; COMMIT;'))).rejects.toThrow(/division by zero/);
  expect([await roleNames(), await teamNames()]).toEqual(before);
});
