'use strict';

/**
 * Scheduled reminders, off until enabled in settings:
 *  reminders.dailyUpdate  asks people who have not submitted their day, at `time` on working days
 *  reminders.escalation   one digest per Team Lead / project manager of long overdue tasks, at `time`
 * They run at the first tick after `time`; reminder_log makes further ticks (or a second server) no-ops.
 * People on leave or exempt are skipped, and so are weekly days off and holidays.
 */
const prisma = require('../config/prisma');
const settings = require('../services/settings.service');
const reminders = require('../modules/reminders/reminders.service');
const calendar = require('../modules/calendar/calendar.service');
const { EVENTS } = require('../services/notifications/notification.service');
const { CLOSED } = require('../modules/tasks/lifecycle');
const { businessDate, businessTime, addDays, asDate } = require('../utils/dates');

async function runDailyUpdateReminder(now = new Date()) {
  const cfg = await settings.get('reminders.dailyUpdate');
  if (!cfg.enabled || businessTime(now) < cfg.time) return { sent: 0 };
  // People without a team (e.g. directors, service accounts) are not chased automatically
  const people = await prisma.employees.findMany({ where: { account_status: 'Active', deleted_at: null, team_id: { not: null } }, select: { employee_id: true } });
  const { rows } = await reminders.dailyUpdateRows(people.map((p) => p.employee_id), businessDate(now));
  return { sent: (await reminders.deliverAll(null, 'daily_update', rows)).sent.length };
}

async function runEscalationDigest(now = new Date()) {
  const cfg = await settings.get('reminders.escalation');
  const today = businessDate(now);
  if (!cfg.enabled || businessTime(now) < cfg.time || !(await calendar.dayInfo(today)).is_working_day) return { sent: 0 };
  const tasks = await prisma.tasks.findMany({
    where: { deleted_at: null, status: { notIn: CLOSED }, due_date: { lt: asDate(addDays(today, -cfg.overdueDays)) } },
    select: { task_id: true, task_number: true, task_title: true, due_date: true, team: { select: { team_lead_employee_id: true } }, project: { select: { project_manager_id: true } } },
    orderBy: { due_date: 'asc' },
  });
  const byPerson = reminders.group(tasks, (t) => [t.team?.team_lead_employee_id, t.project?.project_manager_id]);
  const away = await calendar.notReminded(today);
  const rows = reminders.digests(byPerson, [...byPerson.keys()].filter((id) => !away.has(id)), {
    event: EVENTS.TASK_ESCALATED, entity: 'task', title: (n) => `${n} task${n === 1 ? '' : 's'} overdue by more than ${cfg.overdueDays} days`, line: reminders.taskLine,
  });
  return { sent: (await reminders.deliverAll(null, 'escalation_digest', rows)).sent.length };
}

module.exports = { runDailyUpdateReminder, runEscalationDigest };
