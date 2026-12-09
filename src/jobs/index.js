'use strict';

/**
 * In-process scheduler. For multi-instance deployments run jobs in a single
 * worker (set JOBS_ENABLED=false on API replicas and run `node src/jobs/worker.js`).
 */
const config = require('../config');
const logger = require('../config/logger');
const { runOverdueCheck } = require('./overdue.job');
const { processDeliveries } = require('../services/notifications/notification.service');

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
  every(config.jobs.overdueIntervalMs, 'overdue-reminders', () => runOverdueCheck());
  every(30 * 1000, 'notification-delivery', () => processDeliveries());
  logger.info('Background jobs started');
}

function stop() {
  while (timers.length) clearInterval(timers.pop());
}

module.exports = { start, stop };
