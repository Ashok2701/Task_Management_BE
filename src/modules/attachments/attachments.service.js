'use strict';

const fs = require('fs');
const prisma = require('../../config/prisma');
const ApiError = require('../../utils/ApiError');
const audit = require('../../services/audit.service');
const { storedPath } = require('../../middleware/upload');
const { canViewTask, canEditTask, hasFullVisibility } = require('../../utils/scope');
const { hasPermission, PERMISSIONS: P } = require('../../config/permissions');
const tasks = require('../tasks/tasks.service');
const meetings = require('../meetings/meetings.service');
const { userMiniSelect } = require('../../utils/sanitize');

/**
 * Resolves the attachment's target and checks access.
 * Returns { taskId } for task-related entities so attachments roll up onto the main task.
 * mode: 'read' | 'write'
 */
async function authorize(user, entityType, entityId, mode) {
  const taskCheck = async (taskId) => {
    const task = await tasks.loadTask(taskId).catch(() => null);
    if (!task || !canViewTask(user, task)) throw ApiError.notFound(entityType);
    return { taskId };
  };
  switch (entityType) {
    case 'TASK':
      return taskCheck(entityId);
    case 'DEPENDENCY': {
      const d = await prisma.taskDependency.findUnique({ where: { id: entityId }, select: { taskId: true } });
      if (!d) throw ApiError.notFound('Dependency');
      return taskCheck(d.taskId);
    }
    case 'BLOCKER': {
      const b = await prisma.blocker.findUnique({ where: { id: entityId }, select: { taskId: true } });
      if (!b) throw ApiError.notFound('Blocker');
      return taskCheck(b.taskId);
    }
    case 'TASK_UPDATE': {
      const u = await prisma.taskUpdate.findUnique({ where: { id: entityId }, select: { taskId: true, authorId: true } });
      if (!u) throw ApiError.notFound('Task update');
      if (mode === 'write' && u.authorId !== user.id) throw ApiError.forbidden('Only the author can attach files to an update');
      return taskCheck(u.taskId);
    }
    case 'MEETING':
      await meetings.get(user, entityId);
      return {};
    case 'CLIENT': {
      const c = await prisma.client.findUnique({ where: { id: entityId }, select: { id: true } });
      if (!c) throw ApiError.notFound('Client');
      if (mode === 'write' && !hasPermission(user.role, P.CLIENT_WRITE)) throw ApiError.forbidden();
      if (!hasPermission(user.role, P.CLIENT_READ_CONTACT)) throw ApiError.forbidden('Client documents are restricted');
      return {};
    }
    case 'PROJECT': {
      const p = await prisma.project.findUnique({ where: { id: entityId }, select: { ownerId: true } });
      if (!p) throw ApiError.notFound('Project');
      if (mode === 'write' && !hasPermission(user.role, P.PROJECT_WRITE) && p.ownerId !== user.id) throw ApiError.forbidden();
      return {};
    }
    default:
      throw ApiError.badRequest('Unsupported entity type');
  }
}

async function create(user, { entityType, entityId }, files, ctx) {
  const { taskId } = await authorize(user, entityType, entityId, 'write');
  const rows = await prisma.$transaction(async (tx) => {
    const out = [];
    for (const f of files) {
      out.push(
        await tx.attachment.create({
          data: {
            entityType,
            entityId,
            taskId: taskId || null,
            originalName: f.originalname.replace(/[\r\n"\\/]/g, '_').slice(0, 255),
            storedName: f.filename,
            mimeType: f.mimetype,
            sizeBytes: f.size,
            sha256: f.sha256,
            uploadedById: user.id,
          },
        })
      );
    }
    if (taskId) {
      await tasks.activity(tx, taskId, user.id, 'ATTACHMENT_ADDED', {
        newValue: out.map((a) => a.originalName).join(', '),
        meta: { entityType, entityId, attachmentIds: out.map((a) => a.id) },
      });
    }
    return out;
  });
  await audit.record(ctx, {
    action: 'ATTACHMENT_UPLOAD',
    entityType,
    entityId,
    after: rows.map((r) => ({ id: r.id, name: r.originalName, sha256: r.sha256, size: r.sizeBytes })),
  });
  return rows;
}

async function list(user, { entityType, entityId }) {
  await authorize(user, entityType, entityId, 'read');
  const where =
    entityType === 'TASK'
      ? { deletedAt: null, OR: [{ entityType, entityId }, { taskId: entityId }] } // roll-up of everything on the task
      : { deletedAt: null, entityType, entityId };
  return prisma.attachment.findMany({
    where,
    select: {
      id: true,
      entityType: true,
      entityId: true,
      originalName: true,
      mimeType: true,
      sizeBytes: true,
      sha256: true,
      createdAt: true,
      uploadedBy: { select: userMiniSelect },
    },
    orderBy: { createdAt: 'desc' },
  });
}

async function loadForAccess(user, id, mode) {
  const a = await prisma.attachment.findUnique({ where: { id } });
  if (!a || a.deletedAt) throw ApiError.notFound('Attachment');
  await authorize(user, a.entityType, a.entityId, mode === 'delete' ? 'read' : mode);
  return a;
}

async function download(user, id, ctx) {
  const a = await loadForAccess(user, id, 'read');
  const file = storedPath(a.storedName);
  await fs.promises.access(file).catch(() => {
    throw ApiError.notFound('File');
  });
  await audit.record(ctx, { action: 'ATTACHMENT_DOWNLOAD', entityType: 'ATTACHMENT', entityId: id });
  return { attachment: a, path: file };
}

async function remove(user, id, ctx) {
  const a = await loadForAccess(user, id, 'delete');
  let allowed = a.uploadedById === user.id || hasFullVisibility(user);
  if (!allowed && a.taskId) allowed = canEditTask(user, await tasks.loadTask(a.taskId));
  if (!allowed) throw ApiError.forbidden('Only the uploader or task owner can delete this attachment');
  await prisma.attachment.update({ where: { id }, data: { deletedAt: new Date() } });
  await audit.record(ctx, { action: 'ATTACHMENT_DELETE', entityType: 'ATTACHMENT', entityId: id, before: a });
}

module.exports = { create, list, download, remove, authorize };
