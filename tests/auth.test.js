'use strict';

const jwt = require('jsonwebtoken');
const { app, request, resetDb, seedOrg, as, clearTokens, PASSWORD, prisma } = require('./helpers');

let org;
beforeAll(async () => {
  await resetDb();
  clearTokens();
  org = await seedOrg();
});
afterAll(() => prisma.$disconnect());

describe('Authentication', () => {
  test('health endpoint reports DB up', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.db).toBe('up');
  });

  test('login returns tokens, employee without credentials, role and permissions', async () => {
    const res = await request(app).post('/api/v1/auth/login').send({ email: org.users.john.email, password: PASSWORD });
    expect(res.status).toBe(200);
    expect(res.body.accessToken).toBeDefined();
    expect(res.body.refreshToken).toBeDefined();
    expect(res.body.employee.employee_id).toBe(org.users.john.id);
    expect(JSON.stringify(res.body)).not.toMatch(/password_hash/);
    expect(res.body.role).toBe('EMPLOYEE');
    expect(res.body.permissions).toContain('task:create');
    expect(res.body.permissions).not.toContain('audit:read');
  });

  test('wrong password → 401 INVALID_CREDENTIALS and failed login is audited', async () => {
    const res = await request(app).post('/api/v1/auth/login').send({ email: org.users.john.email, password: 'nope' });
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('INVALID_CREDENTIALS');
    const logs = await prisma.audit_logs.count({ where: { action: 'LOGIN_FAILED' } });
    expect(logs).toBeGreaterThan(0);
  });

  test('validation errors use the standard error envelope', async () => {
    const res = await request(app).post('/api/v1/auth/login').send({ email: 'not-an-email' });
    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(Array.isArray(res.body.error.details)).toBe(true);
    expect(res.body.error.requestId).toBeDefined();
  });

  test('protected route without token → 401', async () => {
    const res = await request(app).get('/api/v1/auth/me');
    expect(res.status).toBe(401);
  });

  test('tampered / wrong-algorithm token is rejected', async () => {
    const forged = jwt.sign({ typ: 'access', role: 'ADMIN' }, 'some-other-secret-0123456789abcdef', {
      subject: org.users.john.id,
      issuer: 'tema-nexus',
      audience: 'tema-nexus-web',
    });
    const res = await request(app).get('/api/v1/auth/me').set('Authorization', `Bearer ${forged}`);
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('INVALID_TOKEN');
  });

  test('/me returns profile with team and mapped role', async () => {
    const res = await as(org.users.john).get('/api/v1/auth/me');
    expect(res.status).toBe(200);
    expect(res.body.employee.team.team_name).toBe('Full Stack');
    expect(res.body.role).toBe('EMPLOYEE');
  });

  test('refresh rotates the token and detects reuse', async () => {
    const login = await request(app).post('/api/v1/auth/login').send({ email: org.users.paul.email, password: PASSWORD });
    const first = login.body.refreshToken;
    const r1 = await request(app).post('/api/v1/auth/refresh').send({ refreshToken: first });
    expect(r1.status).toBe(200);
    expect(r1.body.refreshToken).not.toBe(first);

    const reuse = await request(app).post('/api/v1/auth/refresh').send({ refreshToken: first });
    expect(reuse.status).toBe(401);
    expect(reuse.body.error.code).toBe('TOKEN_REUSED');

    // the whole family is revoked, so the rotated token is dead too
    const r2 = await request(app).post('/api/v1/auth/refresh').send({ refreshToken: r1.body.refreshToken });
    expect(r2.status).toBe(401);
  });

  test('inactive users cannot log in', async () => {
    await prisma.employees.update({ where: { employee_id: org.users.outsider.id }, data: { account_status: 'Inactive' } });
    const res = await request(app).post('/api/v1/auth/login').send({ email: org.users.outsider.email, password: PASSWORD });
    expect(res.status).toBe(401);
  });

  test('role names from tema_nexus.roles map onto API roles; leading a team grants TEAM_LEAD', async () => {
    const lead = await request(app).post('/api/v1/auth/login').send({ email: org.users.x3Lead.email, password: PASSWORD });
    expect(lead.body.role).toBe('TEAM_LEAD');
    expect(lead.body.managed_team_ids).toEqual([org.teams.x3.team_id]);
    const head = await request(app).post('/api/v1/auth/login').send({ email: org.users.deptHead.email, password: PASSWORD });
    expect(head.body.role).toBe('DEPARTMENT_HEAD');
    expect(head.body.managed_team_ids).toContain(org.teams.fs.team_id);
    // an Employee who is set as a team's lead is treated as TEAM_LEAD
    await prisma.teams.update({ where: { team_id: org.teams.qa.team_id }, data: { team_lead_employee_id: org.users.paul.id } });
    const paul = await request(app).post('/api/v1/auth/login').send({ email: org.users.paul.email, password: PASSWORD });
    expect(paul.body.role).toBe('TEAM_LEAD');
    await prisma.teams.update({ where: { team_id: org.teams.qa.team_id }, data: { team_lead_employee_id: null } });
  });

  test('repeated wrong passwords lock the account (423)', async () => {
    const email = org.users.management.email;
    for (let i = 0; i < 5; i += 1) await request(app).post('/api/v1/auth/login').send({ email, password: 'wrong-password' });
    const res = await request(app).post('/api/v1/auth/login').send({ email, password: PASSWORD });
    expect(res.status).toBe(423);
    expect(res.body.error.code).toBe('ACCOUNT_LOCKED');
    await prisma.employee_credentials.update({ where: { employee_id: org.users.management.id }, data: { locked_until: null, failed_login_count: 0 } });
  });

  test('unknown route → 404 ROUTE_NOT_FOUND', async () => {
    const res = await as(org.users.john).get('/api/v1/does-not-exist');
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('ROUTE_NOT_FOUND');
  });

  test('disallowed CORS origin is rejected, allowed one is echoed', async () => {
    const bad = await request(app).get('/health').set('Origin', 'https://evil.example');
    expect(bad.status).toBe(403);
    const ok = await request(app).get('/health').set('Origin', 'http://localhost:5173');
    expect(ok.headers['access-control-allow-origin']).toBe('http://localhost:5173');
  });

  test('change password invalidates existing access tokens', async () => {
    const token = (await request(app).post('/api/v1/auth/login').send({ email: org.users.fsLead.email, password: PASSWORD })).body
      .accessToken;
    await new Promise((r) => setTimeout(r, 1100));
    const res = await request(app)
      .post('/api/v1/auth/change-password')
      .set('Authorization', `Bearer ${token}`)
      .send({ currentPassword: PASSWORD, newPassword: 'NewPassw0rd123' });
    expect(res.status).toBe(204);
    await new Promise((r) => setTimeout(r, 1100));
    const after = await request(app).get('/api/v1/auth/me').set('Authorization', `Bearer ${token}`);
    expect(after.status).toBe(401);
  });
});
