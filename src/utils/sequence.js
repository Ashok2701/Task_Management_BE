'use strict';

const prisma = require('../config/prisma');

/** Next issue number, e.g. ISS-000042 (sequence created by db/001_app_auth.sql). */
async function nextIssueNumber(tx = prisma) {
  const rows = await tx.$queryRaw`SELECT nextval('tema_nexus.issue_number_seq')::bigint AS n`;
  return `ISS-${String(rows[0].n).padStart(6, '0')}`;
}

module.exports = { nextIssueNumber };
