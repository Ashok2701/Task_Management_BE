'use strict';

const request = require('supertest');
const bcrypt = require('bcryptjs');
const prisma = require('../src/config/prisma');
const { createApp } = require('../src/app');

const app = createApp();
const PASSWORD = 'Passw0rd!Test';

async function resetDb() {
  const tables = await prisma.$queryRaw`SELECT tablename FROM pg_tables WHERE schemaname = 'tema_nexus'`;
  const list = tables.map((t) => `tema_nexus."${t.tablename}"`).join(', ');
  if (list) await prisma.$executeRawUnsafe(`TRUNCATE ${list} RESTART IDENTITY CASCADE`);
}

/** Employee row + `id` alias so tests can keep writing user.id. */
const withId = (e) => ({ ...e, id: e.employee_id, name: e.employee_name });

/**
 * Builds the reference organisation used across tests:
 *  Engineering dept → Full Stack team (lead: fsLead, member: john); deptHead heads Engineering
 *  ERP dept → X3 team (lead: x3Lead, member: paul), QA team (outsider)
 *  plus admin (Administrator = Super Admin), opsAdmin (Admin) and management. Roles come from tema_nexus.roles/employee_roles.
 */
async function seedOrg() {
  const passwordHash = await bcrypt.hash(PASSWORD, 4);
  // production role names, plus Department Head (not in production yet) to cover that scope
  // "Admin" (limited admin) is added by db/002_roles_and_teams.sql
  const roleNames = ['Administrator', 'Admin', 'Employee', 'Project Manager', 'Team Lead', 'Department Head'];
  const roles = {};
  for (const role_name of roleNames) roles[role_name] = await prisma.roles.create({ data: { role_name } });

  const eng = await prisma.departments.create({ data: { department_name: 'Engineering' } });
  const erp = await prisma.departments.create({ data: { department_name: 'ERP' } });
  const fs = await prisma.teams.create({ data: { team_name: 'Full Stack', department_id: eng.department_id } });
  const x3 = await prisma.teams.create({ data: { team_name: 'X3', department_id: erp.department_id } });
  const qa = await prisma.teams.create({ data: { team_name: 'QA', department_id: erp.department_id } });

  let n = 0;
  const mk = async (name, roleName, extra = {}) => {
    const e = await prisma.employees.create({
      data: {
        employee_code: `T${String(++n).padStart(4, '0')}`,
        employee_name: name,
        email: `${name.toLowerCase().replace(/\s+/g, '.')}@test.local`,
        ...extra,
      },
    });
    await prisma.employee_roles.create({ data: { employee_id: e.employee_id, role_id: roles[roleName].role_id } });
    await prisma.employee_credentials.create({ data: { employee_id: e.employee_id, password_hash: passwordHash } });
    return withId(e);
  };

  const admin = await mk('Admin', 'Administrator');
  const opsAdmin = await mk('Ops Admin', 'Admin');
  const management = await mk('Manager', 'Project Manager');
  const deptHead = await mk('Dept Head', 'Department Head', { department_id: eng.department_id });
  const fsLead = await mk('FS Lead', 'Team Lead', { team_id: fs.team_id, department_id: eng.department_id });
  const x3Lead = await mk('X3 Lead', 'Team Lead', { team_id: x3.team_id, department_id: erp.department_id });
  const john = await mk('John', 'Employee', { team_id: fs.team_id, department_id: eng.department_id });
  const paul = await mk('Paul', 'Employee', { team_id: x3.team_id, department_id: erp.department_id });
  const outsider = await mk('Olga', 'Employee', { team_id: qa.team_id, department_id: erp.department_id });

  await prisma.teams.update({ where: { team_id: fs.team_id }, data: { team_lead_employee_id: fsLead.id } });
  await prisma.teams.update({ where: { team_id: x3.team_id }, data: { team_lead_employee_id: x3Lead.id } });

  const coke = await prisma.clients.create({
    data: { client_code: 'COKE', client_name: 'Coke', email: 'buyer@coke.example', phone: '+15550001' },
  });
  const project = await prisma.projects.create({
    data: { project_code: 'COKE-ERP', project_name: 'Coke ERP', client_id: coke.client_id, project_manager_id: fsLead.id },
  });

  return {
    roles,
    depts: { eng, erp },
    teams: { fs, x3, qa },
    users: { admin, opsAdmin, management, deptHead, fsLead, x3Lead, john, paul, outsider },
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
