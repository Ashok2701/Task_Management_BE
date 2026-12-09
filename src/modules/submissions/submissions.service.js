'use strict';

/**
 * Daily work submissions: each person files one submission per work date,
 * listing time spent per task. Linked task items also post a progress update
 * onto the main task, so the task's history stays the single source of truth.
 */
const prisma = require('../../config/prisma');
const ApiError = require('../../utils/ApiError');
const audit = require('../../services/audit.service');
const notifications = require('../../services/notifications/notification.service');
const { toPrisma, envelope } = require('../../utils/pagination');
const { userMiniSelect } = require('../../utils/sanitize');
const { hasFullVisibility, canViewTask } = require('../../utils/scope');
const tasks = require('../tasks/tasks.service');

const include = {
  user: { select: { ...userMiniSelect, team: { select: { id: true, name: true } } } },
  reviewedBy: { select: userMiniSelect },
  items: { include: { task: { select: { id: true, taskCode: true, title: true } } } },
};

const toDate = (s) => new Date(`${s}T00:00:00.000Z`);

async function upsert(user, body, ctx) {
  const workDate = toDate(body.workDate);
  const today = new Date();
  if (workDate.getTime() > Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()) + 86400000) {
    throw ApiError.badRequest('Cannot submit work for a future date');
  }
  // Validate every referenced task is visible to the submitter
  for (const it of body.items.filter((i) => i.taskId)) {
    const t = await tasks.loadTask(it.taskId).catch(() => null);
    if (!t || !canViewTask(user, t)) throw ApiError.badRequest(`Task ${it.taskId} not found or not accessible`);
  }
  const existing = await prisma.dailySubmission.findUnique({ where: { userId_workDate: { userId: user.id, workDate } } });
  if (existing?.status === 'REVIEWED') throw ApiError.conflict('This submission has already been reviewed');

  const totalHours = body.items.reduce((s, i) => s + i.hours, 0);
  const result = await prisma.$transaction(async (tx) => {
    let sub;
    if (existing) {
      await tx.dailySubmissionItem.deleteMany({ where: { submissionId: existing.id } });
      sub = await tx.dailySubmission.update({
        where: { id: existing.id },
        data: { summary: body.summary, totalHours, status: 'SUBMITTED', items: { create: body.items } },
        include,
      });
    } else {
      sub = await tx.dailySubmission.create({
        data: { userId: user.id, workDate, summary: body.summary, totalHours, items: { create: body.items } },
        include,
      });
    }
    // Mirror linked items to the task's update stream
    for (const it of body.items.filter((i) => i.taskId)) {
      await tx.taskUpdate.create({
        data: {
          taskId: it.taskId,
          authorId: user.id,
          type: it.percentComplete !== undefined ? 'PROGRESS' : 'COMMENT',
          message: `[Daily submission ${body.workDate}] ${it.description}`,
          hoursSpent: it.hours,
          percentComplete: it.percentComplete,
        },
      });
      if (it.percentComplete !== undefined) {
        const t = await tx.task.findUnique({ where: { id: it.taskId }, select: { status: true, percentComplete: true } });
        if (!tasks.CLOSED.includes(t.status)) {
          await tx.task.update({
            where: { id: it.taskId },
            data: {
              percentComplete: it.percentComplete,
              ...(t.status === 'OPEN' && it.percentComplete > 0 ? { status: 'IN_PROGRESS' } : {}),
            },
          });
          await tasks.activity(tx, it.taskId, user.id, 'PROGRESS', {
            field: 'percentComplete',
            oldValue: t.percentComplete,
            newValue: it.percentComplete,
            meta: { via: 'DAILY_SUBMISSION', submissionId: sub.id },
          });
        }
      }
    }
    return sub;
  });
  await audit.record(ctx, {
    action: existing ? 'SUBMISSION_UPDATE' : 'SUBMISSION_CREATE',
    entityType: 'DAILY_SUBMISSION',
    entityId: result.id,
    after: { workDate: body.workDate, totalHours },
  });
  return result;
}

function scopeWhere(user, q) {
  const where = {};
  if (q.status) where.status = q.status;
  if (q.from || q.to) where.workDate = { ...(q.from && { gte: toDate(q.from) }), ...(q.to && { lte: toDate(q.to) }) };
  if (hasFullVisibility(user)) {
    if (q.userId) where.userId = q.userId;
    if (q.teamId) where.user = { teamId: q.teamId };
    return where;
  }
  const managed = user.managedTeamIds || [];
  if (q.teamId && !managed.includes(q.teamId)) throw ApiError.forbidden('You do not manage this team');
  if (q.userId && q.userId !== user.id) {
    where.AND = [{ userId: q.userId }, { user: { teamId: { in: managed } } }];
  } else if (q.userId === user.id) {
    where.userId = user.id;
  } else if (q.teamId) {
    where.user = { teamId: q.teamId };
  } else {
    where.OR = [{ userId: user.id }, { user: { teamId: { in: managed } } }];
  }
  return where;
}

async function list(user, q) {
  const where = scopeWhere(user, q);
  const [items, total] = await prisma.$transaction([
    prisma.dailySubmission.findMany({ where, include, orderBy: [{ workDate: 'desc' }, { createdAt: 'desc' }], ...toPrisma(q) }),
    prisma.dailySubmission.count({ where }),
  ]);
  return envelope(items, total, q);
}

async function get(user, id) {
  const sub = await prisma.dailySubmission.findUnique({ where: { id }, include });
  if (!sub) throw ApiError.notFound('Submission');
  const allowed =
    sub.userId === user.id || hasFullVisibility(user) || (user.managedTeamIds || []).includes(sub.user.team?.id);
  if (!allowed) throw ApiError.notFound('Submission');
  return sub;
}

async function review(user, id, { status, comment }, ctx) {
  const sub = await get(user, id);
  if (sub.userId === user.id) throw ApiError.forbidden('You cannot review your own submission');
  if (!hasFullVisibility(user) && !(user.managedTeamIds || []).includes(sub.user.team?.id)) throw ApiError.forbidden();
  const updated = await prisma.$transaction(async (tx) => {
    const s = await tx.dailySubmission.update({
      where: { id },
      data: { status, reviewComment: comment, reviewedById: user.id, reviewedAt: new Date() },
      include,
    });
    await notifications.notify(
      {
        userIds: [sub.userId],
        type: 'SUBMISSION_REVIEWED',
        title: `Daily submission ${sub.workDate.toISOString().slice(0, 10)} ${status.toLowerCase()}`,
        body: `${user.name}${comment ? `: ${comment.slice(0, 300)}` : ''}`,
        entityType: 'DAILY_SUBMISSION',
        entityId: id,
      },
      tx
    );
    return s;
  });
  await audit.record(ctx, { action: 'SUBMISSION_REVIEW', entityType: 'DAILY_SUBMISSION', entityId: id, after: { status, comment } });
  return updated;
}

/** Team members who have not submitted for a given date (Team Lead view). */
async function missing(user, { date, teamId }) {
  const teams = hasFullVisibility(user) ? (teamId ? [teamId] : null) : user.managedTeamIds || [];
  if (teams && !teams.length) throw ApiError.forbidden('You do not manage a team');
  if (teamId && teams && !teams.includes(teamId)) throw ApiError.forbidden('You do not manage this team');
  const scopeTeams = teamId ? [teamId] : teams;
  const members = await prisma.user.findMany({
    where: { status: 'ACTIVE', ...(scopeTeams ? { teamId: { in: scopeTeams } } : { teamId: { not: null } }) },
    select: { ...userMiniSelect, email: true, submissions: { where: { workDate: toDate(date) }, select: { id: true } } },
  });
  return members.filter((m) => !m.submissions.length).map(({ submissions, ...m }) => m);
}

module.exports = { upsert, list, get, review, missing };
