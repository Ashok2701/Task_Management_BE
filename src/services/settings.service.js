'use strict';

const prisma = require('../config/prisma');
const { z, id } = require('../middleware/validate');

/**
 * Runtime settings stored in tema_nexus.application_settings.
 * Only whitelisted keys are writable through the API.
 */
const SETTINGS = {
  // false | true | { teamIds: [...] } – dependency waits for the Team Lead to allocate an employee
  'dependency.requireLeadAcceptance': {
    schema: z.union([z.boolean(), z.object({ teamIds: z.array(id) })]),
    default: false,
    description: 'Require the dependency team lead to allocate/accept before work starts',
  },
  // API roles that review ALL intake messages. Everyone else sees only drafts suggested
  // to them or matched to a team they lead.
  'intake.reviewerRoles': {
    schema: z.array(z.enum(['EMPLOYEE', 'TEAM_LEAD', 'DEPARTMENT_HEAD', 'MANAGEMENT', 'ADMIN', 'SUPER_ADMIN'])).min(1),
    default: ['MANAGEMENT', 'ADMIN', 'SUPER_ADMIN'],
    description: 'Roles that review all WhatsApp/email intake (team leads always see drafts for their teams)',
  },
  // minimum score (0..1) before an inbound message becomes a task draft
  'intake.taskScoreThreshold': {
    schema: z.number().min(0).max(1),
    default: 0.35,
    description: 'Minimum task-likeness score for an inbound message to become a draft',
  },
};

async function get(key, tx = prisma) {
  const def = SETTINGS[key];
  const row = await tx.application_settings.findUnique({ where: { setting_key: key } });
  if (!row) return def?.default;
  if (!def) return row.setting_value;
  const parsed = def.schema.safeParse(row.setting_value);
  return parsed.success ? parsed.data : def.default;
}

async function list() {
  const rows = await prisma.application_settings.findMany({ orderBy: { setting_key: 'asc' } });
  const byKey = new Map(rows.map((r) => [r.setting_key, r]));
  const out = Object.entries(SETTINGS).map(([key, d]) => ({
    setting_key: key,
    setting_value: byKey.get(key)?.setting_value ?? d.default,
    description: byKey.get(key)?.description ?? d.description,
    is_default: !byKey.has(key),
    writable: true,
  }));
  for (const r of rows) {
    if (SETTINGS[r.setting_key]) continue;
    out.push({
      setting_key: r.setting_key,
      setting_value: r.is_secret ? '***' : r.setting_value,
      description: r.description,
      is_secret: r.is_secret,
      writable: false,
    });
  }
  return out;
}

async function set(key, value, actorId) {
  return prisma.application_settings.upsert({
    where: { setting_key: key },
    update: { setting_value: value, updated_by: actorId },
    create: { setting_key: key, setting_value: value, updated_by: actorId, description: SETTINGS[key]?.description },
  });
}

module.exports = { SETTINGS, get, list, set };
