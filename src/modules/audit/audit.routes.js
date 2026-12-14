'use strict';

const { Router } = require('express');
const prisma = require('../../config/prisma');
const { validate, z, id } = require('../../middleware/validate');
const { requirePermission } = require('../../middleware/rbac');
const { PERMISSIONS: P } = require('../../config/permissions');
const { paginationQuery, toPrisma, envelope } = require('../../utils/pagination');
const { employeeMini } = require('../../utils/sanitize');

const listSchema = {
  query: z.object({
    ...paginationQuery,
    actor_employee_id: id.optional(),
    entity_type: z.string().trim().max(100).optional(),
    entity_id: id.optional(),
    action: z.string().trim().max(100).optional(),
    from: z.coerce.date().optional(),
    to: z.coerce.date().optional(),
  }),
};

async function list(req, res) {
  const q = req.valid.query;
  const where = {
    ...(q.actor_employee_id && { actor_employee_id: q.actor_employee_id }),
    ...(q.entity_type && { entity_type: q.entity_type }),
    ...(q.entity_id && { entity_id: q.entity_id }),
    ...(q.action && { action: q.action }),
    ...((q.from || q.to) && { occurred_at: { ...(q.from && { gte: q.from }), ...(q.to && { lte: q.to }) } }),
  };
  const [items, total] = await prisma.$transaction([
    prisma.audit_logs.findMany({ where, include: { actor: { select: employeeMini } }, orderBy: { occurred_at: 'desc' }, ...toPrisma(q) }),
    prisma.audit_logs.count({ where }),
  ]);
  res.json(envelope(items, total, q));
}

// Audit logs are append-only: there are deliberately no update/delete endpoints.
const r = Router();
r.get('/', requirePermission(P.AUDIT_READ), validate(listSchema), list);

module.exports = r;
