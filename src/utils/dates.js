'use strict';

/**
 * Calendar-day helpers. "Today" for work dates, submissions and reminders is the day in
 * APP_TIMEZONE (e.g. Asia/Kolkata), not the server's or UTC's day.
 */
const config = require('../config');

const DAY_MS = 86400000;
const fmt = new Intl.DateTimeFormat('en-CA', { timeZone: config.timezone, year: 'numeric', month: '2-digit', day: '2-digit' });
const fmtTime = new Intl.DateTimeFormat('en-GB', { timeZone: config.timezone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
const fmtClock = new Intl.DateTimeFormat('en-CA', {
  timeZone: config.timezone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});

/** YYYY-MM-DD of an instant in the business time zone. */
const businessDate = (d = new Date()) => fmt.format(d);
/** HH:MM of an instant in the business time zone. */
const businessTime = (d = new Date()) => fmtTime.format(d);
/** Value for a `date` column. */
const asDate = (s) => new Date(`${s}T00:00:00.000Z`);
/** YYYY-MM-DD of a `date` column value. */
const ymd = (d) => (d instanceof Date ? d.toISOString().slice(0, 10) : String(d).slice(0, 10));
const addDays = (s, n) => ymd(new Date(asDate(s).getTime() + n * DAY_MS));
const daysBetween = (from, to) => Math.round((asDate(to) - asDate(from)) / DAY_MS);


/** The instant a business day begins. */
function dayStart(s) {
  const utc = asDate(s).getTime();
  const p = Object.fromEntries(fmtClock.formatToParts(utc).map((x) => [x.type, Number(x.value)]));
  return new Date(2 * utc - Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute));
}
/** The last millisecond of a business day. */
const dayEnd = (s) => new Date(dayStart(addDays(s, 1)).getTime() - 1);

module.exports = { dayStart, dayEnd, businessDate, businessTime, asDate, ymd, addDays, daysBetween };
