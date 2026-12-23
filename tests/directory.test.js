'use strict';

const { resetDb, seedOrg, as, clearTokens, prisma } = require('./helpers');

let org;
beforeAll(async () => {
  await resetDb();
  clearTokens();
  org = await seedOrg();
});
afterAll(() => prisma.$disconnect());

describe('Employee & team directory', () => {
  test('any employee can search the directory; credentials never leak', async () => {
    const res = await as(org.users.john).get('/api/v1/employees?q=paul');
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].team.team_name).toBe('X3');
    expect(res.body.data[0].api_role).toBe('EMPLOYEE');
    expect(JSON.stringify(res.body)).not.toMatch(/password_hash/);
    expect(res.body.meta).toMatchObject({ page: 1, total: 1 });
  });

  test('roles list maps role_name onto API roles', async () => {
    const res = await as(org.users.john).get('/api/v1/roles');
    expect(res.status).toBe(200);
    const byName = Object.fromEntries(res.body.data.map((r) => [r.role_name, r.api_role]));
    expect(byName).toMatchObject({ 'Team Lead': 'TEAM_LEAD', SuperAdmin: 'SUPER_ADMIN', Administrator: 'ADMIN', 'Project Manager': 'MANAGEMENT', Employee: 'EMPLOYEE' });
  });

  test('only admin can create employees (with optional login)', async () => {
    const body = {
      employee_code: 'N100',
      employee_name: 'New Hire',
      email: 'new.hire@test.local',
      password: 'Str0ngPassword!',
      team_id: org.teams.fs.team_id,
      role_ids: [org.roles.Employee.role_id],
    };
    expect((await as(org.users.fsLead).post('/api/v1/employees', body)).status).toBe(403);
    const ok = await as(org.users.admin).post('/api/v1/employees', body);
    expect(ok.status).toBe(201);
    expect(ok.body.data.has_login).toBe(true);
    expect(ok.body.data.employee_roles[0].role.role_name).toBe('Employee');
    const dup = await as(org.users.admin).post('/api/v1/employees', body);
    expect(dup.status).toBe(409);
    expect(dup.body.error.code).toBe('UNIQUE_CONSTRAINT');
  });

  test('weak password is rejected by validation', async () => {
    const res = await as(org.users.admin).post('/api/v1/employees', {
      employee_name: 'Weak',
      email: 'weak@test.local',
      password: 'short',
    });
    expect(res.status).toBe(422);
  });

  test('employees may edit only their own name', async () => {
    const self = await as(org.users.john).patch(`/api/v1/employees/${org.users.john.id}`, { employee_name: 'John Smith' });
    expect(self.status).toBe(200);
    const escalate = await as(org.users.john).patch(`/api/v1/employees/${org.users.john.id}`, { team_id: org.teams.x3.team_id });
    expect(escalate.status).toBe(403);
    const other = await as(org.users.john).patch(`/api/v1/employees/${org.users.paul.id}`, { employee_name: 'Hacked' });
    expect(other.status).toBe(403);
  });

  test('admin role change is audited', async () => {
    const res = await as(org.users.admin).put(`/api/v1/employees/${org.users.outsider.id}/roles`, {
      role_ids: [org.roles['Team Lead'].role_id],
    });
    expect(res.status).toBe(200);
    expect(res.body.data.api_role).toBe('TEAM_LEAD');
    const log = await prisma.audit_logs.findFirst({ where: { action: 'EMPLOYEE_ROLE_CHANGE', entity_id: org.users.outsider.id } });
    expect(log).not.toBeNull();
    expect(log.old_values.roles).toEqual(['Employee']);
  });

  test('teams list and detail include lead and members', async () => {
    const list = await as(org.users.paul).get('/api/v1/teams');
    expect(list.status).toBe(200);
    const detail = await as(org.users.paul).get(`/api/v1/teams/${org.teams.x3.team_id}`);
    expect(detail.body.data.team_lead.employee_id).toBe(org.users.x3Lead.id);
    expect(detail.body.data.members.map((m) => m.employee_id)).toContain(org.users.paul.id);
  });

  test('team management requires org:manage', async () => {
    const res = await as(org.users.deptHead).post('/api/v1/teams', { team_name: 'Data' });
    expect(res.status).toBe(403);
    const ok = await as(org.users.admin).post('/api/v1/teams', { team_name: 'Data', team_lead_employee_id: org.users.fsLead.id });
    expect(ok.status).toBe(201);
    const inactiveLead = await as(org.users.admin).post('/api/v1/teams', {
      team_name: 'Ops',
      team_lead_employee_id: '00000000-0000-4000-8000-000000000000',
    });
    expect(inactiveLead.status).toBe(400);
  });

  test('deleting an employee is soft, blocks login and hides them from the directory', async () => {
    const u = await prisma.employees.findUnique({ where: { email: 'new.hire@test.local' } });
    expect((await as(org.users.admin).del(`/api/v1/employees/${u.employee_id}`)).status).toBe(204);
    const row = await prisma.employees.findUnique({ where: { employee_id: u.employee_id } });
    expect(row.deleted_at).not.toBeNull();
    const list = await as(org.users.john).get('/api/v1/employees?q=new');
    expect(list.body.data).toHaveLength(0);
    expect((await as(org.users.john).get(`/api/v1/employees/${u.employee_id}`)).status).toBe(404);
  });

  test('invalid UUID param → 422', async () => {
    const res = await as(org.users.john).get('/api/v1/employees/not-a-uuid');
    expect(res.status).toBe(422);
  });

  test('enum catalogue gives labels with spaces', async () => {
    const res = await as(org.users.john).get('/api/v1/meta/enums');
    expect(res.body.data.task_status).toContainEqual({ value: 'In_Progress', label: 'In Progress' });
  });
});

describe('Clients', () => {
  test('employees see clients without contact details; leads see contacts', async () => {
    const emp = await as(org.users.john).get(`/api/v1/clients/${org.client.client_id}`);
    expect(emp.status).toBe(200);
    expect(emp.body.data.email).toBeUndefined();
    const lead = await as(org.users.fsLead).get(`/api/v1/clients/${org.client.client_id}`);
    expect(lead.body.data.email).toBe('buyer@coke.example');
  });

  test('only Department Head+ can create/update clients', async () => {
    expect((await as(org.users.fsLead).post('/api/v1/clients', { client_name: 'Pepsi', client_code: 'pep' })).status).toBe(403);
    const ok = await as(org.users.deptHead).post('/api/v1/clients', { client_name: 'Pepsi', client_code: 'pep' });
    expect(ok.status).toBe(201);
    expect(ok.body.data.client_code).toBe('PEP');
    const upd = await as(org.users.deptHead).patch(`/api/v1/clients/${ok.body.data.client_id}`, { notes: 'Beverages' });
    expect(upd.body.data.notes).toBe('Beverages');
  });

  test('SQL-injection style input is treated as plain data', async () => {
    const res = await as(org.users.john).get(`/api/v1/clients?q=${encodeURIComponent("' OR 1=1; DROP TABLE clients;--")}`);
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(0);
    expect(await prisma.clients.count()).toBeGreaterThan(0);
  });
});

describe('Projects', () => {
  test('create project; date validation; manager may update but not reassign', async () => {
    const bad = await as(org.users.deptHead).post('/api/v1/projects', {
      project_code: 'coke-bi',
      project_name: 'Coke BI',
      client_id: org.client.client_id,
      start_date: '2026-12-10',
      target_end_date: '2026-12-01',
    });
    expect(bad.status).toBe(422);
    const ok = await as(org.users.deptHead).post('/api/v1/projects', {
      project_code: 'coke-bi',
      project_name: 'Coke BI',
      client_id: org.client.client_id,
      project_manager_id: org.users.fsLead.id,
    });
    expect(ok.status).toBe(201);
    expect(ok.body.data.project_status).toBe('Active');

    const id = ok.body.data.project_id;
    const upd = await as(org.users.fsLead).patch(`/api/v1/projects/${id}`, { project_status: 'on_hold' });
    expect(upd.status).toBe(200);
    expect(upd.body.data.project_status).toBe('On Hold');
    const own = await as(org.users.fsLead).patch(`/api/v1/projects/${id}`, { project_manager_id: org.users.john.id });
    expect(own.status).toBe(403);
    const emp = await as(org.users.john).patch(`/api/v1/projects/${id}`, { project_status: 'Active' });
    expect(emp.status).toBe(403);

    const ms = await as(org.users.fsLead).post(`/api/v1/projects/${id}/milestones`, { milestone_name: 'UAT sign-off', due_date: '2027-01-15' });
    expect(ms.status).toBe(201);
    const done = await as(org.users.fsLead).patch(`/api/v1/projects/${id}/milestones/${ms.body.data.milestone_id}`, { milestone_status: 'Completed' });
    expect(done.body.data.completed_at).not.toBeNull();
  });

  test('list filters by client', async () => {
    const res = await as(org.users.john).get(`/api/v1/projects?client_id=${org.client.client_id}&q=erp`);
    expect(res.status).toBe(200);
    expect(res.body.data.map((p) => p.project_code)).toEqual(['COKE-ERP']);
  });
});
