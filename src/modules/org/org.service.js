'use strict';

const prisma = require('../../config/prisma');
const ApiError = require('../../utils/ApiError');
const audit = require('../../services/audit.service');
const { userMiniSelect } = require('../../utils/sanitize');

const teamInclude = {
  department: { select: { id: true, name: true, code: true } },
  lead: { select: userMiniSelect },
  _count: { select: { members: { where: { status: 'ACTIVE' } } } },
};

async function ensureRole(userId, roles, label) {
  if (!userId) return;
  const u = await prisma.user.findUnique({ where: { id: userId }, select: { role: true, status: true } });
  if (!u || u.status !== 'ACTIVE') throw ApiError.badRequest(`${label} must be an active user`);
  if (!roles.includes(u.role)) throw ApiError.badRequest(`${label} must have one of roles: ${roles.join(', ')}`);
}

module.exports = {
  listTeams: () => prisma.team.findMany({ include: teamInclude, orderBy: { name: 'asc' } }),

  async getTeam(id) {
    const team = await prisma.team.findUnique({
      where: { id },
      include: {
        ...teamInclude,
        members: { where: { status: 'ACTIVE' }, select: { ...userMiniSelect, role: true, designation: true, email: true } },
      },
    });
    if (!team) throw ApiError.notFound('Team');
    return team;
  },

  async createTeam(data, ctx) {
    await ensureRole(data.leadId, ['TEAM_LEAD', 'DEPARTMENT_HEAD', 'MANAGEMENT', 'ADMIN'], 'Team lead');
    const team = await prisma.team.create({ data, include: teamInclude });
    await audit.record(ctx, { action: 'TEAM_CREATE', entityType: 'TEAM', entityId: team.id, after: data });
    return team;
  },

  async updateTeam(id, data, ctx) {
    await ensureRole(data.leadId, ['TEAM_LEAD', 'DEPARTMENT_HEAD', 'MANAGEMENT', 'ADMIN'], 'Team lead');
    const before = await prisma.team.findUnique({ where: { id } });
    if (!before) throw ApiError.notFound('Team');
    const team = await prisma.team.update({ where: { id }, data, include: teamInclude });
    await audit.record(ctx, { action: 'TEAM_UPDATE', entityType: 'TEAM', entityId: id, before, after: data });
    return team;
  },

  async addMembers(id, userIds, ctx) {
    const team = await prisma.team.findUnique({ where: { id } });
    if (!team) throw ApiError.notFound('Team');
    const res = await prisma.user.updateMany({
      where: { id: { in: userIds } },
      data: { teamId: id, ...(team.departmentId ? { departmentId: team.departmentId } : {}) },
    });
    await audit.record(ctx, { action: 'TEAM_MEMBERS_ADD', entityType: 'TEAM', entityId: id, after: { userIds } });
    return { updated: res.count };
  },

  listDepartments: () =>
    prisma.department.findMany({
      include: { head: { select: userMiniSelect }, teams: { select: { id: true, name: true, code: true } } },
      orderBy: { name: 'asc' },
    }),

  async createDepartment(data, ctx) {
    await ensureRole(data.headId, ['DEPARTMENT_HEAD', 'MANAGEMENT', 'ADMIN'], 'Department head');
    const d = await prisma.department.create({ data });
    await audit.record(ctx, { action: 'DEPARTMENT_CREATE', entityType: 'DEPARTMENT', entityId: d.id, after: data });
    return d;
  },

  async updateDepartment(id, data, ctx) {
    await ensureRole(data.headId, ['DEPARTMENT_HEAD', 'MANAGEMENT', 'ADMIN'], 'Department head');
    const before = await prisma.department.findUnique({ where: { id } });
    if (!before) throw ApiError.notFound('Department');
    const d = await prisma.department.update({ where: { id }, data });
    await audit.record(ctx, { action: 'DEPARTMENT_UPDATE', entityType: 'DEPARTMENT', entityId: id, before, after: data });
    return d;
  },
};
