'use strict';

/**
 * Intake pipeline shared by WhatsApp and email:
 *  1. receive → 2. store raw event (integration_events, idempotent) + message row
 *     (incoming_emails / incoming_whatsapp_messages) with sender, recipient, timestamp, reference
 *  3. score whether it is a task (not every message is) → 4. extract fields
 *  5. duplicate check against open tasks → 6. save a draft (draft_payload, status Draft Created)
 *     and notify reviewers
 *  7./8. confirmation is always manual (modules/intake)
 */
const prisma = require('../../config/prisma');
const audit = require('../audit.service');
const logger = require('../../config/logger');
const settings = require('../settings.service');
const notifications = require('../notifications/notification.service');
const extraction = require('./extraction.service');
const tasks = require('../../modules/tasks/tasks.service');
const { ALIASES } = require('../../config/roles');
const { source: src, shape } = require('./sources');

// used only for duplicate search: sees all tasks, result is filtered per reviewer at read time
const SYSTEM_ACTOR = { id: '00000000-0000-0000-0000-000000000000', role: 'SUPER_ADMIN', managedTeamIds: [] };
const ACTIVE_STATUSES = ['Draft_Created', 'Awaiting_Confirmation', 'Pending_Review', 'Confirmed', 'Linked'];

async function duplicateRefs(draft) {
  const c = await tasks.findDuplicateCandidates(SYSTEM_ACTOR, draft);
  return c.map(({ task_id, task_number, score }) => ({ task_id, task_number, score }));
}

/** Team lead of the matched team, otherwise every Admin/PMO. */
async function reviewersFor(teamLeadId) {
  if (teamLeadId) return [teamLeadId];
  const rows = await prisma.employees.findMany({
    where: { account_status: 'Active', deleted_at: null, employee_roles: { some: { role: { role_name: { in: adminRoleNames() } } } } },
    select: { employee_id: true, employee_roles: { select: { role: { select: { role_name: true } } } } },
  });
  return rows.map((r) => r.employee_id);
}

// role_name values are free text; match the common Admin/PMO spellings
function adminRoleNames() {
  return ['Admin', 'ADMIN', 'admin', 'PMO', 'Admin/PMO', 'Admin / PMO', 'Administrator', 'SuperAdmin', 'Super Admin', 'System Admin', ...ALIASES.ADMIN, ...ALIASES.SUPER_ADMIN];
}

async function buildDraft(message, analysis, extra = {}) {
  const draft = {
    task_title: analysis.task_title,
    task_description: analysis.task_description,
    task_category: analysis.task_category,
    client_id: analysis.client_id,
    team_id: analysis.team_id,
    priority: analysis.priority,
    due_date: analysis.due_date,
    suggested_assignee_id: analysis.team_lead_id || null,
    sender_name: message.sender_name || null,
    confidence: { task_score: analysis.score, ...analysis.fields },
    ...extra,
  };
  draft.duplicate_candidates = await duplicateRefs(draft);
  return draft;
}

async function notifyReviewers(tx, key, row, draft) {
  const s = src(key);
  await notifications.notify(
    {
      userIds: await reviewersFor(draft.suggested_assignee_id),
      event: notifications.EVENTS.DRAFT_PENDING_REVIEW,
      title: `New ${s.label} task draft to review`,
      message: `${draft.sender_name || row.sender || 'Unknown sender'}: ${draft.task_title}${
        draft.duplicate_candidates?.length ? ` (possible duplicate of ${draft.duplicate_candidates[0].task_number})` : ''
      }`,
      entityType: s.model,
      entityId: row[s.idField],
    },
    tx
  );
}

/**
 * Ingest one normalised message.
 * @param {{source:'email'|'whatsapp', externalId, sender, senderName?, recipient?, subject?, body, receivedAt, raw?}} m
 * @returns {{message, draft?, duplicateDelivery?: boolean}}
 */
async function ingest(m, { actorId = null, forceDraft = false } = {}) {
  const key = String(m.source).toLowerCase();
  const s = src(key);
  const model = prisma[s.model];

  const existing = await model.findUnique({ where: { external_message_id: m.externalId } });
  if (existing) return { message: shape(key, existing), duplicateDelivery: true }; // webhook retries are idempotent

  const analysis = await extraction.analyse({ ...m, source: key });
  const threshold = await settings.get('intake.taskScoreThreshold');
  const likely = forceDraft || analysis.score >= threshold;

  // Same sender re-sending the same text within 24h → keep it, mark as Duplicate of the first one
  const repeat = await model.findFirst({
    where: {
      sender: m.sender,
      message_content: m.body,
      received_at: { gte: new Date(m.receivedAt.getTime() - 86400000) },
      processing_status: { in: ACTIVE_STATUSES },
    },
    select: { [s.idField]: true },
  });

  const draft = likely && !repeat ? await buildDraft({ sender_name: m.senderName }, analysis) : null;
  const status = repeat ? 'Duplicate' : draft ? 'Draft_Created' : 'Received';

  const result = await prisma.$transaction(async (tx) => {
    await tx.integration_events.create({
      data: {
        source_type: s.work,
        external_event_id: m.externalId,
        event_type: 'message.received',
        payload: { ...(m.raw || {}), sender: m.sender, received_at: m.receivedAt.toISOString(), task_score: analysis.score },
        processing_status: status,
        processed_at: new Date(),
      },
    });
    const row = await tx[s.model].create({
      data: {
        external_message_id: m.externalId,
        sender: m.sender?.slice(0, 500) ?? null,
        recipient: m.recipient?.slice(0, 500) ?? null,
        ...(s.hasSubject ? { subject: m.subject ?? null } : {}),
        message_content: m.body.slice(0, 100000),
        received_at: m.receivedAt,
        client_id: analysis.client_id,
        processing_status: status,
        duplicate_of: repeat ? repeat[s.idField] : null,
        draft_payload: draft ?? { sender_name: m.senderName || null, confidence: { task_score: analysis.score } },
      },
    });
    if (draft) await notifyReviewers(tx, key, row, draft);
    return { message: shape(key, row), draft };
  });

  await audit.record(
    { actorId },
    {
      action: 'INBOUND_MESSAGE_RECEIVED',
      entityType: s.model,
      entityId: result.message.message_id,
      after: { source: key, sender: m.sender, external_message_id: m.externalId, task_score: analysis.score, status },
    }
  );
  logger.info('Inbound message ingested', { id: result.message.message_id, source: key, status });
  return result;
}

module.exports = { ingest, buildDraft, notifyReviewers, duplicateRefs, SYSTEM_ACTOR };
