'use strict';

/**
 * The tema_nexus enums contain spaces ("In Progress", "Ready for Testing").
 * Prisma exposes them as identifiers (In_Progress, Ready_for_Testing).
 *
 * The API accepts either form on input and always returns the Prisma identifier;
 * GET /api/v1/meta/enums gives the frontend the identifier → label map.
 */
const Prisma = require('@prisma/client');
const { z } = require('zod');

const ENUMS = {
  account_status: Prisma.account_status,
  dependency_status: Prisma.dependency_status,
  issue_status: Prisma.issue_status,
  notification_status: Prisma.notification_status,
  processing_status: Prisma.processing_status,
  task_category: Prisma.task_category,
  task_priority: Prisma.task_priority,
  task_status: Prisma.task_status,
  work_source: Prisma.work_source,
};

const label = (v) => String(v).replace(/_/g, ' ');

/** zod schema for an enum that also accepts the DB label ("In Progress") and is case-insensitive. */
function zEnum(name) {
  const values = Object.values(ENUMS[name]);
  const lookup = new Map();
  for (const v of values) {
    lookup.set(v.toLowerCase(), v);
    lookup.set(label(v).toLowerCase(), v);
  }
  return z.preprocess(
    (x) => (typeof x === 'string' ? lookup.get(x.trim().toLowerCase()) ?? x : x),
    z.enum(values)
  );
}

/** Comma-separated list of enum values in a query string. */
function zEnumList(name) {
  const one = zEnum(name);
  return z
    .string()
    .transform((s) => s.split(',').map((x) => x.trim()).filter(Boolean))
    .pipe(z.array(one).min(1));
}

function catalogue() {
  return Object.fromEntries(
    Object.entries(ENUMS).map(([k, e]) => [k, Object.values(e).map((value) => ({ value, label: label(value) }))])
  );
}

// Fixed string sets enforced by CHECK constraints (varchar columns)
const PROJECT_STATUS = ['Planned', 'Active', 'On Hold', 'Completed', 'Cancelled'];
const MILESTONE_STATUS = ['Pending', 'In Progress', 'Completed', 'Delayed', 'Cancelled'];
const ATTENDANCE_STATUS = ['Invited', 'Accepted', 'Declined', 'Attended', 'Absent'];
const CALL_DIRECTION = ['Inbound', 'Outbound'];

module.exports = { ENUMS, zEnum, zEnumList, label, catalogue, PROJECT_STATUS, MILESTONE_STATUS, ATTENDANCE_STATUS, CALL_DIRECTION };
