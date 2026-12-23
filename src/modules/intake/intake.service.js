'use strict';

/**
 * Manual review of WhatsApp / email intake. Nothing becomes a task without a person
 * confirming it, and a confirmed draft can be merged into an existing task instead of
 * creating a duplicate main task.
 *
 * Statuses (processing_status): Received (not task-like) → Draft Created → (edited)
 * Awaiting Confirmation → Confirmed (new task) | Linked (merged into a task) | Ignored | Duplicate.
 */
const prisma = require('../../config/prisma');
const ApiError = require('../../utils/ApiError');
const audit = require('../../services/audit.service');
const settings = require('../../services/settings.service');
const extraction = require('../../services/integrations/extraction.service');
const inbound = require('../../services/integrations/inbound.service');
const { source: src, shape, SOURCES } = require('../../services/integrations/sources');
const { withActor } = require('../../utils/db');
const { canViewTask, managesTeam } = require('../../utils/scope');
const { employeeMini, clientMini } = require('../../utils/sanitize');
const tasks = require('../tasks/tasks.service');
const worklogs = require('../worklogs/worklogs.service');

const OPEN = ['Received', 'Pending_Review', 'Draft_Created', 'Awaiting_Confirmation'];
const DONE = ['Confirmed', 'Linked', 'Ignored', 'Duplicate'];

const include = {
  client: { select: clientMini },
  confirmer: { select: employeeMini },
  linked_task: { select: { task_id: true, task_number: true, task_title: true, status: true } },
};

async function isReviewer(user) {
  const roles = await settings.get('intake.reviewerRoles');
  return roles.includes(user.role);
}

function canHandle(user, reviewer, row) {
  if (reviewer) return true;
  const d = row.draft_payload || {};
  return d.suggested_assignee_id === user.id || (d.team_id && managesTeam(user, d.team_id));
}

async function load(user, key, id) {
  const s = src(key);
  const row = await prisma[s.model].findUnique({ where: { [s.idField]: id }, include });
  if (!row || !canHandle(user, await isReviewer(user), row)) throw ApiError.notFound('Message');
  return row;
}

/** Duplicate candidates stored on the draft, re-checked and masked for this reviewer. */
async function visibleCandidates(user, candidates = []) {
  const out = [];
  for (const c of candidates) {
    const t = c.task_id ? await tasks.loadTask(c.task_id).catch(() => null) : null;
    if (!t || tasks.CLOSED.includes(t.status)) continue;
    const visible = canViewTask(user, t);
    out.push({ task_number: c.task_number, score: c.score, status: t.status, visible, task_id: visible ? t.task_id : undefined, task_title: visible ? t.task_title : undefined });
  }
  return out;
}

async function present(user, key, row) {
  const d = row.draft_payload;
  return shape(key, d?.duplicate_candidates ? { ...row, draft_payload: { ...d, duplicate_candidates: await visibleCandidates(user, d.duplicate_candidates) } } : row);
}

async function listMessages(user, q) {
  const reviewer = await isReviewer(user);
  const where = { AND: [] };
  if (q.status) where.AND.push({ processing_status: { in: q.status } });
  else if (q.pending !== 'false') where.AND.push({ processing_status: { in: OPEN } });
  if (!reviewer) {
    const or = [{ draft_payload: { path: ['suggested_assignee_id'], equals: user.id } }];
    for (const t of user.managedTeamIds || []) or.push({ draft_payload: { path: ['team_id'], equals: t } });
    where.AND.push({ OR: or });
  }
  const keys = q.source ? [q.source] : Object.keys(SOURCES);
  const take = q.page * q.pageSize;
  const results = await Promise.all(
    keys.map(async (key) => {
      const s = SOURCES[key];
      const w = { AND: [...where.AND] };
      if (q.q) {
        w.AND.push({
          OR: [
            { message_content: { contains: q.q, mode: 'insensitive' } },
            { sender: { contains: q.q, mode: 'insensitive' } },
            ...(s.hasSubject ? [{ subject: { contains: q.q, mode: 'insensitive' } }] : []),
          ],
        });
      }
      const [items, total] = await prisma.$transaction([
        prisma[s.model].findMany({ where: w, include, orderBy: { received_at: 'desc' }, take }),
        prisma[s.model].count({ where: w }),
      ]);
      return { items: items.map((r) => shape(key, r)), total };
    })
  );
  const merged = results
    .flatMap((r) => r.items)
    .sort((a, b) => b.received_at - a.received_at)
    .slice((q.page - 1) * q.pageSize, q.page * q.pageSize);
  const total = results.reduce((s, r) => s + r.total, 0);
  return { data: merged, meta: { page: q.page, pageSize: q.pageSize, total, totalPages: Math.max(1, Math.ceil(total / q.pageSize)) } };
}

async function getMessage(user, key, id) {
  return present(user, key, await load(user, key, id));
}

async function manualMessage(user, body, ctx) {
  const r = await inbound.ingest(
    {
      source: body.source,
      externalId: body.external_message_id,
      sender: body.sender,
      senderName: body.sender_name,
      recipient: body.recipient,
      subject: body.subject,
      body: body.message_content,
      receivedAt: body.received_at || new Date(),
      raw: { manual_entry_by: user.id },
    },
    { actorId: ctx?.actorId, forceDraft: body.create_draft }
  );
  return { ...r, message: await present(user, body.source, r.message) };
}

function ensureOpen(row) {
  if (DONE.includes(row.processing_status)) {
    throw ApiError.conflict(`Message is already ${row.processing_status.replace(/_/g, ' ')}`, { linked_task_id: row.linked_task_id });
  }
}

/** (Re)builds a draft for a message that was not auto-drafted. */
async function draftFromMessage(user, key, id, ctx) {
  const s = src(key);
  const row = await load(user, key, id);
  ensureOpen(row);
  const analysis = await extraction.analyse({ source: key, sender: row.sender, subject: row.subject, body: row.message_content, receivedAt: row.received_at });
  const draft = await inbound.buildDraft({ sender_name: row.draft_payload?.sender_name }, analysis, { drafted_by: user.id });
  await prisma.$transaction(async (tx) => {
    await tx[s.model].update({ where: { [s.idField]: id }, data: { draft_payload: draft, processing_status: 'Draft_Created', client_id: draft.client_id } });
    await audit.record(ctx, { action: 'INTAKE_DRAFT_CREATE', entityType: s.model, entityId: id }, tx);
  });
  return getMessage(user, key, id);
}

async function updateDraft(user, key, id, patch, ctx) {
  const s = src(key);
  const row = await load(user, key, id);
  ensureOpen(row);
  if (!row.draft_payload?.task_title && !patch.task_title) throw ApiError.badRequest('Create a draft first (POST …/draft) or give task_title');
  if (patch.client_id) await tasks.resolveClientProject({ client_id: patch.client_id });
  const draft = { ...(row.draft_payload || {}), ...patch, edited_by: user.id, edited_at: new Date().toISOString() };
  if (patch.task_title || patch.task_description !== undefined || patch.client_id !== undefined) {
    draft.duplicate_candidates = await inbound.duplicateRefs(draft);
  }
  await prisma[s.model].update({
    where: { [s.idField]: id },
    data: { draft_payload: draft, processing_status: 'Awaiting_Confirmation', ...(patch.client_id !== undefined ? { client_id: patch.client_id } : {}) },
  });
  await audit.record(ctx, { action: 'INTAKE_DRAFT_UPDATE', entityType: s.model, entityId: id, after: patch });
  return getMessage(user, key, id);
}

/** Creates the main task from the draft (manual confirmation). */
async function confirm(user, key, id, body, ctx) {
  const s = src(key);
  const row = await load(user, key, id);
  ensureOpen(row);
  const d = row.draft_payload || {};
  if (!d.task_title) throw ApiError.badRequest('Message has no draft yet; create one first');
  const data = {
    task_title: d.task_title,
    task_description: `${d.task_description || row.message_content}\n\n— via ${s.label} from ${d.sender_name ? `${d.sender_name} ` : ''}<${row.sender || 'unknown'}> on ${row.received_at.toISOString()}`,
    task_category: d.task_category,
    client_id: d.client_id ?? row.client_id ?? null,
    project_id: body.project_id ?? null,
    team_id: d.team_id ?? null,
    priority: d.priority,
    due_date: d.due_date ? new Date(`${d.due_date}T00:00:00.000Z`) : null,
    assigned_to: body.assigned_to !== undefined ? body.assigned_to : d.suggested_assignee_id ?? null,
  };
  Object.assign(data, await tasks.resolveClientProject(data));
  if (data.assigned_to) await tasks.activeEmployee(data.assigned_to, 'Assignee');
  if (data.due_date && data.due_date < tasks.startOfToday()) data.due_date = null; // past deadline from text → leave unset

  const candidates = await tasks.findDuplicateCandidates(user, data);
  if (candidates.length && !body.confirm_duplicate) {
    throw ApiError.conflict(
      'This looks like an existing task. Merge the message into it, or confirm again with confirm_duplicate=true.',
      { candidates },
      'DUPLICATE_SUSPECTED'
    );
  }
  const task = await withActor(user, async (tx) => {
    // re-check inside the transaction so two reviewers cannot both confirm
    const fresh = await tx[s.model].findUnique({ where: { [s.idField]: id }, select: { processing_status: true } });
    if (DONE.includes(fresh.processing_status)) throw ApiError.conflict('Message was already processed');
    const t = await tasks.createTaskTx(tx, user, data, {
      source: s.work,
      ctx,
      duplicateOf: candidates.length ? candidates.map((c) => c.task_number) : undefined,
    });
    await tx[s.model].update({
      where: { [s.idField]: id },
      data: {
        processing_status: 'Confirmed',
        linked_task_id: t.task_id,
        confirmed_by: user.id,
        confirmed_at: new Date(),
        draft_payload: { ...d, confirm_note: body.note || undefined },
      },
    });
    await audit.record(ctx, { action: 'INTAKE_CONFIRM', entityType: s.model, entityId: id, after: { task_id: t.task_id } }, tx);
    return t;
  });
  return tasks.get(user, task.task_id);
}

/** Adds the message to an existing task's updates instead of creating a duplicate. */
async function merge(user, key, id, { task_id: taskId, note }, ctx) {
  const s = src(key);
  const row = await load(user, key, id);
  ensureOpen(row);
  await tasks.getVisibleTask(user, taskId);
  const text = `${s.label} from ${row.draft_payload?.sender_name || row.sender || 'unknown'} (${row.received_at.toISOString()}):\n${row.message_content}${note ? `\n\nNote: ${note}` : ''}`;
  await withActor(user, async (tx) => {
    await worklogs.add(user, taskId, { update_text: text.slice(0, 10000) }, ctx, { source: s.work, entryType: 'System', tx });
    await tx[s.model].update({
      where: { [s.idField]: id },
      data: { processing_status: 'Linked', linked_task_id: taskId, confirmed_by: user.id, confirmed_at: new Date() },
    });
    await audit.record(ctx, { action: 'INTAKE_MERGE', entityType: s.model, entityId: id, after: { task_id: taskId } }, tx);
  });
  return getMessage(user, key, id);
}

async function ignore(user, key, id, { reason }, ctx) {
  const s = src(key);
  const row = await load(user, key, id);
  ensureOpen(row);
  await prisma[s.model].update({
    where: { [s.idField]: id },
    data: {
      processing_status: 'Ignored',
      confirmed_by: user.id,
      confirmed_at: new Date(),
      draft_payload: { ...(row.draft_payload || {}), ignore_reason: reason || null },
    },
  });
  await audit.record(ctx, { action: 'INTAKE_IGNORE', entityType: s.model, entityId: id, after: { reason } });
}

module.exports = { listMessages, getMessage, manualMessage, draftFromMessage, updateDraft, confirm, merge, ignore };
