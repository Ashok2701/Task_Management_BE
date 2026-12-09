'use strict';

const prisma = require('../../config/prisma');
const ApiError = require('../../utils/ApiError');
const audit = require('../../services/audit.service');
const { toPrisma, envelope } = require('../../utils/pagination');
const { hasPermission, PERMISSIONS: P } = require('../../config/permissions');
const { userMiniSelect } = require('../../utils/sanitize');

const CONTACT_FIELDS = ['contactName', 'contactEmail', 'contactPhone', 'address', 'notes'];

/** Strip confidential client contact data for roles without client:read_contact. */
function shape(actor, client) {
  if (!client || hasPermission(actor.role, P.CLIENT_READ_CONTACT)) return client;
  const out = { ...client };
  for (const f of CONTACT_FIELDS) delete out[f];
  return out;
}

async function list(actor, q) {
  const where = { status: q.status || 'ACTIVE' };
  if (q.q) {
    where.OR = [
      { name: { contains: q.q, mode: 'insensitive' } },
      { code: { contains: q.q, mode: 'insensitive' } },
    ];
  }
  const [items, total] = await prisma.$transaction([
    prisma.client.findMany({
      where,
      include: { accountManager: { select: userMiniSelect }, _count: { select: { projects: true } } },
      orderBy: { name: 'asc' },
      ...toPrisma(q),
    }),
    prisma.client.count({ where }),
  ]);
  return envelope(
    items.map((c) => shape(actor, c)),
    total,
    q
  );
}

async function get(actor, id) {
  const client = await prisma.client.findUnique({
    where: { id },
    include: {
      accountManager: { select: userMiniSelect },
      projects: { select: { id: true, code: true, name: true, status: true } },
    },
  });
  if (!client) throw ApiError.notFound('Client');
  return shape(actor, client);
}

async function create(data, ctx) {
  const client = await prisma.client.create({ data });
  await audit.record(ctx, { action: 'CLIENT_CREATE', entityType: 'CLIENT', entityId: client.id, after: client });
  return client;
}

async function update(id, data, ctx) {
  const before = await prisma.client.findUnique({ where: { id } });
  if (!before) throw ApiError.notFound('Client');
  const client = await prisma.client.update({ where: { id }, data });
  await audit.record(ctx, { action: 'CLIENT_UPDATE', entityType: 'CLIENT', entityId: id, before, after: client });
  return client;
}

module.exports = { list, get, create, update, shape };
