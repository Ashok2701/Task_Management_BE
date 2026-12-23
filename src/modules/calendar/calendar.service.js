'use strict';

/**
 * Working days: weekly days off (setting calendar.weeklyOffDays), company holidays, approved leave
 * and reminder exemptions (tema_nexus.work_calendar). Kept deliberately small – there is no leave request or
 * approval flow here; whoever manages the employee records leave that was already approved.
 */
const prisma = require('../../config/prisma');
const ApiError = require('../../utils/ApiError');
const audit = require('../../services/audit.service');
const settings = require('../../services/settings.service');
const { toPrisma, envelope } = require('../../utils/pagination');
const { employeeMini } = require('../../utils/sanitize');
const { hasFullControl, hasFullVisibility, managesEmployee, employeeScopeWhere } = require('../../utils/scope');
const { asDate, businessDate, addDays } = require('../../utils/dates');

const include = { employee: { select: employeeMini }, creator: { select: employeeMini } };
const covers = (date) => ({ date_from: { lte: asDate(date) }, date_to: { gte: asDate(date) } });

/** Who gets no reminders that day, and why: Map employee_id → ON_LEAVE | EXEMPT. */
async function notReminded(date) {
  const rows = await prisma.work_calendar.findMany({ where: { employee_id: { not: null }, ...covers(date) }, select: { employee_id: true, entry_type: true } });
  const out = new Map();
  for (const r of rows) if (r.entry_type === 'Leave' || !out.has(r.employee_id)) out.set(r.employee_id, r.entry_type === 'Leave' ? 'ON_LEAVE' : 'EXEMPT');
  return out;
}

async function dayInfo(date) {
  const [off, holiday] = await Promise.all([
    settings.get('calendar.weeklyOffDays'),
    prisma.work_calendar.findFirst({ where: { entry_type: 'Holiday', ...covers(date) }, select: { title: true } }),
  ]);
  const weeklyOff = off.includes(asDate(date).getUTCDay());
  return { is_working_day: !weeklyOff && !holiday, holiday: holiday?.title || null };
}

async function list(user, q) {
  const from = q.from || businessDate();
  const to = q.to || addDays(from, 90);
  const where = {
    AND: [
      { date_from: { lte: asDate(to) }, date_to: { gte: asDate(from) } },
      q.entry_type ? { entry_type: q.entry_type } : {},
      q.employee_id ? { employee_id: q.employee_id } : {},
      // holidays are for everyone; leave and exemptions only for people whose records you can see
      hasFullVisibility(user) ? {} : { OR: [{ entry_type: 'Holiday' }, { employee: employeeScopeWhere(user) }] },
    ],
  };
  const [rows, total] = await prisma.$transaction([
    prisma.work_calendar.findMany({ where, include, orderBy: { date_from: 'asc' }, ...toPrisma(q) }),
    prisma.work_calendar.count({ where }),
  ]);
  const res = envelope(rows, total, q);
  return { ...res, meta: { ...res.meta, from, to, weekly_off_days: await settings.get('calendar.weeklyOffDays') } };
}

async function assertCanManage(user, { entry_type: type, employee_id: employeeId }) {
  if (hasFullControl(user)) return;
  if (type === 'Holiday') throw ApiError.forbidden('Only Management or Admin can manage company holidays');
  const e = await prisma.employees.findUnique({ where: { employee_id: employeeId }, select: { employee_id: true, team_id: true } });
  if (!e || !managesEmployee(user, e)) throw ApiError.forbidden('You can only record leave and exemptions for members of teams you manage');
}

async function create(user, body, ctx) {
  await assertCanManage(user, body);
  if (body.employee_id) {
    const e = await prisma.employees.findUnique({ where: { employee_id: body.employee_id }, select: { deleted_at: true } });
    if (!e || e.deleted_at) throw ApiError.badRequest('Employee not found');
  }
  const overlap = await prisma.work_calendar.findFirst({
    where: { entry_type: body.entry_type, employee_id: body.employee_id ?? null, date_from: { lte: asDate(body.date_to) }, date_to: { gte: asDate(body.date_from) } },
  });
  if (overlap) throw ApiError.conflict('These dates overlap an existing entry', { calendar_id: overlap.calendar_id });
  const row = await prisma.work_calendar.create({
    data: { ...body, date_from: asDate(body.date_from), date_to: asDate(body.date_to), created_by: user.id },
    include,
  });
  await audit.record(ctx, { action: 'CALENDAR_CREATE', entityType: 'work_calendar', entityId: row.calendar_id, after: body });
  return row;
}

async function remove(user, id, ctx) {
  const row = await prisma.work_calendar.findUnique({ where: { calendar_id: id } });
  if (!row) throw ApiError.notFound('Calendar entry');
  await assertCanManage(user, row);
  await prisma.work_calendar.delete({ where: { calendar_id: id } });
  await audit.record(ctx, { action: 'CALENDAR_DELETE', entityType: 'work_calendar', entityId: id, before: row });
}

module.exports = { notReminded, dayInfo, list, create, remove };
