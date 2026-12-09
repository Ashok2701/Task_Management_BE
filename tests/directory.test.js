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
  test('any employee can search the directory; password hashes never leak', async () => {
    const res = await as(org.users.john).get('/api/v1/users?q=paul');
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].team.code).toBe('X3');
    expect(JSON.stringify(res.body)).not.toMatch(/passwordHash/);
    expect(res.body.meta).toMatchObject({ page: 1, total: 1 });
  });

  test('only admin can create users', async () => {
    const body = {
      employeeCode: 'N100',
      name: 'New Hire',
      email: 'new.hire@test.local',
      password: 'Str0ngPassword!',
      teamId: org.teams.fs.id,
    };
    expect((await as(org.users.fsLead).post('/api/v1/users', body)).status).toBe(403);
    const ok = await as(org.users.admin).post('/api/v1/users', body);
    expect(ok.status).toBe(201);
    expect(ok.body.data.passwordHash).toBeUndefined();
    const dup = await as(org.users.admin).post('/api/v1/users', body);
    expect(dup.status).toBe(409);
    expect(dup.body.error.code).toBe('UNIQUE_CONSTRAINT');
  });

  test('weak password is rejected by validation', async () => {
    const res = await as(org.users.admin).post('/api/v1/users', {
      employeeCode: 'N101',
      name: 'Weak',
      email: 'weak@test.local',
      password: 'short',
    });
    expect(res.status).toBe(422);
  });

  test('employees may edit only their own name/phone', async () => {
    const self = await as(org.users.john).patch(`/api/v1/users/${org.users.john.id}`, { phone: '+91 98765 43210' });
    expect(self.status).toBe(200);
    const escalate = await as(org.users.john).patch(`/api/v1/users/${org.users.john.id}`, { role: 'ADMIN' });
    expect(escalate.status).toBe(403);
    const other = await as(org.users.john).patch(`/api/v1/users/${org.users.paul.id}`, { name: 'Hacked' });
    expect(other.status).toBe(403);
  });

  test('admin role change is audited', async () => {
    const res = await as(org.users.admin).patch(`/api/v1/users/${org.users.outsider.id}`, { role: 'TEAM_LEAD' });
    expect(res.status).toBe(200);
    const log = await prisma.auditLog.findFirst({ where: { action: 'USER_ROLE_CHANGE', entityId: org.users.outsider.id } });
    expect(log).not.toBeNull();
    expect(log.before.role).toBe('EMPLOYEE');
    expect(log.after.role).toBe('TEAM_LEAD');
    expect(JSON.stringify(log.before)).not.toMatch(/\$2[aby]\$/); // no bcrypt hash in audit
  });

  test('teams list and detail include lead and members', async () => {
    const list = await as(org.users.paul).get('/api/v1/teams');
    expect(list.status).toBe(200);
    const detail = await as(org.users.paul).get(`/api/v1/teams/${org.teams.x3.id}`);
    expect(detail.body.data.lead.id).toBe(org.users.x3Lead.id);
    expect(detail.body.data.members.map((m) => m.id)).toContain(org.users.paul.id);
  });

  test('team management requires org:manage', async () => {
    const res = await as(org.users.deptHead).post('/api/v1/teams', { name: 'Data', code: 'DATA' });
    expect(res.status).toBe(403);
    const ok = await as(org.users.admin).post('/api/v1/teams', {
      name: 'Data',
      code: 'DATA',
      leadId: org.users.fsLead.id,
    });
    expect(ok.status).toBe(201);
    const badLead = await as(org.users.admin).post('/api/v1/teams', { name: 'Ops', code: 'OPS', leadId: org.users.john.id });
    expect(badLead.status).toBe(400);
  });

  test('deactivating a user blocks login and hides them from the directory', async () => {
    const u = await prisma.user.findUnique({ where: { email: 'new.hire@test.local' } });
    expect((await as(org.users.admin).post(`/api/v1/users/${u.id}/deactivate`)).status).toBe(200);
    const list = await as(org.users.john).get('/api/v1/users?q=new');
    expect(list.body.data).toHaveLength(0);
    expect((await as(org.users.john).get(`/api/v1/users/${u.id}`)).status).toBe(404);
  });

  test('invalid UUID param → 422', async () => {
    const res = await as(org.users.john).get('/api/v1/users/not-a-uuid');
    expect(res.status).toBe(422);
  });
});

describe('Clients', () => {
  test('employees see clients without contact details; leads see contacts', async () => {
    const emp = await as(org.users.john).get(`/api/v1/clients/${org.client.id}`);
    expect(emp.status).toBe(200);
    expect(emp.body.data.contactEmail).toBeUndefined();
    const lead = await as(org.users.fsLead).get(`/api/v1/clients/${org.client.id}`);
    expect(lead.body.data.contactEmail).toBe('buyer@coke.example');
  });

  test('only Department Head+ can create/update clients', async () => {
    expect((await as(org.users.fsLead).post('/api/v1/clients', { name: 'Pepsi', code: 'pep' })).status).toBe(403);
    const ok = await as(org.users.deptHead).post('/api/v1/clients', { name: 'Pepsi', code: 'pep' });
    expect(ok.status).toBe(201);
    expect(ok.body.data.code).toBe('PEP');
    const upd = await as(org.users.deptHead).patch(`/api/v1/clients/${ok.body.data.id}`, { industry: 'Beverages' });
    expect(upd.body.data.industry).toBe('Beverages');
  });

  test('SQL-injection style input is treated as plain data', async () => {
    const res = await as(org.users.john).get(`/api/v1/clients?q=${encodeURIComponent("' OR 1=1; DROP TABLE \"Client\";--")}`);
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(0);
    expect(await prisma.client.count()).toBeGreaterThan(0);
  });
});

describe('Projects', () => {
  test('create project with teams; date validation', async () => {
    const bad = await as(org.users.deptHead).post('/api/v1/projects', {
      code: 'coke-bi',
      name: 'Coke BI',
      clientId: org.client.id,
      startDate: '2026-12-10',
      endDate: '2026-12-01',
    });
    expect(bad.status).toBe(422);
    const ok = await as(org.users.deptHead).post('/api/v1/projects', {
      code: 'coke-bi',
      name: 'Coke BI',
      clientId: org.client.id,
      ownerId: org.users.fsLead.id,
      teamIds: [org.teams.fs.id],
    });
    expect(ok.status).toBe(201);
    expect(ok.body.data.teams).toHaveLength(1);

    // the owner (a Team Lead) may update but not reassign ownership
    const upd = await as(org.users.fsLead).patch(`/api/v1/projects/${ok.body.data.id}`, { status: 'ON_HOLD' });
    expect(upd.status).toBe(200);
    const own = await as(org.users.fsLead).patch(`/api/v1/projects/${ok.body.data.id}`, { ownerId: org.users.john.id });
    expect(own.status).toBe(403);
    const emp = await as(org.users.john).patch(`/api/v1/projects/${ok.body.data.id}`, { status: 'ACTIVE' });
    expect(emp.status).toBe(403);
  });

  test('list filters by client and team', async () => {
    const res = await as(org.users.john).get(`/api/v1/projects?clientId=${org.client.id}&teamId=${org.teams.x3.id}`);
    expect(res.status).toBe(200);
    expect(res.body.data.map((p) => p.code)).toEqual(['COKE-ERP']);
  });
});
