'use strict';

/**
 * PM2 process file:  pm2 start ecosystem.config.js --env production
 * One API process (background jobs off) plus one worker that runs the jobs.
 * Settings are read from .env in this folder; nothing secret goes here.
 */
module.exports = {
  apps: [
    {
      name: 'tema-nexus-api',
      script: 'src/server.js',
      instances: 1, // raise to 'max' for cluster mode; jobs stay in the worker
      exec_mode: 'fork',
      env_production: { NODE_ENV: 'production', JOBS_ENABLED: 'false' },
      max_memory_restart: '512M',
      time: true,
    },
    {
      name: 'tema-nexus-worker',
      script: 'src/jobs/worker.js',
      instances: 1, // exactly one, so overdue reminders are not sent twice
      env_production: { NODE_ENV: 'production', JOBS_ENABLED: 'true' },
      max_memory_restart: '256M',
      time: true,
    },
  ],
};
