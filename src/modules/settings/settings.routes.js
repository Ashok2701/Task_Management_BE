'use strict';

const { Router } = require('express');
const prisma = require('../../config/prisma');
const audit = require('../../services/audit.service');
const settings = require('../../services/settings.service');
const ApiError = require('../../utils/ApiError');
const { validate, z } = require('../../middleware/validate');
const { requirePermission } = require('../../middleware/rbac');
const { PERMISSIONS: P } = require('../../config/permissions');

const keyParam = { params: z.object({ key: z.enum(Object.keys(settings.SETTINGS)) }) };

const r = Router();

r.get('/', requirePermission(P.SETTINGS_MANAGE), async (req, res) => {
  res.json({ data: await settings.list() });
});

r.put('/:key', requirePermission(P.SETTINGS_MANAGE), validate(keyParam), async (req, res) => {
  const { key } = req.valid.params;
  const parsed = settings.SETTINGS[key].schema.safeParse(req.body?.value);
  if (!parsed.success) throw ApiError.validation(parsed.error.issues.map((i) => ({ path: i.path.join('.'), message: i.message })));
  const before = await prisma.application_settings.findUnique({ where: { setting_key: key } });
  const row = await settings.set(key, parsed.data, req.user.id);
  await audit.record(req.auditCtx, {
    action: 'SETTING_UPDATE',
    entityType: 'application_setting',
    entityId: row.setting_id,
    before: before && { setting_value: before.setting_value },
    after: { setting_key: key, setting_value: row.setting_value },
  });
  res.json({ data: row });
});

module.exports = r;
