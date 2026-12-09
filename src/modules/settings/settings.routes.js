'use strict';

const { Router } = require('express');
const prisma = require('../../config/prisma');
const audit = require('../../services/audit.service');
const ApiError = require('../../utils/ApiError');
const { validate, z, id } = require('../../middleware/validate');
const { requirePermission } = require('../../middleware/rbac');
const { PERMISSIONS: P } = require('../../config/permissions');

/** Whitelisted runtime settings and their value schemas. */
const SETTINGS = {
  // false | true | { teamIds: [...] } – require Team Lead acceptance before dependency work starts
  'dependency.requireLeadAcceptance': z.union([z.boolean(), z.object({ teamIds: z.array(id) })]),
  // which roles may confirm intake drafts (in addition to the draft's suggested assignee)
  'intake.reviewerRoles': z.array(z.enum(['EMPLOYEE', 'TEAM_LEAD', 'DEPARTMENT_HEAD', 'MANAGEMENT', 'ADMIN'])).min(1),
  // minimum score (0..1) before an inbound message becomes a task draft
  'intake.taskScoreThreshold': z.number().min(0).max(1),
};

const keyParam = { params: z.object({ key: z.enum(Object.keys(SETTINGS)) }) };

const r = Router();

r.get('/', requirePermission(P.SETTINGS_MANAGE), async (req, res) => {
  const rows = await prisma.systemSetting.findMany({ where: { key: { in: Object.keys(SETTINGS) } } });
  res.json({ data: Object.fromEntries(rows.map((s) => [s.key, s.value])) });
});

r.put('/:key', requirePermission(P.SETTINGS_MANAGE), validate(keyParam), async (req, res) => {
  const { key } = req.valid.params;
  const parsed = SETTINGS[key].safeParse(req.body?.value);
  if (!parsed.success) throw ApiError.validation(parsed.error.issues.map((i) => ({ path: i.path.join('.'), message: i.message })));
  const before = await prisma.systemSetting.findUnique({ where: { key } });
  const row = await prisma.systemSetting.upsert({
    where: { key },
    update: { value: parsed.data },
    create: { key, value: parsed.data },
  });
  await audit.record(req.auditCtx, { action: 'SETTING_UPDATE', entityType: 'SETTING', entityId: key, before, after: row });
  res.json({ data: row });
});

module.exports = r;
