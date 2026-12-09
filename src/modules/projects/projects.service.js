'use strict';

const prisma = require('../../config/prisma');
const ApiError = require('../../utils/ApiError');
const audit = require('../../services/audit.service');
const { toPrisma, envelope } = require('../../utils/pagination');
const { hasPermission, PERMISSIONS: P } = require('../../config/permissions');
const { userMiniSelect } = require('../../utils/sanitize');

const include = {
  client: { select: { id: true, code: true, name: true } },
  owner: { select: userMiniSelect },
  teams: { select: { id: true, name: true, code: true } },
};

async function list(q) {
  const where = {};
  if (q.clientId) where.clientId = q.clientId;
  if (q.status) where.status = q.status;
  if (q.teamId) where.teams = { some: { id: q.teamId } };
  if (q.q) {
    where.OR = [
      { name: { contains: q.q, mode: 'insensitive' } },
      { code: { contains: q.q, mode: 'insensitive' } },
    ];
  }
  const [items, total] = await prisma.$transaction([
    prisma.project.findMany({
      where,
      include: { ...include, _count: { select: { tasks: { where: { deletedAt: null } } } } },
      orderBy: { name: 'asc' },
      ...toPrisma(q),
    }),
    prisma.project.count({ where }),
  ]);
  return envelope(items, total, q);
}

async function get(id) {
  const project = await prisma.project.findUnique({ where: { id }, include });
  if (!project) throw ApiError.notFound('Project');
  const byStatus = await prisma.task.groupBy({
    by: ['status'],
    where: { projectId: id, deletedAt: null },
    _count: { _all: true },
  });
  project.taskSummary = Object.fromEntries(byStatus.map((r) => [r.status, r._count._all]));
  return project;
}

async function create(data, ctx) {
  const { teamIds, ...rest } = data;
  const project = await prisma.project.create({
    data: { ...rest, ...(teamIds ? { teams: { connect: teamIds.map((id) => ({ id })) } } : {}) },
    include,
  });
  await audit.record(ctx, { action: 'PROJECT_CREATE', entityType: 'PROJECT', entityId: project.id, after: data });
  return project;
}

async function update(actor, id, data, ctx) {
  const before = await prisma.project.findUnique({ where: { id }, include: { teams: { select: { id: true } } } });
  if (!before) throw ApiError.notFound('Project');
  const canWrite = hasPermission(actor.role, P.PROJECT_WRITE) || before.ownerId === actor.id;
  if (!canWrite) throw ApiError.forbidden();
  if (data.ownerId !== undefined && !hasPermission(actor.role, P.PROJECT_WRITE)) {
    throw ApiError.forbidden('Only Department Heads and above can change project ownership');
  }
  const { teamIds, ...rest } = data;
  const project = await prisma.project.update({
    where: { id },
    data: { ...rest, ...(teamIds ? { teams: { set: teamIds.map((t) => ({ id: t })) } } : {}) },
    include,
  });
  await audit.record(ctx, { action: 'PROJECT_UPDATE', entityType: 'PROJECT', entityId: id, before, after: data });
  return project;
}

module.exports = { list, get, create, update };
