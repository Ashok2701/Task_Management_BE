'use strict';

const prisma = require('../config/prisma');

/**
 * Atomically increments a named counter and returns the next value.
 * Uses INSERT … ON CONFLICT so concurrent callers never receive the same number.
 */
async function nextValue(key, tx = prisma) {
  const rows = await tx.$queryRaw`
    INSERT INTO "Counter" ("key", "value") VALUES (${key}, 1)
    ON CONFLICT ("key") DO UPDATE SET "value" = "Counter"."value" + 1
    RETURNING "value"`;
  return Number(rows[0].value);
}

async function nextTaskCode(tx) {
  const year = new Date().getUTCFullYear();
  const n = await nextValue(`task:${year}`, tx);
  return `TN-${year}-${String(n).padStart(6, '0')}`;
}

async function nextDependencyCode(tx) {
  const n = await nextValue('dependency', tx);
  return `DEP-${String(n).padStart(6, '0')}`;
}

module.exports = { nextValue, nextTaskCode, nextDependencyCode };
