'use strict';

/** Call log on tema_nexus.calls. A call can be linked to an existing task or turned into one (source = Call). */
const prisma = require('../../config/prisma');
const ApiError = require('../../utils/ApiError');
const audit = require('../../services/audit.service');
const { withActor } = require('../../utils/db');
const { toPrisma, envelope } = require('../../utils/pagination');
const { employeeMini, clientMini, projectMini } = require('../../utils/sanitize');
const { hasFullVisibility, hasFullControl, taskVisibilityWhere } = require('../../utils/scope');
const tasks = require('../tasks/tasks.service');

const include = {
  client: { select: clientMini },
  project: { select: projectMini },
  task: { select: { task_id: true, task_number: true, task_title: true, status: true } },
  creator: { select: employeeMini },
};

function visibilityWhere(user) {
  if (hasFullVisibility(user)) return {};
  const or = [{ created_by: user.id }, { task: taskVisibilityWhere(user) }];
  if (user.managedTeamIds?.length) or.push({ creator: { team_id: { in: user.managedTeamIds } } });
  return { OR: or };
}

async function loadVisible(user, id) {
  const c = await prisma.calls.findFirst({ where: { call_id: id, ...visibilityWhere(user) }, include });
  if (!c) throw ApiError.notFound('Call');
  return c;
}

const canManage = (user, c) => c.created_by === user.id || hasFullControl(user);

async function normalise(user, data, current = {}) {
  if (data.task_id) {
    const t = await tasks.getVisibleTask(user, data.task_id);
    if (data.client_id === undefined && !current.client_id) data.client_id = t.client_id;
    if (data.project_id === undefined && !current.project_id) data.project_id = t.project_id;
  }
  if (data.client_id !== undefined || data.project_id !== undefined) Object.assign(data, await tasks.resolveClientProject(data, current));
  return data;
}

async function list(user, q) {
  const and = [visibilityWhere(user)];
  for (const f of ['client_id', 'project_id', 'task_id']) if (q[f]) and.push({ [f]: q[f] });
  if (q.mine === 'true') and.push({ created_by: user.id });
  if (q.from || q.to) and.push({ call_started_at: { ...(q.from && { gte: q.from }), ...(q.to && { lte: q.to }) } });
  if (q.q) {
    and.push({
      OR: [
        { subject: { contains: q.q, mode: 'insensitive' } },
        { contact_name: { contains: q.q, mode: 'insensitive' } },
        { notes: { contains: q.q, mode: 'insensitive' } },
      ],
    });
  }
  const where = { AND: and };
  const [items, total] = await prisma.$transaction([
    prisma.calls.findMany({ where, include, orderBy: [{ call_started_at: { sort: 'desc', nulls: 'last' } }, { created_at: 'desc' }], ...toPrisma(q) }),
    prisma.calls.count({ where }),
  ]);
  return envelope(items, total, q);
}

const get = (user, id) => loadVisible(user, id);

async function create(user, body, ctx) {
  const data = await normalise(user, { ...body });
  const c = await prisma.calls.create({ data: { ...data, created_by: user.id }, include });
  await audit.record(ctx, { action: 'CALL_CREATE', entityType: 'call', entityId: c.call_id, after: data });
  return c;
}

async function update(user, id, body, ctx) {
  const c = await loadVisible(user, id);
  if (!canManage(user, c)) throw ApiError.forbidden();
  const data = await normalise(user, { ...body }, c);
  const updated = await prisma.calls.update({ where: { call_id: id }, data, include });
  await audit.record(ctx, { action: 'CALL_UPDATE', entityType: 'call', entityId: id, before: c, after: data });
  return updated;
}

async function remove(user, id, ctx) {
  const c = await loadVisible(user, id);
  if (!canManage(user, c)) throw ApiError.forbidden();
  await prisma.calls.delete({ where: { call_id: id } });
  await audit.record(ctx, { action: 'CALL_DELETE', entityType: 'call', entityId: id, before: c });
}

async function convertToTask(user, id, body, ctx) {
  const c = await loadVisible(user, id);
  if (!canManage(user, c)) throw ApiError.forbidden();
  if (c.task_id) throw ApiError.conflict('Call already linked to a task', { task_id: c.task_id });
  const data = {
    task_title: body.task_title || c.subject,
    task_description: [c.notes, `From ${c.call_direction ? `${c.call_direction.toLowerCase()} ` : ''}call${c.contact_name ? ` with ${c.contact_name}` : ''}${c.call_started_at ? ` on ${c.call_started_at.toISOString().slice(0, 10)}` : ''}`]
      .filter(Boolean)
      .join('\n\n'),
    task_category: body.task_category || 'Support',
    client_id: c.client_id,
    project_id: c.project_id,
    assigned_to: body.assigned_to,
    team_id: body.team_id,
    priority: body.priority,
    due_date: body.due_date,
  };
  const candidates = await tasks.findDuplicateCandidates(user, data);
  if (candidates.length && !body.confirm_duplicate) throw ApiError.conflict('Possible duplicate task found', { candidates }, 'DUPLICATE_SUSPECTED');
  const task = await withActor(user, async (tx) => {
    const t = await tasks.createTaskTx(tx, user, data, { source: 'Call', ctx, duplicateOf: candidates.length ? candidates.map((x) => x.task_number) : undefined });
    await tx.calls.update({ where: { call_id: id }, data: { task_id: t.task_id } });
    return t;
  });
  return tasks.get(user, task.task_id);
}

module.exports = { list, get, create, update, remove, convertToTask };
