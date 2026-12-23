'use strict';

const { PrismaClient } = require('@prisma/client');
const config = require('./index');

const prisma =
  global.__temaPrisma ||
  new PrismaClient({
    // the database is on another server, and a daily submission with many entries is one transaction
    transactionOptions: { maxWait: 5000, timeout: 20000 },
    log: config.env === 'development' ? ['warn', 'error'] : ['error'],
  });

if (!config.isProd) global.__temaPrisma = prisma;

module.exports = prisma;
