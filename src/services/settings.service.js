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
    schema: z.array(z.enum(['EMPLOYEE', 'SCRUM_MASTER', 'TEAM_LEAD', 'DEPARTMENT_HEAD', 'MANAGEMENT', 'ADMIN', 'SUPER_ADMIN'])).min(1),
    default: ['MANAGEMENT', 'ADMIN', 'SUPER_ADMIN'],
    description: 'Roles that review all WhatsApp/email intake (team leads always see drafts for their teams)',
  },
  // minimum score (0..1) before an inbound message becomes a task draft
  'intake.taskScoreThreshold': {
    schema: z.number().min(0).max(1),
    default: 0.35,
    description: 'Minimum task-likeness score for an inbound message to become a draft',
  },
  // days back an employee may log or correct their own work; their Team Lead and above have no limit
  'worklog.correctionWindowDays': {
    schema: z.number().int().min(0).max(366),
    default: 31,
    description: 'How many days back employees may add or correct their own work entries',
  },
  // set to the ERP department by db/006_fix_dashboard_data.sql
  'org.defaultDepartmentId': {
    schema: id.nullable(),
    default: null,
    description: 'Department of a new team when none is chosen',
  },
  'task.claimEnabled': {
    schema: z.boolean(),
    default: true,
    description: 'Employees may claim open, unassigned tasks of their own team',
  },
  // 0 = Sunday … 6 = Saturday
  'calendar.weeklyOffDays': {
    schema: z.array(z.number().int().min(0).max(6)).max(6),
    default: [0, 6],
    description: 'Weekly non-working days (0 = Sunday … 6 = Saturday)',
  },
  // Scheduled reminders are off until switched on, so deploying never starts messaging people by itself
  'reminders.dailyUpdate': {
    schema: z.object({ enabled: z.boolean(), time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Use HH:MM') }),
    default: { enabled: false, time: '18:30' },
    description: 'Automatic reminder to employees with no daily submission, at this time on working days',
  },
  'reminders.escalation': {
    schema: z.object({ enabled: z.boolean(), overdueDays: z.number().int().min(1).max(365), time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Use HH:MM') }),
    default: { enabled: false, overdueDays: 3, time: '10:00' },
    description: 'Daily digest to Team Leads of tasks overdue by more than overdueDays',
  },
  // { "EMPLOYEE": ["calls"] } hides menu modules for a role. It can only hide, never grant.
  'modules.hiddenByRole': {
    schema: z.partialRecord(z.enum(['EMPLOYEE', 'SCRUM_MASTER', 'TEAM_LEAD', 'DEPARTMENT_HEAD', 'MANAGEMENT', 'ADMIN']), z.array(z.string().max(50)).max(50)),
    default: {},
    description: 'Modules hidden from the menu per role. Does not change what the API allows.',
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
