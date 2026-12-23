'use strict';

/**
 * In-process scheduler. For multi-instance deployments run jobs in a single
 * worker (set JOBS_ENABLED=false on API replicas and run `node src/jobs/worker.js`).
 */
const config = require('../config');
const logger = require('../config/logger');
const { runScheduledOverdueCheck } = require('./overdue.job');
const { runDailyUpdateReminder, runEscalationDigest } = require('./reminder.job');

const REMINDER_CHECK_MS = 5 * 60 * 1000;

const timers = [];

function every(ms, name, fn) {
  let running = false;
  const tick = async () => {
    if (running) return;
    running = true;
    try {
      const r = await fn();
      logger.debug(`job ${name} done`, { result: r });
    } catch (err) {
      logger.error(`job ${name} failed`, { err: err.message });
    } finally {
      running = false;
    }
  };
  timers.push(setInterval(tick, ms));
  setTimeout(tick, 5000).unref();
}

function start() {
  // Each one checks its own setting (reminders.*) on every run; all are off by default
  every(config.jobs.overdueIntervalMs, 'overdue-reminders', () => runScheduledOverdueCheck());
  every(REMINDER_CHECK_MS, 'daily-update-reminders', () => runDailyUpdateReminder());
  every(REMINDER_CHECK_MS, 'escalation-digest', () => runEscalationDigest());
  logger.info('Background jobs started');
}

function stop() {
  while (timers.length) clearInterval(timers.pop());
}

module.exports = { start, stop };
