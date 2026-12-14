'use strict';

const { resetDb, seedOrg, as, clearTokens, prisma } = require('./helpers');

let org;
const keys = (res) => res.body.data.modules.map((m) => m.key);
const mod = (res, key) => res.body.data.modules.find((m) => m.key === key);

beforeAll(async () => {
  await resetDb();
  clearTokens();
  org = await seedOrg();
});
afterAll(() => prisma.$disconnect());

describe('Modules by role (/me/modules)', () => {
  test('employee gets their own work only', async () => {
    const res = await as(org.users.john).get('/api/v1/me/modules');
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ role: 'EMPLOYEE', scope: 'own' });
    expect(keys(res)).toEqual(expect.arrayContaining(['dashboard', 'tasks', 'daily_updates', 'notifications']));
    for (const k of ['clients', 'employees', 'projects', 'team_status', 'reports', 'audit', 'settings']) expect(keys(res)).not.toContain(k);
    expect(mod(res, 'dashboard').api).toBe('/dashboards/me');
    expect(mod(res, 'tasks').actions).not.toContain('assign');
  });

  test('team lead gets team scope and team work status', async () => {
    const res = await as(org.users.x3Lead).get('/api/v1/me/modules');
    expect(res.body.data).toMatchObject({ role: 'TEAM_LEAD', scope: 'team', managed_team_ids: [org.teams.x3.team_id] });
    expect(keys(res)).toEqual(expect.arrayContaining(['team_status', 'reports', 'intake']));
    expect(mod(res, 'tasks').actions).toContain('assign');
    expect(mod(res, 'daily_updates').actions).toContain('review');
    expect(keys(res)).not.toContain('clients');
  });

  test('management sees clients, employees and tasks org-wide, read only', async () => {
    const res = await as(org.users.management).get('/api/v1/me/modules');
    expect(res.body.data).toMatchObject({ role: 'MANAGEMENT', scope: 'organisation' });
    expect(mod(res, 'clients').actions).toEqual(['view']);
    expect(mod(res, 'employees').actions).toEqual(['view']);
    expect(mod(res, 'projects').actions).toEqual(['view']);
    expect(mod(res, 'dashboard').api).toBe('/dashboards/management');
    expect(keys(res)).not.toContain('settings');
    expect(keys(res)).not.toContain('audit');
  });

  test('admin can manage employees, clients and projects but not settings or audit', async () => {
    const res = await as(org.users.opsAdmin).get('/api/v1/me/modules');
    expect(res.body.data.role).toBe('ADMIN');
    expect(mod(res, 'employees').actions).toEqual(expect.arrayContaining(['create', 'update']));
    expect(mod(res, 'clients').actions).toContain('create');
    expect(mod(res, 'projects').actions).toContain('create');
    expect(keys(res)).not.toContain('settings');
    expect(keys(res)).not.toContain('audit');
  });

  test('super admin gets every module', async () => {
    const res = await as(org.users.admin).get('/api/v1/me/modules');
    expect(res.body.data.role).toBe('SUPER_ADMIN');
    expect(keys(res)).toEqual(expect.arrayContaining(['settings', 'audit', 'employees', 'clients', 'projects', 'teams']));
  });

  test('/auth/me carries the same module list', async () => {
    const me = await as(org.users.john).get('/api/v1/auth/me');
    const mods = await as(org.users.john).get('/api/v1/me/modules');
    expect(me.body.modules).toEqual(mods.body.data.modules);
  });
});

describe('Role rules enforced by the API', () => {
  test('management can read clients and employees but not create them', async () => {
    expect((await as(org.users.management).get('/api/v1/clients')).status).toBe(200);
    expect((await as(org.users.management).get('/api/v1/employees')).status).toBe(200);
    expect((await as(org.users.management).post('/api/v1/clients', { client_code: 'M1', client_name: 'Mgmt Client' })).status).toBe(403);
    const emp = { employee_code: 'M200', employee_name: 'Nope', email: 'nope@test.local' };
    expect((await as(org.users.management).post('/api/v1/employees', emp)).status).toBe(403);
  });

  test('management sees every task but cannot edit one it is not involved in', async () => {
    const created = await as(org.users.john).post('/api/v1/tasks', {
      task_title: 'Role scope check task',
      client_id: org.client.client_id,
      team_id: org.teams.fs.team_id,
      priority: 'Medium',
    });
    expect(created.status).toBe(201);
    const id = created.body.data.task_id;
    expect((await as(org.users.management).get(`/api/v1/tasks/${id}`)).status).toBe(200);
    expect((await as(org.users.management).patch(`/api/v1/tasks/${id}`, { task_title: 'Changed by management' })).status).toBe(403);
    // team lead of another team cannot see it; the owning team's lead can
    expect((await as(org.users.x3Lead).get(`/api/v1/tasks/${id}`)).status).toBe(404);
    expect((await as(org.users.fsLead).get(`/api/v1/tasks/${id}`)).status).toBe(200);
    // admin can edit any task
    expect((await as(org.users.opsAdmin).patch(`/api/v1/tasks/${id}`, { task_title: 'Changed by admin' })).status).toBe(200);
  });

  test('admin adds employees, clients and projects', async () => {
    const c = await as(org.users.opsAdmin).post('/api/v1/clients', { client_code: 'A1', client_name: 'Admin Client' });
    expect(c.status).toBe(201);
    const p = await as(org.users.opsAdmin).post('/api/v1/projects', { project_code: 'A1-P', project_name: 'Admin Project', client_id: c.body.data.client_id });
    expect(p.status).toBe(201);
    const e = await as(org.users.opsAdmin).post('/api/v1/employees', {
      employee_code: 'A300',
      employee_name: 'Admin Hire',
      email: 'admin.hire@test.local',
      role_ids: [org.roles.Employee.role_id],
    });
    expect(e.status).toBe(201);
  });

  test('admin cannot reach settings or the audit trail', async () => {
    expect((await as(org.users.opsAdmin).get('/api/v1/settings')).status).toBe(403);
    expect((await as(org.users.opsAdmin).get('/api/v1/audit-logs')).status).toBe(403);
    expect((await as(org.users.admin).get('/api/v1/audit-logs')).status).toBe(200);
  });

  test('only super admin can grant Admin or Administrator, or change an Admin account', async () => {
    const grant = await as(org.users.opsAdmin).put(`/api/v1/employees/${org.users.john.id}/roles`, {
      role_ids: [org.roles.Administrator.role_id],
    });
    expect(grant.status).toBe(403);
    const hire = await as(org.users.opsAdmin).post('/api/v1/employees', {
      employee_code: 'A301',
      employee_name: 'Sneaky',
      email: 'sneaky@test.local',
      role_ids: [org.roles.Admin.role_id],
    });
    expect(hire.status).toBe(403);
    expect((await as(org.users.opsAdmin).del(`/api/v1/employees/${org.users.admin.id}`)).status).toBe(403);
    // regular roles are fine for Admin; Super Admin can grant Admin
    expect((await as(org.users.opsAdmin).put(`/api/v1/employees/${org.users.paul.id}/roles`, { role_ids: [org.roles.Employee.role_id] })).status).toBe(200);
    expect((await as(org.users.admin).put(`/api/v1/employees/${org.users.outsider.id}/roles`, { role_ids: [org.roles.Admin.role_id] })).status).toBe(200);
  });
});
