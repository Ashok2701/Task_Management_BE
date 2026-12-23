'use strict';

const config = require('./config');
const logger = require('./config/logger');
const prisma = require('./config/prisma');
const { createApp } = require('./app');

const app = createApp();
const server = app.listen(config.port, (err) => {
  if (err) {
    logger.error(`Cannot listen on ${config.port}`, { err: err.message });
    process.exit(1);
  }
  logger.info(`TEMA NEXUS API listening on ${config.port}`, { env: config.env });
});

let jobs;
try {
  // Background jobs (overdue reminders, notification delivery) – added in Phase 4
  jobs = require('./jobs');
  if (config.jobs.enabled) jobs.start();
} catch (e) {
  if (e.code !== 'MODULE_NOT_FOUND') throw e;
}

async function shutdown(signal) {
  logger.info(`Received ${signal}, shutting down`);
  if (jobs) jobs.stop();
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 10000).unref();
}
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
process.on('unhandledRejection', (err) => logger.error('Unhandled rejection', { err: String(err) }));
