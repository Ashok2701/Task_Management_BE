'use strict';

const { PrismaClient } = require('@prisma/client');
const config = require('./index');

/** CURRENT_DATE and ::date in the database, also inside its views, then mean the business day. */
function withTimezone(url) {
  const u = new URL(url);
  u.searchParams.set('options', [u.searchParams.get('options'), `-c timezone=${config.timezone}`].filter(Boolean).join(' '));
  return u.toString();
}

const prisma =
  global.__temaPrisma ||
  new PrismaClient({
    datasourceUrl: withTimezone(config.databaseUrl),
    // the database is on another server, and a daily submission with many entries is one transaction
    transactionOptions: { maxWait: 5000, timeout: 20000 },
    log: config.env === 'development' ? ['warn', 'error'] : ['error'],
  });

if (!config.isProd) global.__temaPrisma = prisma;

module.exports = prisma;
