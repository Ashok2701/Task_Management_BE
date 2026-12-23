'use strict';

/* Demo data for a LOCAL development copy of tema_nexus (built from db/schema/tema_nexus.sql
 * + db/001_app_auth.sql, e.g. via docker compose). It refuses to run against any
 * non-local host unless SEED_ALLOW_REMOTE=true – never seed the shared database.
 * All demo logins share SEED_PASSWORD. */
require('dotenv').config({ quiet: true });
const bcrypt = require('bcryptjs');
const { PrismaClient } = require('@prisma/client');

const host = new URL(process.env.DATABASE_URL).hostname;
if (!['localhost', '127.0.0.1', 'db'].includes(host) && process.env.SEED_ALLOW_REMOTE !== 'true') {
  console.error(`Refusing to seed ${host}: seed is for local development databases only.`);
  process.exit(1);
}

const prisma = new PrismaClient();
const PASSWORD = process.env.SEED_PASSWORD || 'ChangeMe@12345';

async function role(name) {
  return (await prisma.roles.findFirst({ where: { role_name: name } })) || prisma.roles.create({ data: { role_name: name } });
}

async function main() {
  const passwordHash = await bcrypt.hash(PASSWORD, Number(process.env.BCRYPT_ROUNDS || 12));
  const roles = {};
  for (const r of ['SuperAdmin', 'Administrator', 'Management', 'Team Lead', 'Scrum Master', 'Employee']) roles[r] = await role(r);

  const dept = async (department_name) =>
    prisma.departments.upsert({ where: { department_name }, update: {}, create: { department_name } });
  const team = async (team_name, department_id) =>
    prisma.teams.upsert({ where: { team_name }, update: {}, create: { team_name, department_id } });

  const erp = await dept('ERP'); // all teams belong to one department
  const fs = await team('Full Stack', erp.department_id);
  const x3 = await team('X3', erp.department_id);

  const person = async (employee_code, employee_name, email, roleName, extra = {}) => {
    const e = await prisma.employees.upsert({ where: { email }, update: {}, create: { employee_code, employee_name, email, ...extra } });
    await prisma.employee_roles.createMany({ data: [{ employee_id: e.employee_id, role_id: roles[roleName].role_id }], skipDuplicates: true });
    await prisma.employee_credentials.upsert({ where: { employee_id: e.employee_id }, update: {}, create: { employee_id: e.employee_id, password_hash: passwordHash } });
    return e;
  };

  await person('E0001', 'PMO Admin', 'admin@tema-systems.com', 'SuperAdmin');
  await person('E0002', 'Priya PM', 'pm@tema-systems.com', 'Management', { department_id: erp.department_id });
  const fsLead = await person('E0003', 'Full Stack Lead', 'fs.lead@tema-systems.com', 'Team Lead', { team_id: fs.team_id, department_id: erp.department_id });
  const x3Lead = await person('E0004', 'X3 Lead', 'x3.lead@tema-systems.com', 'Team Lead', { team_id: x3.team_id, department_id: erp.department_id });
  await person('E0005', 'John Doe', 'john@tema-systems.com', 'Employee', { team_id: fs.team_id, department_id: erp.department_id, reporting_manager_id: fsLead.employee_id });
  await person('E0006', 'Paul Smith', 'paul@tema-systems.com', 'Employee', { team_id: x3.team_id, department_id: erp.department_id, reporting_manager_id: x3Lead.employee_id });

  await prisma.teams.update({ where: { team_id: fs.team_id }, data: { team_lead_employee_id: fsLead.employee_id } });
  await prisma.teams.update({ where: { team_id: x3.team_id }, data: { team_lead_employee_id: x3Lead.employee_id } });

  const coke = await prisma.clients.upsert({
    where: { client_code: 'COKE' },
    update: {},
    create: { client_code: 'COKE', client_name: 'Coke', email: 'ops@coke.example', phone: '+15550001' },
  });
  await prisma.projects.upsert({
    where: { project_code: 'COKE-ERP' },
    update: {},
    create: { project_code: 'COKE-ERP', project_name: 'Coke ERP Rollout', client_id: coke.client_id, project_manager_id: fsLead.employee_id },
  });

  console.log(`Seeded demo org. Log in as admin@tema-systems.com / ${PASSWORD} (change it).`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
