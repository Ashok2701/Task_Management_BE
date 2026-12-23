'use strict';

/**
 * Task discussion on tema_nexus.task_comments: comments, one level of replies and mentions.
 * Everyone who can see the task can read and write. Only people who can see the task can be
 * mentioned, so a mention never reveals a task to someone who has no access to it.
 */
const prisma = require('../../config/prisma');
const ApiError = require('../../utils/ApiError');
const audit = require('../../services/audit.service');
const notifications = require('../../services/notifications/notification.service');
const { loadAuthUser } = require('../../middleware/auth');
const { withActor } = require('../../utils/db');
const { toPrisma, envelope } = require('../../utils/pagination');
const { employeeMini } = require('../../utils/sanitize');
const { canViewTask, hasFullControl } = require('../../utils/scope');
const tasks = require('./tasks.service');

const { EVENTS } = notifications;
const base = {
  author: { select: employeeMini },
  mentions: { select: { employee: { select: employeeMini } } },
};
const include = { ...base, replies: { include: base, orderBy: { created_at: 'asc' } } };

/** Deleted comments keep their place in the thread but not their text. */
function shape(user, c) {
  const { mentions, replies, deleted_by: _by, ...rest } = c;
  const deleted = !!c.deleted_at;
  return {
    ...rest,
    comment_text: deleted ? null : c.comment_text,
    is_deleted: deleted,
    is_edited: !!c.edited_at,
    mentions: deleted ? [] : mentions.map((m) => m.employee),
    permissions: { can_edit: !deleted && c.employee_id === user.id, can_delete: !deleted && (c.employee_id === user.id || hasFullControl(user)) },
    ...(replies ? { replies: replies.map((r) => shape(user, r)) } : {}),
  };
}

async function list(user, taskId, q) {
  await tasks.getVisibleTask(user, taskId);
  const where = { task_id: taskId, parent_comment_id: null };
  const [items, total] = await prisma.$transaction([
    prisma.task_comments.findMany({ where, include, orderBy: { created_at: 'desc' }, ...toPrisma(q) }),
    prisma.task_comments.count({ where }),
  ]);
  return envelope(items.map((c) => shape(user, c)), total, q);
}

async function checkMentions(task, ids = []) {
  const unique = [...new Set(ids)];
  const people = await Promise.all(unique.map((id) => loadAuthUser(id)));
  const refused = unique.filter((id, i) => !people[i] || !people[i].active || !canViewTask(people[i], task));
  if (refused.length) throw ApiError.badRequest('Some mentioned employees cannot see this task', { employee_ids: refused });
  return unique;
}

function notifyMentions(tx, user, task, ids, text) {
  return notifications.notify(
    {
      userIds: ids,
      event: EVENTS.TASK_MENTION,
      title: `${user.name} mentioned you on ${task.task_number}`,
      message: text.slice(0, 500),
      entityType: 'task',
      entityId: task.task_id,
      exclude: [user.id],
    },
    tx
  );
}

async function create(user, taskId, { comment_text: text, parent_comment_id: parentId, mentions }, ctx) {
  const task = await tasks.getVisibleTask(user, taskId);
  let parent = null;
  if (parentId) {
    parent = await prisma.task_comments.findFirst({ where: { comment_id: parentId, task_id: taskId } });
    if (!parent) throw ApiError.notFound('Comment');
    if (parent.deleted_at) throw ApiError.conflict('You cannot reply to a deleted comment');
  }
  const mentioned = await checkMentions(task, mentions);
  const c = await withActor(user, async (tx) => {
    const row = await tx.task_comments.create({
      data: {
        task_id: taskId,
        // a reply to a reply joins the same thread
        parent_comment_id: parent ? parent.parent_comment_id || parent.comment_id : null,
        employee_id: user.id,
        comment_text: text,
        mentions: { create: mentioned.map((employee_id) => ({ employee_id })) },
      },
      include: base,
    });
    await notifyMentions(tx, user, task, mentioned, text);
    await notifications.notify(
      {
        userIds: [parent?.employee_id, task.created_by, task.assigned_to, task.reviewer_id, ...task.task_assignments.map((a) => a.employee_id)],
        event: EVENTS.TASK_COMMENT,
        title: parent ? `${user.name} replied on ${task.task_number}` : `${user.name} commented on ${task.task_number}`,
        message: text.slice(0, 500),
        entityType: 'task',
        entityId: taskId,
        exclude: [user.id, ...mentioned], // one notification each: a mention wins over "commented"
      },
      tx
    );
    await audit.record(ctx, { action: 'COMMENT_CREATE', entityType: 'task_comment', entityId: row.comment_id, after: { task_id: taskId, mentions: mentioned } }, tx);
    return row;
  });
  return shape(user, c);
}

async function load(taskId, commentId) {
  const c = await prisma.task_comments.findFirst({ where: { comment_id: commentId, task_id: taskId }, include: base });
  if (!c || c.deleted_at) throw ApiError.notFound('Comment');
  return c;
}

async function update(user, taskId, commentId, { comment_text: text, mentions }, ctx) {
  const task = await tasks.getVisibleTask(user, taskId);
  const before = await load(taskId, commentId);
  if (before.employee_id !== user.id) throw ApiError.forbidden('You can only edit your own comments');
  const old = before.mentions.map((m) => m.employee.employee_id);
  const next = mentions === undefined ? old : await checkMentions(task, mentions);
  const c = await withActor(user, async (tx) => {
    await tx.task_comment_mentions.deleteMany({ where: { comment_id: commentId, employee_id: { notIn: next } } });
    await tx.task_comment_mentions.createMany({ data: next.map((employee_id) => ({ comment_id: commentId, employee_id })), skipDuplicates: true });
    const row = await tx.task_comments.update({ where: { comment_id: commentId }, data: { comment_text: text, edited_at: new Date() }, include: base });
    await notifyMentions(tx, user, task, next.filter((id) => !old.includes(id)), text);
    await audit.record(
      ctx,
      { action: 'COMMENT_EDIT', entityType: 'task_comment', entityId: commentId, before: { comment_text: before.comment_text, mentions: old }, after: { comment_text: text, mentions: next } },
      tx
    );
    return row;
  });
  return shape(user, c);
}

async function remove(user, taskId, commentId, ctx) {
  await tasks.getVisibleTask(user, taskId);
  const before = await load(taskId, commentId);
  if (before.employee_id !== user.id && !hasFullControl(user)) throw ApiError.forbidden('You can only delete your own comments');
  await withActor(user, async (tx) => {
    await tx.task_comments.update({ where: { comment_id: commentId }, data: { deleted_at: new Date(), deleted_by: user.id } });
    await audit.record(ctx, { action: 'COMMENT_DELETE', entityType: 'task_comment', entityId: commentId, before: { task_id: taskId, comment_text: before.comment_text } }, tx);
  });
}

/** People to offer after typing "@": everyone taking part, the teams involved and their leads. */
async function mentionable(user, taskId, { q }) {
  const task = await tasks.getVisibleTask(user, taskId);
  const depTeams = task.task_dependencies.map((d) => d.dependency_team_id);
  const people = [
    task.created_by,
    task.assigned_to,
    task.reviewer_id,
    ...task.task_assignments.map((a) => a.employee_id),
    ...task.task_dependencies.flatMap((d) => [d.allocated_employee_id, d.assigned_by]),
  ].filter(Boolean);
  return prisma.employees.findMany({
    where: {
      account_status: 'Active',
      deleted_at: null,
      ...(q ? { employee_name: { contains: q, mode: 'insensitive' } } : {}),
      OR: [
        { employee_id: { in: people } },
        ...(task.team_id ? [{ team_id: task.team_id }] : []),
        { teams_led: { some: { is_active: true, team_id: { in: [task.team_id, ...depTeams].filter(Boolean) } } } },
      ],
    },
    select: { ...employeeMini, team: { select: { team_id: true, team_name: true } } },
    orderBy: { employee_name: 'asc' },
    take: 50,
  });
}

module.exports = { list, create, update, remove, mentionable };
