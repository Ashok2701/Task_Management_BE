'use strict';

const { Router } = require('express');
const prisma = require('../../config/prisma');
const { validate, z, id } = require('../../middleware/validate');
const { requirePermission } = require('../../middleware/rbac');
const { PERMISSIONS: P } = require('../../config/permissions');
const { paginationQuery, toPrisma, envelope } = require('../../utils/pagination');
const { userMiniSelect } = require('../../utils/sanitize');

const listSchema = {
  query: z.object({
    ...paginationQuery,
    actorId: id.optional(),
    entityType: z.string().trim().max(50).optional(),
    entityId: z.string().trim().max(100).optional(),
    action: z.string().trim().max(50).optional(),
    from: z.coerce.date().optional(),
    to: z.coerce.date().optional(),
  }),
};

// Controller
async function list(req, res) {
  const q = req.valid.query;
  const where = {
    ...(q.actorId && { actorId: q.actorId }),
    ...(q.entityType && { entityType: q.entityType }),
    ...(q.entityId && { entityId: q.entityId }),
    ...(q.action && { action: q.action }),
    ...((q.from || q.to) && { createdAt: { ...(q.from && { gte: q.from }), ...(q.to && { lte: q.to }) } }),
  };
  const [items, total] = await prisma.$transaction([
    prisma.auditLog.findMany({
      where,
      include: { actor: { select: userMiniSelect } },
      orderBy: { createdAt: 'desc' },
      ...toPrisma(q),
    }),
    prisma.auditLog.count({ where }),
  ]);
  res.json(envelope(items, total, q));
}

// Audit logs are append-only: there are deliberately no update/delete endpoints.
const r = Router();
r.get('/', requirePermission(P.AUDIT_READ), validate(listSchema), list);

module.exports = r;
