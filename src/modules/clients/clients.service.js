'use strict';

const prisma = require('../../config/prisma');
const ApiError = require('../../utils/ApiError');
const audit = require('../../services/audit.service');
const { toPrisma, envelope } = require('../../utils/pagination');
const { hasPermission, PERMISSIONS: P } = require('../../config/permissions');

const CONTACT_FIELDS = ['primary_contact_name', 'email', 'phone', 'address', 'notes'];

/** Strip confidential client contact data for roles without client:read_contact. */
function shape(actor, client) {
  if (!client || hasPermission(actor.role, P.CLIENT_READ_CONTACT)) return client;
  const out = { ...client };
  for (const f of CONTACT_FIELDS) delete out[f];
  return out;
}

async function list(actor, q) {
  const where = { deleted_at: null, ...(q.include_inactive ? {} : { is_active: true }) };
  if (q.q) {
    where.OR = [
      { client_name: { contains: q.q, mode: 'insensitive' } },
      { client_code: { contains: q.q, mode: 'insensitive' } },
    ];
  }
  const [items, total] = await prisma.$transaction([
    prisma.clients.findMany({
      where,
      include: { _count: { select: { projects: { where: { deleted_at: null } } } } },
      orderBy: { client_name: 'asc' },
      ...toPrisma(q),
    }),
    prisma.clients.count({ where }),
  ]);
  return envelope(items.map((c) => shape(actor, c)), total, q);
}

async function get(actor, id) {
  const client = await prisma.clients.findUnique({
    where: { client_id: id },
    include: {
      projects: {
        where: { deleted_at: null },
        select: { project_id: true, project_code: true, project_name: true, project_status: true },
        orderBy: { project_name: 'asc' },
      },
    },
  });
  if (!client || client.deleted_at) throw ApiError.notFound('Client');
  return shape(actor, client);
}

async function create(data, ctx) {
  const client = await prisma.clients.create({ data });
  await audit.record(ctx, { action: 'CLIENT_CREATE', entityType: 'client', entityId: client.client_id, after: client });
  return client;
}

async function update(id, data, ctx) {
  const before = await prisma.clients.findUnique({ where: { client_id: id } });
  if (!before || before.deleted_at) throw ApiError.notFound('Client');
  const client = await prisma.clients.update({ where: { client_id: id }, data });
  await audit.record(ctx, { action: 'CLIENT_UPDATE', entityType: 'client', entityId: id, before, after: client });
  return client;
}

async function remove(id, ctx) {
  const before = await prisma.clients.findUnique({ where: { client_id: id } });
  if (!before || before.deleted_at) throw ApiError.notFound('Client');
  await prisma.clients.update({ where: { client_id: id }, data: { deleted_at: new Date(), is_active: false } });
  await audit.record(ctx, { action: 'CLIENT_DELETE', entityType: 'client', entityId: id, before });
}

module.exports = { list, get, create, update, remove, shape };
