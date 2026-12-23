'use strict';

const { Router } = require('express');
const prisma = require('../../config/prisma');
const audit = require('../../services/audit.service');
const settings = require('../../services/settings.service');
const ApiError = require('../../utils/ApiError');
const { validate, z } = require('../../middleware/validate');
const { requireAnyPermission } = require('../../middleware/rbac');
const { PERMISSIONS: P } = require('../../config/permissions');
const { effectiveRole } = require('../../config/roles');

const keyParam = { params: z.object({ key: z.enum(Object.keys(settings.SETTINGS)) }) };

async function assertAdministrators(ids) {
  const people = await prisma.employees.findMany({
    where: { employee_id: { in: ids }, deleted_at: null },
    select: { employee_roles: { select: { role: { select: { role_name: true } } } } },
  });
  const admins = people.filter((e) => effectiveRole(e.employee_roles.map((x) => x.role.role_name)) === 'ADMIN');
  if (admins.length !== ids.length) throw ApiError.badRequest('Only employees with the role Administrator can be named here');
}

const r = Router();

const reachable = requireAnyPermission(P.SETTINGS_MANAGE, P.WORKING_DAYS_MANAGE);

r.get('/', reachable, async (req, res) => {
  res.json({ data: await settings.list(req.user) });
});

r.put('/:key', reachable, validate(keyParam), async (req, res) => {
  const { key } = req.valid.params;
  if (!settings.canSet(req.user, key)) throw ApiError.forbidden('You may not change this setting');
  const parsed = settings.SETTINGS[key].schema.safeParse(req.body?.value);
  if (!parsed.success) throw ApiError.validation(parsed.error.issues.map((i) => ({ path: i.path.join('.'), message: i.message })));
  if (key === 'reminders.administrators') await assertAdministrators(parsed.data);
  // saved and audited together, or not at all
  const row = await prisma.$transaction(async (tx) => {
    const before = await settings.get(key, tx); // the value in force, also when it was only the default
    const saved = await settings.set(key, parsed.data, req.user.id, tx);
    await audit.record(
      req.auditCtx,
      {
        action: 'SETTING_UPDATE',
        entityType: 'application_setting',
        entityId: saved.setting_id,
        before: { setting_key: key, setting_value: before },
        after: { setting_key: key, setting_value: saved.setting_value },
      },
      tx
    );
    return saved;
  });
  res.json({ data: row });
});

module.exports = r;
