'use strict';

const prisma = require('../../config/prisma');
const ApiError = require('../../utils/ApiError');
const audit = require('../../services/audit.service');
const { hashPassword } = require('../auth/auth.service');
const { publicUser } = require('../../utils/sanitize');
const { toPrisma, envelope } = require('../../utils/pagination');
const { hasPermission, PERMISSIONS: P } = require('../../config/permissions');

const directorySelect = {
  id: true,
  employeeCode: true,
  name: true,
  email: true,
  phone: true,
  designation: true,
  role: true,
  status: true,
  teamId: true,
  departmentId: true,
  team: { select: { id: true, name: true, code: true } },
  department: { select: { id: true, name: true, code: true } },
};

async function list(actor, q) {
  const where = {};
  // Only admins can browse deactivated accounts
  where.status = hasPermission(actor.role, P.USER_DEACTIVATE) ? q.status : 'ACTIVE';
  if (q.teamId) where.teamId = q.teamId;
  if (q.departmentId) where.departmentId = q.departmentId;
  if (q.role) where.role = q.role;
  if (q.q) {
    where.OR = [
      { name: { contains: q.q, mode: 'insensitive' } },
      { email: { contains: q.q, mode: 'insensitive' } },
      { employeeCode: { contains: q.q, mode: 'insensitive' } },
    ];
  }
  const [items, total] = await prisma.$transaction([
    prisma.user.findMany({ where, select: directorySelect, orderBy: { name: 'asc' }, ...toPrisma(q) }),
    prisma.user.count({ where }),
  ]);
  return envelope(items, total, q);
}

async function get(actor, id) {
  const user = await prisma.user.findUnique({
    where: { id },
    select: {
      ...directorySelect,
      lastLoginAt: true,
      createdAt: true,
      ledTeams: { select: { id: true, name: true } },
      headedDepartments: { select: { id: true, name: true } },
    },
  });
  if (!user) throw ApiError.notFound('User');
  if (user.status !== 'ACTIVE' && !hasPermission(actor.role, P.USER_DEACTIVATE)) throw ApiError.notFound('User');
  if (actor.id !== id && !hasPermission(actor.role, P.USER_UPDATE)) delete user.lastLoginAt;
  return user;
}

async function create(data, ctx) {
  const { password, ...rest } = data;
  const user = await prisma.user.create({ data: { ...rest, passwordHash: await hashPassword(password) } });
  await audit.record(ctx, { action: 'USER_CREATE', entityType: 'USER', entityId: user.id, after: publicUser(user) });
  return publicUser(user);
}

const SELF_EDITABLE = new Set(['name', 'phone']);

async function update(actor, id, data, ctx) {
  const before = await prisma.user.findUnique({ where: { id } });
  if (!before) throw ApiError.notFound('User');

  const isAdmin = hasPermission(actor.role, P.USER_UPDATE);
  if (!isAdmin) {
    if (actor.id !== id) throw ApiError.forbidden();
    const illegal = Object.keys(data).filter((k) => !SELF_EDITABLE.has(k));
    if (illegal.length) throw ApiError.forbidden(`You cannot change: ${illegal.join(', ')}`);
  }
  if (data.role && data.role !== before.role) {
    if (!hasPermission(actor.role, P.USER_CHANGE_ROLE)) throw ApiError.forbidden('Only Admin/PMO can change roles');
    if (actor.id === id) throw ApiError.badRequest('You cannot change your own role');
  }

  const user = await prisma.user.update({ where: { id }, data });
  await audit.record(ctx, {
    action: data.role && data.role !== before.role ? 'USER_ROLE_CHANGE' : 'USER_UPDATE',
    entityType: 'USER',
    entityId: id,
    before: publicUser(before),
    after: publicUser(user),
  });
  return publicUser(user);
}

async function setStatus(actor, id, status, ctx) {
  if (actor.id === id) throw ApiError.badRequest('You cannot change your own account status');
  const before = await prisma.user.findUnique({ where: { id } });
  if (!before) throw ApiError.notFound('User');
  const ops = [prisma.user.update({ where: { id }, data: { status } })];
  if (status === 'INACTIVE') {
    ops.push(prisma.refreshToken.updateMany({ where: { userId: id, revokedAt: null }, data: { revokedAt: new Date() } }));
  }
  const [user] = await prisma.$transaction(ops);
  await audit.record(ctx, {
    action: status === 'INACTIVE' ? 'USER_DEACTIVATE' : 'USER_ACTIVATE',
    entityType: 'USER',
    entityId: id,
    before: { status: before.status },
    after: { status },
  });
  return publicUser(user);
}

async function resetPassword(id, newPassword, ctx) {
  await prisma.$transaction([
    prisma.user.update({
      where: { id },
      data: { passwordHash: await hashPassword(newPassword), passwordChangedAt: new Date() },
    }),
    prisma.refreshToken.updateMany({ where: { userId: id, revokedAt: null }, data: { revokedAt: new Date() } }),
  ]);
  await audit.record(ctx, { action: 'USER_PASSWORD_RESET', entityType: 'USER', entityId: id });
}

module.exports = { list, get, create, update, setStatus, resetPassword };
