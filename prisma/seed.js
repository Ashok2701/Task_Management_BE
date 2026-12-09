'use strict';

/* Seeds a minimal organisation so the API can be explored immediately.
 * All users share SEED_PASSWORD (default below) – change it after first login. */
require('dotenv').config();
const bcrypt = require('bcryptjs');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();
const PASSWORD = process.env.SEED_PASSWORD || 'ChangeMe@12345';

async function main() {
  const passwordHash = await bcrypt.hash(PASSWORD, Number(process.env.BCRYPT_ROUNDS || 12));

  const eng = await prisma.department.upsert({
    where: { code: 'ENG' },
    update: {},
    create: { name: 'Engineering', code: 'ENG' },
  });
  const ops = await prisma.department.upsert({
    where: { code: 'ERP' },
    update: {},
    create: { name: 'ERP Solutions', code: 'ERP' },
  });

  const fullStack = await prisma.team.upsert({
    where: { code: 'FS' },
    update: {},
    create: { name: 'Full Stack Team', code: 'FS', departmentId: eng.id },
  });
  const x3 = await prisma.team.upsert({
    where: { code: 'X3' },
    update: {},
    create: { name: 'X3 Team', code: 'X3', departmentId: ops.id },
  });

  const mk = (employeeCode, name, email, role, extra = {}) =>
    prisma.user.upsert({
      where: { email },
      update: {},
      create: { employeeCode, name, email, role, passwordHash, ...extra },
    });

  const admin = await mk('E0001', 'PMO Admin', 'admin@tema.local', 'ADMIN', { designation: 'PMO' });
  await mk('E0002', 'Maria Management', 'management@tema.local', 'MANAGEMENT', { designation: 'COO' });
  const head = await mk('E0003', 'Dev Head', 'head.eng@tema.local', 'DEPARTMENT_HEAD', {
    departmentId: eng.id,
    designation: 'Head of Engineering',
  });
  const fsLead = await mk('E0010', 'Fiona Lead', 'lead.fs@tema.local', 'TEAM_LEAD', {
    teamId: fullStack.id,
    departmentId: eng.id,
  });
  const x3Lead = await mk('E0020', 'Xavier Lead', 'lead.x3@tema.local', 'TEAM_LEAD', {
    teamId: x3.id,
    departmentId: ops.id,
  });
  await mk('E0011', 'John Doe', 'john@tema.local', 'EMPLOYEE', {
    teamId: fullStack.id,
    departmentId: eng.id,
    designation: 'Full Stack Developer',
  });
  await mk('E0021', 'Paul Smith', 'paul@tema.local', 'EMPLOYEE', {
    teamId: x3.id,
    departmentId: ops.id,
    designation: 'X3 Consultant',
  });

  await prisma.department.update({ where: { id: eng.id }, data: { headId: head.id } });
  await prisma.team.update({ where: { id: fullStack.id }, data: { leadId: fsLead.id } });
  await prisma.team.update({ where: { id: x3.id }, data: { leadId: x3Lead.id } });

  const coke = await prisma.client.upsert({
    where: { code: 'COKE' },
    update: {},
    create: { code: 'COKE', name: 'Coke', industry: 'Beverages', accountManagerId: admin.id },
  });
  await prisma.project.upsert({
    where: { code: 'COKE-ERP' },
    update: {},
    create: {
      code: 'COKE-ERP',
      name: 'Coke ERP Rollout',
      clientId: coke.id,
      ownerId: fsLead.id,
      teams: { connect: [{ id: fullStack.id }, { id: x3.id }] },
    },
  });

  await prisma.systemSetting.upsert({
    where: { key: 'dependency.requireLeadAcceptance' },
    update: {},
    create: { key: 'dependency.requireLeadAcceptance', value: false },
  });

  // eslint-disable-next-line no-console
  console.log(`Seed complete. Users share password: ${PASSWORD}`);
}

main()
  .catch((e) => {
    // eslint-disable-next-line no-console
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
