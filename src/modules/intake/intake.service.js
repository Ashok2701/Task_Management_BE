'use strict';

const crypto = require('crypto');
const prisma = require('../../config/prisma');
const ApiError = require('../../utils/ApiError');
const audit = require('../../services/audit.service');
const inbound = require('../../services/integrations/inbound.service');
const extraction = require('../../services/integrations/extraction.service');
const { toPrisma, envelope } = require('../../utils/pagination');
const { userMiniSelect } = require('../../utils/sanitize');
const { canViewTask } = require('../../utils/scope');
const tasks = require('../tasks/tasks.service');

const DEFAULT_REVIEWERS = ['TEAM_LEAD', 'DEPARTMENT_HEAD', 'MANAGEMENT', 'ADMIN'];

const draftInclude = {
  inboundMessage: true,
  client: { select: { id: true, name: true, code: true } },
  suggestedAssignee: { select: userMiniSelect },
  reviewedBy: { select: userMiniSelect },
  createdTask: { select: { id: true, taskCode: true, status: true } },
  mergedIntoTask: { select: { id: true, taskCode: true, status: true } },
};

async function reviewerRoles() {
  const s = await prisma.systemSetting.findUnique({ where: { key: 'intake.reviewerRoles' } });
  return Array.isArray(s?.value) ? s.value : DEFAULT_REVIEWERS;
}

/**
 * Reviewer = role allowed by the `intake.reviewerRoles` setting.
 * Team Leads are limited to drafts routed to their teams (or not yet routed);
 * other reviewer roles see every draft.
 */
async function isReviewer(user, draft) {
  const roles = await reviewerRoles();
  if (!roles.includes(user.role)) return false;
  if (!draft || user.role !== 'TEAM_LEAD') return true;
  return !draft.teamId || (user.managedTeamIds || []).includes(draft.teamId);
}

async function canActOnDraft(user, draft) {
  return draft.suggestedAssigneeId === user.id || (await isReviewer(user, draft));
}

async function requireReviewer(user) {
  if (!(await isReviewer(user))) throw ApiError.forbidden('You are not an intake reviewer');
}

// ───────────────────────── messages ─────────────────────────

async function listMessages(user, q) {
  await requireReviewer(user);
  const where = { ...(q.source && { source: q.source }), ...(q.status && { status: q.status }) };
  const [items, total] = await prisma.$transaction([
    prisma.inboundMessage.findMany({
      where,
      orderBy: { receivedAt: 'desc' },
      include: { drafts: { select: { id: true, status: true } } },
      omit: { raw: true },
      ...toPrisma(q),
    }),
    prisma.inboundMessage.count({ where }),
  ]);
  return envelope(items, total, q);
}

/** Manual entry – e.g. a forwarded WhatsApp chat or an email pasted by a coordinator. */
async function manualMessage(user, body, ctx) {
  await requireReviewer(user);
  const r = await inbound.ingest({
    ...body,
    externalId: body.externalId || `manual-${crypto.randomUUID()}`,
    receivedAt: body.receivedAt || new Date(),
    raw: { enteredBy: user.id, manual: true },
  });
  await audit.record(ctx, { action: 'INBOUND_MANUAL_ENTRY', entityType: 'INBOUND_MESSAGE', entityId: r.message.id });
  return r;
}

async function getMessage(user, id) {
  await requireReviewer(user);
  const m = await prisma.inboundMessage.findUnique({ where: { id }, include: { drafts: true } });
  if (!m) throw ApiError.notFound('Message');
  return m;
}

/** Reviewer decides a message that was not auto-detected IS a task. */
async function draftFromMessage(user, id, ctx) {
  const m = await getMessage(user, id);
  if (m.drafts.some((d) => d.status === 'PENDING_REVIEW')) throw ApiError.conflict('A pending draft already exists');
  if (m.status === 'CONVERTED') throw ApiError.conflict('Message already converted to a task');
  const analysis = await extraction.analyse(m);
  const draft = await prisma.$transaction((tx) =>
    inbound.createDraftTx(tx, m, analysis, { reviewerNote: `Draft created manually by ${user.name}` })
  );
  await audit.record(ctx, { action: 'DRAFT_CREATE_MANUAL', entityType: 'TASK_DRAFT', entityId: draft.id, after: { messageId: id } });
  return draft;
}

async function ignoreMessage(user, id, { reason }, ctx) {
  const m = await getMessage(user, id);
  if (m.status === 'CONVERTED') throw ApiError.conflict('Message already converted to a task');
  await prisma.$transaction([
    prisma.inboundMessage.update({ where: { id }, data: { status: 'IGNORED' } }),
    prisma.taskDraft.updateMany({
      where: { inboundMessageId: id, status: 'PENDING_REVIEW' },
      data: { status: 'REJECTED', reviewedById: user.id, reviewedAt: new Date(), reviewNote: reason || 'Not a task' },
    }),
  ]);
  await audit.record(ctx, { action: 'INBOUND_IGNORE', entityType: 'INBOUND_MESSAGE', entityId: id, after: { reason } });
}

// ───────────────────────── drafts ─────────────────────────

async function listDrafts(user, q) {
  const roles = await reviewerRoles();
  const and = [{ status: q.status }];
  if (q.teamId) and.push({ teamId: q.teamId });
  if (!roles.includes(user.role)) {
    and.push({ suggestedAssigneeId: user.id });
  } else if (user.role === 'TEAM_LEAD') {
    and.push({ OR: [{ teamId: null }, { teamId: { in: user.managedTeamIds || [] } }, { suggestedAssigneeId: user.id }] });
  }
  const where = { AND: and };
  const [items, total] = await prisma.$transaction([
    prisma.taskDraft.findMany({ where, include: draftInclude, orderBy: { createdAt: 'desc' }, ...toPrisma(q) }),
    prisma.taskDraft.count({ where }),
  ]);
  return envelope(items, total, q);
}

async function loadDraft(user, id) {
  const d = await prisma.taskDraft.findUnique({ where: { id }, include: draftInclude });
  if (!d || !(await canActOnDraft(user, d))) throw ApiError.notFound('Draft');
  return d;
}

/** Draft detail with duplicate candidates recomputed for the viewer (masked when not visible). */
async function getDraft(user, id) {
  const d = await loadDraft(user, id);
  const duplicates = await tasks.findDuplicateCandidates(user, {
    title: d.title,
    description: d.description,
    clientId: d.clientId,
  });
  return { ...d, duplicateCandidates: duplicates };
}

function ensurePending(d) {
  if (d.status !== 'PENDING_REVIEW') throw ApiError.conflict(`Draft is already ${d.status}`);
}

async function updateDraft(user, id, body, ctx) {
  const d = await loadDraft(user, id);
  ensurePending(d);
  const updated = await prisma.taskDraft.update({ where: { id }, data: body, include: draftInclude });
  await audit.record(ctx, { action: 'DRAFT_CORRECT', entityType: 'TASK_DRAFT', entityId: id, before: d, after: body });
  return updated;
}

async function confirm(user, id, body, ctx) {
  const d = await loadDraft(user, id);
  ensurePending(d);
  const data = {
    title: d.title,
    description: d.description,
    clientId: d.clientId,
    projectId: body.projectId ?? null,
    teamId: d.teamId,
    priority: d.priority,
    dueDate: d.dueDate,
    assignedToId: body.assignedToId !== undefined ? body.assignedToId : d.suggestedAssigneeId,
  };
  Object.assign(data, await tasks.resolveClientProject(data));
  if (data.assignedToId) {
    const a = await prisma.user.findUnique({ where: { id: data.assignedToId }, select: { status: true } });
    if (a?.status !== 'ACTIVE') throw ApiError.badRequest('Assignee must be an active user');
  }

  const candidates = await tasks.findDuplicateCandidates(user, data);
  if (candidates.length && !body.confirmDuplicate) {
    throw ApiError.conflict(
      'Possible duplicate task. Merge the draft into the existing task, or confirm with confirmDuplicate=true.',
      { candidates },
      'DUPLICATE_SUSPECTED'
    );
  }
  if (candidates.length) data.duplicateConfirmedAgainst = candidates.map((c) => c.taskCode);

  const task = await prisma.$transaction(async (tx) => {
    // re-check inside the transaction to avoid double confirmation races
    const fresh = await tx.taskDraft.updateMany({
      where: { id, status: 'PENDING_REVIEW' },
      data: { status: 'CONFIRMED', reviewedById: user.id, reviewedAt: new Date(), reviewNote: body.note },
    });
    if (fresh.count !== 1) throw ApiError.conflict('Draft was already processed');
    const t = await tasks.createTaskTx(tx, user, data, {
      source: d.inboundMessage?.source || 'MANUAL',
      sourceReference: d.inboundMessageId ? `inbound:${d.inboundMessageId}` : `draft:${id}`,
      ctx,
    });
    await tx.taskDraft.update({ where: { id }, data: { createdTaskId: t.id } });
    if (d.inboundMessageId) await tx.inboundMessage.update({ where: { id: d.inboundMessageId }, data: { status: 'CONVERTED' } });
    await tasks.activity(tx, t.id, user.id, 'CREATED_FROM_INTAKE', {
      meta: {
        draftId: id,
        inboundMessageId: d.inboundMessageId,
        source: d.inboundMessage?.source,
        sender: d.inboundMessage?.sender,
        externalId: d.inboundMessage?.externalId,
        receivedAt: d.inboundMessage?.receivedAt,
      },
    });
    return t;
  });
  await audit.record(ctx, { action: 'DRAFT_CONFIRM', entityType: 'TASK_DRAFT', entityId: id, after: { taskId: task.id } });
  return tasks.get(user, task.id);
}

/** Attach the message to an existing main task instead of creating a duplicate. */
async function merge(user, id, { taskId, note }, ctx) {
  const d = await loadDraft(user, id);
  ensurePending(d);
  const task = await tasks.loadTask(taskId);
  if (!canViewTask(user, task)) throw ApiError.notFound('Task');
  if (tasks.CLOSED.includes(task.status)) throw ApiError.conflict('Cannot merge into a closed task; reopen it first');
  const m = d.inboundMessage;
  await prisma.$transaction(async (tx) => {
    const fresh = await tx.taskDraft.updateMany({
      where: { id, status: 'PENDING_REVIEW' },
      data: { status: 'MERGED', mergedIntoTaskId: taskId, reviewedById: user.id, reviewedAt: new Date(), reviewNote: note },
    });
    if (fresh.count !== 1) throw ApiError.conflict('Draft was already processed');
    await tx.taskUpdate.create({
      data: {
        taskId,
        authorId: user.id,
        type: 'NOTE',
        message: `[${m?.source || 'INTAKE'} from ${m?.senderName || m?.sender || 'unknown'} at ${
          m?.receivedAt?.toISOString() || ''
        }]\n${d.description}${note ? `\n\nReviewer note: ${note}` : ''}`,
      },
    });
    await tasks.activity(tx, taskId, user.id, 'INTAKE_MERGED', {
      meta: { draftId: id, inboundMessageId: d.inboundMessageId, externalId: m?.externalId },
    });
    if (d.inboundMessageId) await tx.inboundMessage.update({ where: { id: d.inboundMessageId }, data: { status: 'CONVERTED' } });
  });
  await audit.record(ctx, { action: 'DRAFT_MERGE', entityType: 'TASK_DRAFT', entityId: id, after: { taskId } });
  return tasks.get(user, taskId);
}

async function reject(user, id, { reason }, ctx) {
  const d = await loadDraft(user, id);
  ensurePending(d);
  await prisma.$transaction([
    prisma.taskDraft.update({
      where: { id },
      data: { status: 'REJECTED', reviewedById: user.id, reviewedAt: new Date(), reviewNote: reason },
    }),
    ...(d.inboundMessageId
      ? [prisma.inboundMessage.update({ where: { id: d.inboundMessageId }, data: { status: 'IGNORED' } })]
      : []),
  ]);
  await audit.record(ctx, { action: 'DRAFT_REJECT', entityType: 'TASK_DRAFT', entityId: id, after: { reason } });
}

module.exports = {
  listMessages,
  manualMessage,
  getMessage,
  draftFromMessage,
  ignoreMessage,
  listDrafts,
  getDraft,
  updateDraft,
  confirm,
  merge,
  reject,
};
