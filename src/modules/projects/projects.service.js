'use strict';

const prisma = require('../../config/prisma');
const ApiError = require('../../utils/ApiError');
const audit = require('../../services/audit.service');
const { toPrisma, envelope } = require('../../utils/pagination');
const { hasPermission, PERMISSIONS: P } = require('../../config/permissions');
const { employeeMini, clientMini } = require('../../utils/sanitize');

const include = {
  client: { select: clientMini },
  project_manager: { select: employeeMini },
};

async function list(q) {
  const where = { deleted_at: null };
  if (q.client_id) where.client_id = q.client_id;
  if (q.project_manager_id) where.project_manager_id = q.project_manager_id;
  if (q.project_status) where.project_status = q.project_status;
  if (q.q) {
    where.OR = [
      { project_name: { contains: q.q, mode: 'insensitive' } },
      { project_code: { contains: q.q, mode: 'insensitive' } },
    ];
  }
  const [items, total] = await prisma.$transaction([
    prisma.projects.findMany({
      where,
      include: { ...include, _count: { select: { tasks: { where: { deleted_at: null } } } } },
      orderBy: { project_name: 'asc' },
      ...toPrisma(q),
    }),
    prisma.projects.count({ where }),
  ]);
  return envelope(items, total, q);
}

async function findOrThrow(id) {
  const p = await prisma.projects.findUnique({ where: { project_id: id } });
  if (!p || p.deleted_at) throw ApiError.notFound('Project');
  return p;
}

async function get(id) {
  const project = await prisma.projects.findUnique({
    where: { project_id: id },
    include: { ...include, project_milestones: { orderBy: [{ due_date: { sort: 'asc', nulls: 'last' } }] } },
  });
  if (!project || project.deleted_at) throw ApiError.notFound('Project');
  const byStatus = await prisma.tasks.groupBy({
    by: ['status'],
    where: { project_id: id, deleted_at: null },
    _count: { _all: true },
  });
  project.task_summary = Object.fromEntries(byStatus.map((r) => [r.status, r._count._all]));
  return project;
}

const canManage = (actor, project) => hasPermission(actor.role, P.PROJECT_WRITE) || project.project_manager_id === actor.id;

async function create(data, ctx) {
  const project = await prisma.projects.create({ data, include });
  await audit.record(ctx, { action: 'PROJECT_CREATE', entityType: 'project', entityId: project.project_id, after: data });
  return project;
}

async function update(actor, id, data, ctx) {
  const before = await findOrThrow(id);
  if (!canManage(actor, before)) throw ApiError.forbidden();
  if ((data.project_manager_id !== undefined || data.client_id !== undefined) && !hasPermission(actor.role, P.PROJECT_WRITE)) {
    throw ApiError.forbidden('Only Department Heads and above can change the client or project manager');
  }
  const project = await prisma.projects.update({ where: { project_id: id }, data, include });
  await audit.record(ctx, { action: 'PROJECT_UPDATE', entityType: 'project', entityId: id, before, after: data });
  return project;
}

async function remove(id, ctx) {
  const before = await findOrThrow(id);
  await prisma.projects.update({ where: { project_id: id }, data: { deleted_at: new Date() } });
  await audit.record(ctx, { action: 'PROJECT_DELETE', entityType: 'project', entityId: id, before });
}

async function createMilestone(actor, projectId, data, ctx) {
  const project = await findOrThrow(projectId);
  if (!canManage(actor, project)) throw ApiError.forbidden();
  const m = await prisma.project_milestones.create({ data: { ...data, project_id: projectId, created_by: actor.id } });
  await audit.record(ctx, { action: 'MILESTONE_CREATE', entityType: 'project_milestone', entityId: m.milestone_id, after: data });
  return m;
}

async function updateMilestone(actor, projectId, milestoneId, data, ctx) {
  const project = await findOrThrow(projectId);
  if (!canManage(actor, project)) throw ApiError.forbidden();
  const before = await prisma.project_milestones.findFirst({ where: { milestone_id: milestoneId, project_id: projectId } });
  if (!before) throw ApiError.notFound('Milestone');
  const patch = { ...data };
  if (data.milestone_status === 'Completed' && !before.completed_at) patch.completed_at = new Date();
  if (data.milestone_status && data.milestone_status !== 'Completed') patch.completed_at = null;
  const m = await prisma.project_milestones.update({ where: { milestone_id: milestoneId }, data: patch });
  await audit.record(ctx, { action: 'MILESTONE_UPDATE', entityType: 'project_milestone', entityId: milestoneId, before, after: patch });
  return m;
}

async function removeMilestone(actor, projectId, milestoneId, ctx) {
  const project = await findOrThrow(projectId);
  if (!canManage(actor, project)) throw ApiError.forbidden();
  const res = await prisma.project_milestones.deleteMany({ where: { milestone_id: milestoneId, project_id: projectId } });
  if (!res.count) throw ApiError.notFound('Milestone');
  await audit.record(ctx, { action: 'MILESTONE_DELETE', entityType: 'project_milestone', entityId: milestoneId });
}

module.exports = { list, get, create, update, remove, createMilestone, updateMilestone, removeMilestone };
