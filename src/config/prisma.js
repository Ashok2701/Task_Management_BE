'use strict';

const { PrismaClient } = require('@prisma/client');
const config = require('./index');

const prisma =
  global.__temaPrisma ||
  new PrismaClient({
    log: config.env === 'development' ? ['warn', 'error'] : ['error'],
  });

if (!config.isProd) global.__temaPrisma = prisma;

module.exports = prisma;
