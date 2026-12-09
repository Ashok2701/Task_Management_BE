'use strict';

const request = require('supertest');
const bcrypt = require('bcryptjs');
const prisma = require('../src/config/prisma');
const { createApp } = require('../src/app');

const app = createApp();
const PASSWORD = 'Passw0rd!Test';

async function resetDb() {
  const tables = await prisma.$queryRaw`
    SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND tablename <> '_prisma_migrations'`;
  const list = tables.map((t) => `"public"."${t.tablename}"`).join(', ');
  if (list) await prisma.$executeRawUnsafe(`TRUNCATE ${list} RESTART IDENTITY CASCADE`);
}

/**
 * Builds the reference organisation used across tests:
 *  Engineering dept (head: deptHead) → Full Stack team (lead: fsLead, member: john)
 *  ERP dept → X3 team (lead: x3Lead, member: paul)
 *  plus admin, management, and an outsider employee in a third team.
 */
async function seedOrg() {
  const passwordHash = await bcrypt.hash(PASSWORD, 4);
  const eng = await prisma.department.create({ data: { name: 'Engineering', code: 'ENG' } });
  const erp = await prisma.department.create({ data: { name: 'ERP', code: 'ERP' } });
  const fs = await prisma.team.create({ data: { name: 'Full Stack', code: 'FS', departmentId: eng.id } });
  const x3 = await prisma.team.create({ data: { name: 'X3', code: 'X3', departmentId: erp.id } });
  const qa = await prisma.team.create({ data: { name: 'QA', code: 'QA', departmentId: erp.id } });

  let n = 0;
  const mk = (name, role, extra = {}) =>
    prisma.user.create({
      data: {
        employeeCode: `T${String(++n).padStart(4, '0')}`,
        name,
        email: `${name.toLowerCase().replace(/\s+/g, '.')}@test.local`,
        role,
        passwordHash,
        ...extra,
      },
    });

  const admin = await mk('Admin', 'ADMIN');
  const management = await mk('Manager', 'MANAGEMENT');
  const deptHead = await mk('Dept Head', 'DEPARTMENT_HEAD', { departmentId: eng.id });
  const fsLead = await mk('FS Lead', 'TEAM_LEAD', { teamId: fs.id, departmentId: eng.id });
  const x3Lead = await mk('X3 Lead', 'TEAM_LEAD', { teamId: x3.id, departmentId: erp.id });
  const john = await mk('John', 'EMPLOYEE', { teamId: fs.id, departmentId: eng.id });
  const paul = await mk('Paul', 'EMPLOYEE', { teamId: x3.id, departmentId: erp.id });
  const outsider = await mk('Olga', 'EMPLOYEE', { teamId: qa.id, departmentId: erp.id });

  await prisma.department.update({ where: { id: eng.id }, data: { headId: deptHead.id } });
  await prisma.team.update({ where: { id: fs.id }, data: { leadId: fsLead.id } });
  await prisma.team.update({ where: { id: x3.id }, data: { leadId: x3Lead.id } });

  const coke = await prisma.client.create({
    data: { code: 'COKE', name: 'Coke', contactEmail: 'buyer@coke.example', contactPhone: '+15550001' },
  });
  const project = await prisma.project.create({
    data: { code: 'COKE-ERP', name: 'Coke ERP', clientId: coke.id, teams: { connect: [{ id: fs.id }, { id: x3.id }] } },
  });

  return {
    depts: { eng, erp },
    teams: { fs, x3, qa },
    users: { admin, management, deptHead, fsLead, x3Lead, john, paul, outsider },
    client: coke,
    project,
  };
}

const tokenCache = new Map();
async function tokenFor(user) {
  if (tokenCache.has(user.id)) return tokenCache.get(user.id);
  const res = await request(app).post('/api/v1/auth/login').send({ email: user.email, password: PASSWORD });
  if (res.status !== 200) throw new Error(`login failed for ${user.email}: ${res.status} ${JSON.stringify(res.body)}`);
  tokenCache.set(user.id, res.body.accessToken);
  return res.body.accessToken;
}

/**
 * Returns helpers bound to a user's token. Each call resolves to the supertest response.
 * `with(method, url, fn)` lets a test customise the request (e.g. .attach for uploads).
 */
function as(user) {
  const go = async (method, url, fn) => {
    const token = await tokenFor(user);
    const req = request(app)[method](url).set('Authorization', `Bearer ${token}`);
    return fn ? fn(req) : req;
  };
  return {
    get: (url) => go('get', url),
    del: (url) => go('delete', url),
    post: (url, body) => go('post', url, (r) => r.send(body)),
    patch: (url, body) => go('patch', url, (r) => r.send(body)),
    put: (url, body) => go('put', url, (r) => r.send(body)),
    with: go,
  };
}

function clearTokens() {
  tokenCache.clear();
}

module.exports = { app, prisma, request, resetDb, seedOrg, as, tokenFor, clearTokens, PASSWORD };
