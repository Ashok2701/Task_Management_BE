'use strict';

/**
 * Daily work submissions on tema_nexus.daily_submissions – one row per employee per day
 * (re-submitting the same day replaces it). Optional task_updates are written to the
 * tasks' update feeds in the same transaction.
 */
const prisma = require('../../config/prisma');
const ApiError = require('../../utils/ApiError');
const audit = require('../../services/audit.service');
const { withActor } = require('../../utils/db');
const { toPrisma, envelope } = require('../../utils/pagination');
const { employeeMini } = require('../../utils/sanitize');
const { hasFullVisibility } = require('../../utils/scope');
const tasks = require('../tasks/tasks.service');

const SECTIONS = ['completed_work', 'work_in_progress', 'new_tasks', 'blockers', 'dependencies', 'plan_for_tomorrow'];
const include = { employee: { select: { ...employeeMini, team: { select: { team_id: true, team_name: true } } } } };

const today = () => new Date().toISOString().slice(0, 10);
const asDate = (s) => new Date(`${s}T00:00:00.000Z`);

async function upsert(user, body, ctx) {
  const date = body.submission_date || today();
  if (date > today()) throw ApiError.badRequest('Cannot submit for a future date');
  const data = Object.fromEntries(SECTIONS.map((k) => [k, body[k] ?? null]));

  // validate task access up-front so one bad task doesn't half-write the submission
  for (const u of body.task_updates || []) await tasks.getVisibleTask(user, u.task_id);

  const result = await withActor(user, async (tx) => {
    const s = await tx.daily_submissions.upsert({
      where: { employee_id_submission_date: { employee_id: user.id, submission_date: asDate(date) } },
      update: { ...data, submitted_at: new Date() },
      create: { ...data, employee_id: user.id, submission_date: asDate(date) },
      include,
    });
    const written = [];
    for (const u of body.task_updates || []) {
      const { task_id: taskId, ...rest } = u;
      written.push(await tasks.addUpdate(user, taskId, rest, ctx, { tx }));
    }
    await audit.record(ctx, { action: 'DAILY_SUBMISSION', entityType: 'daily_submission', entityId: s.submission_id, after: { submission_date: date, task_updates: written.length } }, tx);
    return { ...s, task_updates: written };
  });
  return result;
}

function scopeWhere(user) {
  if (hasFullVisibility(user)) return {};
  const or = [{ employee_id: user.id }];
  if (user.managedTeamIds?.length) or.push({ employee: { team_id: { in: user.managedTeamIds } } });
  return { OR: or };
}

async function list(user, q) {
  const and = [scopeWhere(user)];
  if (q.employee_id) and.push({ employee_id: q.employee_id });
  if (q.team_id) and.push({ employee: { team_id: q.team_id } });
  if (q.from || q.to) and.push({ submission_date: { ...(q.from && { gte: asDate(q.from) }), ...(q.to && { lte: asDate(q.to) }) } });
  const where = { AND: and };
  const [items, total] = await prisma.$transaction([
    prisma.daily_submissions.findMany({ where, include, orderBy: [{ submission_date: 'desc' }, { submitted_at: 'desc' }], ...toPrisma(q) }),
    prisma.daily_submissions.count({ where }),
  ]);
  return envelope(items, total, q);
}

async function get(user, id) {
  const s = await prisma.daily_submissions.findFirst({ where: { AND: [{ submission_id: id }, scopeWhere(user)] }, include });
  if (!s) throw ApiError.notFound('Submission');
  return s;
}

/** Active employees with no submission for the date (Team Leads: their teams only). */
async function missing(user, q) {
  const date = q.date || today();
  const where = {
    account_status: 'Active',
    deleted_at: null,
    daily_submissions: { none: { submission_date: asDate(date) } },
  };
  if (!hasFullVisibility(user)) {
    const teams = user.managedTeamIds || [];
    if (!teams.length) throw ApiError.forbidden('You do not manage a team');
    if (q.team_id && !teams.includes(q.team_id)) throw ApiError.forbidden('You do not manage this team');
    where.team_id = q.team_id || { in: teams };
  } else if (q.team_id) where.team_id = q.team_id;
  const rows = await prisma.employees.findMany({
    where,
    select: { ...employeeMini, email: true, team: { select: { team_id: true, team_name: true } } },
    orderBy: { employee_name: 'asc' },
  });
  return { date, count: rows.length, employees: rows };
}

module.exports = { upsert, list, get, missing };
