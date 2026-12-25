'use strict';

/**
 * Status of each employee's daily submission, taking weekly days off, company holidays, approved
 * leave and reminder exemptions into account. Used by /submissions/status, /day and /missing, the
 * dashboards, the reports and the reminders, so they always agree.
 *
 *   Submitted     submitted on the day itself
 *   Late          submitted on a later day
 *   InProgress    today, work is logged but the day has not been submitted
 *   Pending       today, nothing yet
 *   Missing       a past working day that was not submitted, with or without work logged
 *   OnLeave | Holiday | NonWorkingDay | Exempt   nothing expected
 *   NotRequired   this person does not have to report daily (employees.daily_reporting_required)
 */
const { Prisma } = require('@prisma/client');
const prisma = require('../../config/prisma');
const config = require('../../config');
const settings = require('../../services/settings.service');
const { businessDate } = require('../../utils/dates');
const { effectiveRole, reportsDailyByDefault } = require('../../config/roles');

const STATUSES = ['Submitted', 'Late', 'InProgress', 'Pending', 'Missing', 'OnLeave', 'Holiday', 'NonWorkingDay', 'Exempt', 'NotRequired'];
/**
 * Expected, but not there. A day can be submitted in time until it ends in the business time zone
 * (APP_TIMEZONE); there is no earlier cut-off. So a day is pending only while it is today, with or
 * without work logged, and missing as soon as it is over. Every count and list uses these statuses.
 */
const PENDING_TODAY = ['InProgress', 'Pending'];
const NOT_SUBMITTED = [...PENDING_TODAY, 'Missing'];

/**
 * SQL for "must this employee (alias e) report daily?": the value on the employee, else by role.
 * Role names are free text, so the roles that make it optional are looked up first.
 */
async function requiredSql() {
  const roles = await prisma.roles.findMany({ select: { role_id: true, role_name: true } });
  const optional = roles.filter((r) => !reportsDailyByDefault(effectiveRole([r.role_name]))).map((r) => Prisma.sql`${r.role_id}::uuid`);
  const byRole = optional.length
    ? Prisma.sql`NOT EXISTS (SELECT 1 FROM tema_nexus.employee_roles er WHERE er.employee_id = e.employee_id AND er.role_id IN (${Prisma.join(optional)}))`
    : Prisma.sql`TRUE`;
  return Prisma.sql`COALESCE(e.daily_reporting_required, ${byRole})`;
}

async function dailyStatus({ from, to, employeeIds }) {
  if (!employeeIds.length) return [];
  const off = await settings.get('calendar.weeklyOffDays');
  const today = businessDate();
  const ids = Prisma.join(employeeIds.map((id) => Prisma.sql`${id}::uuid`));
  const required = await requiredSql();
  const offDay = off.length ? Prisma.sql`EXTRACT(DOW FROM d.day)::int IN (${Prisma.join(off)})` : Prisma.sql`FALSE`;
  const rows = await prisma.$queryRaw`
    WITH days AS (SELECT g::date AS day FROM generate_series(${from}::date, ${to}::date, interval '1 day') g),
    logs AS (
      SELECT u.employee_id, u.work_date, COUNT(*)::int AS entries, COALESCE(SUM(u.hours_spent), 0)::float AS hours,
             COUNT(DISTINCT u.task_id)::int AS tasks
        FROM tema_nexus.task_updates u
        JOIN tema_nexus.tasks t ON t.task_id = u.task_id AND t.deleted_at IS NULL
       WHERE u.entry_type = 'WorkLog' AND u.deleted_at IS NULL
         AND u.work_date BETWEEN ${from}::date AND ${to}::date AND u.employee_id IN (${ids})
       GROUP BY 1, 2)
    SELECT to_char(d.day, 'YYYY-MM-DD') AS date, e.employee_id, e.employee_name, e.team_id, tm.team_name,
      CASE
        WHEN s.submission_id IS NOT NULL THEN
          CASE WHEN (COALESCE(s.first_submitted_at, s.submitted_at) AT TIME ZONE ${config.timezone})::date <= d.day THEN 'Submitted' ELSE 'Late' END
        WHEN NOT ${required} THEN 'NotRequired'
        WHEN EXISTS (SELECT 1 FROM tema_nexus.work_calendar w WHERE w.employee_id = e.employee_id AND w.entry_type = 'Leave' AND d.day BETWEEN w.date_from AND w.date_to) THEN 'OnLeave'
        WHEN EXISTS (SELECT 1 FROM tema_nexus.work_calendar w WHERE w.employee_id IS NULL AND d.day BETWEEN w.date_from AND w.date_to) THEN 'Holiday'
        WHEN ${offDay} THEN 'NonWorkingDay'
        WHEN EXISTS (SELECT 1 FROM tema_nexus.work_calendar w WHERE w.employee_id = e.employee_id AND w.entry_type = 'Exemption' AND d.day BETWEEN w.date_from AND w.date_to) THEN 'Exempt'
        WHEN d.day < ${today}::date THEN 'Missing'
        WHEN l.entries IS NOT NULL THEN 'InProgress'
        ELSE 'Pending'
      END AS status,
      s.submission_id, s.submitted_at, ${required} AS daily_reporting_required,
      COALESCE(l.hours, 0)::float AS hours_logged, COALESCE(l.entries, 0)::int AS entry_count, COALESCE(l.tasks, 0)::int AS tasks_worked
      FROM days d
      CROSS JOIN tema_nexus.employees e
      LEFT JOIN tema_nexus.teams tm ON tm.team_id = e.team_id
      LEFT JOIN tema_nexus.daily_submissions s ON s.employee_id = e.employee_id AND s.submission_date = d.day
      LEFT JOIN logs l ON l.employee_id = e.employee_id AND l.work_date = d.day
     WHERE e.employee_id IN (${ids})
       -- days before the person had an account or first reported are not held against them
       AND d.day >= LEAST(e.created_at::date, COALESCE((SELECT MIN(x.submission_date) FROM tema_nexus.daily_submissions x WHERE x.employee_id = e.employee_id), e.created_at::date))
     ORDER BY d.day DESC, tm.team_name NULLS LAST, e.employee_name, e.employee_id`;
  // nothing can be due yet on a day to come; planned leave and holidays are still shown
  return rows.filter((r) => r.date <= today || ![...PENDING_TODAY, 'NotRequired'].includes(r.status));
}

/**
 * Per-employee totals over the rows of dailyStatus(). Today only counts as expected once it is submitted.
 * Days of somebody who reports without having to are never expected, submitted or late.
 */
function summarise(rows) {
  const by = new Map();
  for (const r of rows) {
    if (!by.has(r.employee_id)) {
      by.set(r.employee_id, {
        employee_id: r.employee_id, employee_name: r.employee_name, team_id: r.team_id, team_name: r.team_name,
        expected_days: 0, submitted: 0, late: 0, missing: 0, pending_today: 0, on_leave: 0, holidays: 0, exempt: 0, hours_logged: 0, last_submission_date: null,
      });
    }
    const e = by.get(r.employee_id);
    e.hours_logged = Math.round((e.hours_logged + r.hours_logged) * 100) / 100;
    if (r.status === 'OnLeave') e.on_leave += 1;
    else if (r.status === 'Holiday') e.holidays += 1;
    else if (r.status === 'Exempt') e.exempt += 1;
    else if (r.status === 'Submitted' || r.status === 'Late') {
      if (r.daily_reporting_required) {
        e.expected_days += 1;
        e[r.status === 'Late' ? 'late' : 'submitted'] += 1;
      }
      if (!e.last_submission_date || r.date > e.last_submission_date) e.last_submission_date = r.date;
    } else if (PENDING_TODAY.includes(r.status)) e.pending_today += 1;
    else if (r.status === 'Missing') {
      e.expected_days += 1;
      e.missing += 1;
    }
  }
  return [...by.values()].map((e) => ({
    ...e,
    compliance_percent: e.expected_days ? Math.round(((e.submitted + e.late) / e.expected_days) * 1000) / 10 : null,
    on_time_percent: e.expected_days ? Math.round((e.submitted / e.expected_days) * 1000) / 10 : null,
  }));
}

/** One day in numbers, for the dashboards. Somebody who reports without having to is not counted. */
async function dayCounts(date, employeeIds) {
  const rows = await dailyStatus({ from: date, to: date, employeeIds });
  const n = (...s) => rows.filter((r) => s.includes(r.status) && (r.daily_reporting_required || r.status === 'NotRequired')).length;
  const submitted = n('Submitted', 'Late');
  const missing = n('Missing');
  const pending = n(...PENDING_TODAY);
  return {
    date, expected: submitted + pending + missing, submitted, pending, missing,
    on_leave: n('OnLeave'), exempt: n('Exempt'), non_working: n('Holiday', 'NonWorkingDay'), not_required: n('NotRequired'),
    not_submitted_ids: rows.filter((r) => NOT_SUBMITTED.includes(r.status)).map((r) => r.employee_id),
  };
}

module.exports = { requiredSql, STATUSES, PENDING_TODAY, NOT_SUBMITTED, dailyStatus, dayCounts, summarise };
