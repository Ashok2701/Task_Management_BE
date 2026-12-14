'use strict';

/**
 * Attachments on tema_nexus.task_attachments. Files are stored by the secure upload
 * middleware under random names; storage_uri is "local:<stored name>".
 * Uploads against a dependency or an issue are attached to the underlying task.
 */
const fs = require('fs');
const prisma = require('../../config/prisma');
const ApiError = require('../../utils/ApiError');
const audit = require('../../services/audit.service');
const { storedPath } = require('../../middleware/upload');
const { canViewTask, canEditTask, hasFullControl } = require('../../utils/scope');
const { employeeMini } = require('../../utils/sanitize');
const tasks = require('../tasks/tasks.service');

const LOCAL = 'local:';

async function resolveTaskId(entityType, entityId) {
  if (entityType === 'task') return entityId;
  if (entityType === 'dependency') {
    const d = await prisma.task_dependencies.findUnique({ where: { dependency_id: entityId }, select: { main_task_id: true } });
    if (!d) throw ApiError.notFound('Dependency');
    return d.main_task_id;
  }
  const i = await prisma.issues.findUnique({ where: { issue_id: entityId }, select: { task_id: true } });
  if (!i) throw ApiError.notFound('Issue');
  if (!i.task_id) throw ApiError.badRequest('Attachments are stored per task; this issue is not linked to a task');
  return i.task_id;
}

/** mode: 'read' | 'write'. Returns the task. */
async function authorize(user, entityType, entityId) {
  const taskId = await resolveTaskId(entityType, entityId);
  const task = await tasks.loadTask(taskId).catch(() => null);
  if (!task || !canViewTask(user, task)) throw ApiError.notFound(entityType);
  return task;
}

async function create(user, { entityType, entityId }, files, ctx) {
  const task = await authorize(user, entityType, entityId);
  const rows = await prisma.$transaction(async (tx) => {
    const out = [];
    for (const f of files) {
      out.push(
        await tx.task_attachments.create({
          data: {
            task_id: task.task_id,
            uploaded_by: user.id,
            file_name: f.originalname.replace(/[\r\n"\\/]/g, '_').slice(0, 500),
            storage_uri: `${LOCAL}${f.filename}`,
            mime_type: f.mimetype,
            file_size_bytes: BigInt(f.size),
          },
        })
      );
    }
    await audit.record(
      ctx,
      {
        action: 'ATTACHMENT_UPLOAD',
        entityType: 'task',
        entityId: task.task_id,
        after: { via: entityType, files: out.map((a, i) => ({ attachment_id: a.attachment_id, file_name: a.file_name, sha256: files[i].sha256 })) },
      },
      tx
    );
    return out;
  });
  return rows;
}

async function list(user, { entityType, entityId }) {
  const task = await authorize(user, entityType, entityId);
  return prisma.task_attachments.findMany({
    where: { task_id: task.task_id },
    include: { uploader: { select: employeeMini } },
    orderBy: { created_at: 'desc' },
  });
}

async function loadVisible(user, id) {
  const a = await prisma.task_attachments.findUnique({ where: { attachment_id: id } });
  if (!a) throw ApiError.notFound('Attachment');
  const task = await tasks.loadTask(a.task_id).catch(() => null);
  if (!task || !canViewTask(user, task)) throw ApiError.notFound('Attachment');
  return { a, task };
}

function localPath(a) {
  if (!a.storage_uri.startsWith(LOCAL)) throw ApiError.notFound('File'); // externally stored – not served by this API
  return storedPath(a.storage_uri.slice(LOCAL.length));
}

async function download(user, id, ctx) {
  const { a } = await loadVisible(user, id);
  const path = localPath(a);
  if (!fs.existsSync(path)) throw ApiError.notFound('File');
  await audit.record(ctx, { action: 'ATTACHMENT_DOWNLOAD', entityType: 'task_attachment', entityId: id });
  return { attachment: a, path };
}

async function remove(user, id, ctx) {
  const { a, task } = await loadVisible(user, id);
  if (a.uploaded_by !== user.id && !canEditTask(user, task) && !hasFullControl(user)) throw ApiError.forbidden();
  await prisma.task_attachments.delete({ where: { attachment_id: id } });
  if (a.storage_uri.startsWith(LOCAL)) await fs.promises.unlink(localPath(a)).catch(() => {});
  await audit.record(ctx, { action: 'ATTACHMENT_DELETE', entityType: 'task', entityId: a.task_id, before: { attachment_id: id, file_name: a.file_name } });
}

module.exports = { create, list, download, remove, authorize };
