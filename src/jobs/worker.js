'use strict';

/* Standalone job worker: `node src/jobs/worker.js` */
const jobs = require('./index');
const prisma = require('../config/prisma');

jobs.start();
const stop = async () => {
  jobs.stop();
  await prisma.$disconnect();
  process.exit(0);
};
process.on('SIGTERM', stop);
process.on('SIGINT', stop);
