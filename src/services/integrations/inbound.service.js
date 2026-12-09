'use strict';

/**
 * Intake pipeline shared by WhatsApp and email:
 *  1. receive → 2. store source/sender/timestamp/reference (idempotent)
 *  3. score whether it is a task → 4. extract fields → 5. duplicate check
 *  6. create a TaskDraft (status PENDING_REVIEW) → reviewers notified
 *  7./8. confirmation happens in modules/intake (never automatic)
 */
const prisma = require('../../config/prisma');
const audit = require('../audit.service');
const logger = require('../../config/logger');
const notifications = require('../notifications/notification.service');
const extraction = require('./extraction.service');
const tasks = require('../../modules/tasks/tasks.service');

const SYSTEM_ACTOR = { id: 'system', role: 'ADMIN', managedTeamIds: [] }; // used only for duplicate search

async function threshold() {
  const s = await prisma.systemSetting.findUnique({ where: { key: 'intake.taskScoreThreshold' } });
  return typeof s?.value === 'number' ? s.value : 0.35;
}

/** Duplicate candidates are stored without titles; reviewers get a visibility-filtered view at read time. */
async function duplicateRefs(data) {
  const c = await tasks.findDuplicateCandidates(SYSTEM_ACTOR, data);
  return c.map(({ taskId, taskCode, score }) => ({ taskId, taskCode, score }));
}

async function reviewersFor(teamLeadId) {
  if (teamLeadId) return [teamLeadId];
  const pmo = await prisma.user.findMany({ where: { role: 'ADMIN', status: 'ACTIVE' }, select: { id: true } });
  return pmo.map((u) => u.id);
}

/** Builds a draft from a stored message (used automatically and by manual "create draft"). */
async function createDraftTx(tx, message, analysis, { reviewerNote } = {}) {
  const dupes = await duplicateRefs({ title: analysis.title, description: analysis.description, clientId: analysis.clientId });
  const draft = await tx.taskDraft.create({
    data: {
      inboundMessageId: message.id,
      title: analysis.title,
      description: analysis.description,
      clientId: analysis.clientId,
      teamId: analysis.teamId,
      priority: analysis.priority,
      dueDate: analysis.dueDate,
      suggestedAssigneeId: analysis.teamLeadId || null,
      extracted: analysis.fields,
      duplicateCandidates: dupes,
      reviewNote: reviewerNote,
    },
  });
  await tx.inboundMessage.update({ where: { id: message.id }, data: { status: 'DRAFTED' } });
  await notifications.notify(
    {
      userIds: await reviewersFor(analysis.teamLeadId),
      type: 'DRAFT_PENDING_REVIEW',
      title: `New ${message.source === 'WHATSAPP' ? 'WhatsApp' : 'email'} task draft to review`,
      body: `${message.senderName || message.sender}: ${analysis.title}${dupes.length ? ` (possible duplicate of ${dupes[0].taskCode})` : ''}`,
      entityType: 'TASK_DRAFT',
      entityId: draft.id,
    },
    tx
  );
  return draft;
}

/**
 * Ingest one normalised message.
 * @param {{source, externalId, sender, senderName?, subject?, body, receivedAt, raw?}} m
 * @returns {{message, draft?, duplicateDelivery?: boolean}}
 */
async function ingest(m) {
  const existing = await prisma.inboundMessage.findUnique({
    where: { source_externalId: { source: m.source, externalId: m.externalId } },
  });
  if (existing) return { message: existing, duplicateDelivery: true }; // webhook retries are idempotent

  const analysis = await extraction.analyse(m);
  const likely = analysis.score >= (await threshold());

  // Same sender re-sending the same text within 24h → keep the message, don't create a second draft
  const repeat = await prisma.inboundMessage.findFirst({
    where: {
      source: m.source,
      sender: m.sender,
      body: m.body,
      receivedAt: { gte: new Date(m.receivedAt.getTime() - 86400000) },
      status: { in: ['DRAFTED', 'CONVERTED'] },
    },
    select: { id: true },
  });

  const result = await prisma.$transaction(async (tx) => {
    const message = await tx.inboundMessage.create({
      data: {
        source: m.source,
        externalId: m.externalId,
        sender: m.sender,
        senderName: m.senderName,
        subject: m.subject,
        body: m.body.slice(0, 20000),
        receivedAt: m.receivedAt,
        raw: m.raw,
        isTaskLikely: likely,
        taskScore: analysis.score,
        status: repeat ? 'IGNORED' : 'RECEIVED',
      },
    });
    let draft;
    if (likely && !repeat) draft = await createDraftTx(tx, message, analysis);
    return { message, draft, repeatOf: repeat?.id };
  });

  await audit.record(
    { actorId: null },
    {
      action: 'INBOUND_MESSAGE_RECEIVED',
      entityType: 'INBOUND_MESSAGE',
      entityId: result.message.id,
      after: {
        source: m.source,
        sender: m.sender,
        externalId: m.externalId,
        taskScore: analysis.score,
        draftId: result.draft?.id,
        repeatOf: result.repeatOf,
      },
    }
  );
  logger.info('Inbound message ingested', { id: result.message.id, source: m.source, drafted: !!result.draft });
  return result;
}

module.exports = { ingest, createDraftTx, duplicateRefs, SYSTEM_ACTOR };
