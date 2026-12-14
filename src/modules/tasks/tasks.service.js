'use strict';

/**
 * Main task service on tema_nexus.tasks.
 *
 * - One main task per work item: creation checks for likely duplicates and needs
 *   confirm_duplicate=true to go ahead.
 * - Status history is written by the DB trigger (record_task_status_change); every
 *   write runs through withActor() so the trigger records who made the change.
 * - Only the creator (or Admin) can verify and complete a task; open cross-team
 *   dependencies must be finished first. Completing a dependency never closes the task.
 */
const prisma = require('../../config/prisma');
const ApiError = require('../../utils/ApiError');
const audit = require('../../services/audit.service');
const notifications = require('../../services/notifications/notification.service');
const { withActor } = require('../../utils/db');
const { fingerprint, similarity } = require('../../utils/text');
const { toPrisma, envelope } = require('../../utils/pagination');
const { employeeMini, teamMini, clientMini, projectMini } = require('../../utils/sanitize');
const { isAdminRole } = require('../../config/permissions');
const { taskVisibilityWhere, canViewTask, canEditTask, canAssignTask, hasFullControl } = require('../../utils/scope');
const { label } = require('../../utils/enums');

const { EVENTS } = notifications;
const CLOSED = ['Completed', 'Cancelled'];
const OPEN_DEP = ['Assigned', 'Acknowledged', 'In_Progress', 'Blocked'];
const OPEN_ISSUE = ['Open', 'In_Progress', 'Blocked'];
const PRIORITY_ORDER = { Critical: 4, High: 3, Medium: 2, Low: 1 };

const listInclude = {
  client: { select: clientMini },
  project: { select: projectMini },
  team: { select: teamMini },
  creator: { select: employeeMini },
  assignee: { select: employeeMini },
  _count: {
    select: {
      task_dependencies: { where: { status: { in: OPEN_DEP } } },
      issues: { where: { status: { in: OPEN_ISSUE } } },
      task_attachments: true,
      task_updates: true,
    },
  },
};

const detailInclude = {
  ...listInclude,
  assigner: { select: employeeMini },
  tester: { select: employeeMini },
  closer: { select: employeeMini },
  task_assignments: {
    where: { unassigned_at: null },
    include: { employee: { select: employeeMini }, assigner: { select: employeeMini }, team: { select: teamMini } },
    orderBy: { assigned_at: 'asc' },
  },
  task_dependencies: {
    include: {
      allocated_employee: { select: employeeMini },
      assigner: { select: employeeMini },
      dependency_team: { select: { ...teamMini, team_lead_employee_id: true } },
    },
    orderBy: { created_at: 'asc' },
  },
  issues: {
    where: { status: { in: OPEN_ISSUE } },
    select: { issue_id: true, issue_number: true, title: true, status: true, priority: true, assigned_to: true },
    orderBy: { created_at: 'desc' },
  },
  task_attachments: {
    select: { attachment_id: true, file_name: true, mime_type: true, file_size_bytes: true, uploaded_by: true, created_at: true },
    orderBy: { created_at: 'desc' },
  },
};

// ───────────────────────── helpers ─────────────────────────

const isOverdue = (t) => !!t.due_date && new Date(t.due_date) < startOfToday() && !CLOSED.includes(t.status);

function startOfToday() {
  const d = new Date();
  d.setUTCHours(0, 0, 0, 0);
  return d;
}

/** Loads a task with what is needed for authorisation checks. */
async function loadTask(id, tx = prisma) {
  const task = await tx.tasks.findUnique({
    where: { task_id: id },
    include: {
      task_assignments: { where: { unassigned_at: null }, select: { task_assignment_id: true, employee_id: true, unassigned_at: true } },
      task_dependencies: {
        select: { dependency_id: true, allocated_employee_id: true, assigned_by: true, dependency_team_id: true, status: true },
      },
    },
  });
  if (!task || task.deleted_at) throw ApiError.notFound('Task');
  return task;
}

async function getVisibleTask(user, id, tx = prisma) {
  const task = await loadTask(id, tx);
  if (!canViewTask(user, task)) throw ApiError.notFound('Task'); // don't reveal existence
  return task;
}

const isAssignee = (user, task) =>
  task.assigned_to === user.id || (task.task_assignments || []).some((a) => a.employee_id === user.id);

async function resolveClientProject(data, current = {}) {
  const projectId = data.project_id !== undefined ? data.project_id : current.project_id;
  let clientId = data.client_id !== undefined ? data.client_id : current.client_id;
  if (projectId) {
    const project = await prisma.projects.findUnique({ where: { project_id: projectId }, select: { client_id: true, deleted_at: true } });
    if (!project || project.deleted_at) throw ApiError.badRequest('Project not found');
    if (clientId && clientId !== project.client_id) throw ApiError.badRequest('Project does not belong to the given client');
    clientId = project.client_id;
  }
  if (clientId && data.client_id) {
    const c = await prisma.clients.findUnique({ where: { client_id: clientId }, select: { deleted_at: true } });
    if (!c || c.deleted_at) throw ApiError.badRequest('Client not found');
  }
  return { client_id: clientId ?? null, project_id: projectId ?? null };
}

async function activeEmployee(id, label_ = 'Employee', tx = prisma) {
  const e = await tx.employees.findUnique({
    where: { employee_id: id },
    select: { employee_id: true, employee_name: true, team_id: true, account_status: true, deleted_at: true },
  });
  if (!e || e.deleted_at || e.account_status !== 'Active') throw ApiError.badRequest(`${label_} must be an active employee`);
  return e;
}

/** Writes the user's note onto the history row the status trigger just inserted. */
async function annotateLatestHistory(tx, taskId, reason) {
  if (!reason) return;
  const row = await tx.task_status_history.findFirst({ where: { task_id: taskId }, orderBy: { changed_at: 'desc' } });
  if (row) await tx.task_status_history.update({ where: { status_history_id: row.status_history_id }, data: { change_reason: reason.slice(0, 4000) } });
}

// ───────────────────────── duplicates ─────────────────────────

/**
 * Finds open main tasks that look like the same work item.
 * Same client/project → lower threshold. Matches the user cannot see are masked.
 */
async function findDuplicateCandidates(user, { task_title, task_description = '', client_id, project_id, excludeId }, tx = prisma) {
  const fp = fingerprint(task_title, task_description || '');
  const titleFp = fingerprint(task_title);
  const since = new Date(Date.now() - 180 * 24 * 3600 * 1000);
  const rows = await tx.tasks.findMany({
    where: {
      deleted_at: null,
      status: { notIn: CLOSED },
      created_at: { gte: since },
      ...(excludeId ? { task_id: { not: excludeId } } : {}),
      ...(client_id ? { client_id } : {}),
    },
    select: {
      task_id: true,
      task_number: true,
      task_title: true,
      task_description: true,
      status: true,
      client_id: true,
      project_id: true,
      team_id: true,
      created_by: true,
      assigned_to: true,
      deleted_at: true,
      task_assignments: { where: { unassigned_at: null }, select: { employee_id: true, unassigned_at: true } },
      task_dependencies: { select: { allocated_employee_id: true, assigned_by: true, dependency_team_id: true } },
      team: { select: { team_name: true } },
    },
    orderBy: { created_at: 'desc' },
    take: 2000,
  });
  const out = [];
  for (const t of rows) {
    let score = Math.max(
      similarity(fp, fingerprint(t.task_title, t.task_description || '')),
      similarity(titleFp, fingerprint(t.task_title))
    );
    if (t.task_title.trim().toLowerCase() === task_title.trim().toLowerCase()) score = 1;
    const sameScope = (client_id && t.client_id === client_id) || (project_id && t.project_id === project_id);
    if (score >= (sameScope ? 0.5 : 0.7)) {
      const visible = canViewTask(user, t);
      out.push({
        task_id: visible ? t.task_id : undefined,
        task_number: t.task_number,
        task_title: visible ? t.task_title : undefined,
        status: t.status,
        team: t.team?.team_name,
        score: Math.round(score * 100) / 100,
        visible,
      });
    }
  }
  return out.sort((a, b) => b.score - a.score).slice(0, 10);
}

// ───────────────────────── create ─────────────────────────

async function notifyAssignment(tx, user, task, assignee, note) {
  const lead = await notifications.teamLeadId(task.team_id || assignee.team_id, tx);
  await notifications.notify(
    {
      userIds: [assignee.employee_id],
      event: EVENTS.TASK_ASSIGNED,
      title: `${task.task_number} assigned to you`,
      message: `${user.name} assigned you "${task.task_title}"${note ? `: ${note}` : ''}`,
      entityType: 'task',
      entityId: task.task_id,
      exclude: [user.id],
    },
    tx
  );
  await notifications.notify(
    {
      userIds: [lead],
      event: EVENTS.TASK_ASSIGNED,
      title: `${task.task_number} assigned in your team`,
      message: `${user.name} assigned "${task.task_title}" to ${assignee.employee_name}`,
      entityType: 'task',
      entityId: task.task_id,
      exclude: [user.id, assignee.employee_id],
    },
    tx
  );
}

/**
 * Core task creation – shared by the REST API, meeting action items and intake drafts.
 * Must run inside withActor() so the status trigger knows the actor.
 */
async function createTaskTx(tx, user, data, { source = 'Manual', ctx, duplicateOf } = {}) {
  const assignedTo = data.assigned_to || null;
  const assignee = assignedTo ? await activeEmployee(assignedTo, 'Assignee', tx) : null;
  let teamId = data.team_id;
  if (!teamId) teamId = assignee?.team_id || user.teamId || null;

  const task = await tx.tasks.create({
    data: {
      task_title: data.task_title,
      task_description: data.task_description ?? null,
      task_category: data.task_category || 'Other',
      client_id: data.client_id ?? null,
      project_id: data.project_id ?? null,
      created_by: user.id,
      assigned_to: assignedTo,
      assigned_by: assignedTo ? user.id : null,
      team_id: teamId,
      ...(data.task_date ? { task_date: data.task_date } : {}),
      due_date: data.due_date ?? null,
      priority: data.priority || 'Medium',
      status: data.status === 'Draft' ? 'Draft' : assignedTo ? 'Assigned' : 'New',
      percentage_completed: data.percentage_completed ?? 0,
      dependency_available: data.dependency_available ?? true,
      source,
    },
  });
  if (assignee) {
    await tx.task_assignments.create({
      data: { task_id: task.task_id, employee_id: assignedTo, team_id: assignee.team_id, assigned_by: user.id, assignment_note: data.assignment_note ?? null },
    });
    await notifyAssignment(tx, user, task, assignee, data.assignment_note);
  }
  if (duplicateOf?.length) await annotateLatestHistory(tx, task.task_id, `Created after duplicate warning (similar: ${duplicateOf.join(', ')})`);
  await audit.record(
    ctx,
    { action: 'TASK_CREATE', entityType: 'task', entityId: task.task_id, after: { ...task, source, duplicate_confirmed_against: duplicateOf } },
    tx
  );
  return task;
}

async function create(user, body, ctx) {
  const { confirm_duplicate: confirm, ...data } = body;
  Object.assign(data, await resolveClientProject(data));
  if (data.assigned_to) await activeEmployee(data.assigned_to, 'Assignee');

  const candidates = await findDuplicateCandidates(user, data);
  if (candidates.length && !confirm) {
    throw ApiError.conflict(
      'Possible duplicate task found. Review the candidates, add an update to the existing task, or resubmit with confirm_duplicate=true.',
      { candidates },
      'DUPLICATE_SUSPECTED'
    );
  }
  const task = await withActor(user, (tx) =>
    createTaskTx(tx, user, data, { ctx, duplicateOf: candidates.length ? candidates.map((c) => c.task_number) : undefined })
  );
  return get(user, task.task_id);
}

// ───────────────────────── read ─────────────────────────

async function list(user, q) {
  const and = [taskVisibilityWhere(user)];
  if (q.status) and.push({ status: { in: q.status } });
  if (q.priority) and.push({ priority: { in: q.priority } });
  if (q.task_category) and.push({ task_category: { in: q.task_category } });
  for (const f of ['client_id', 'project_id', 'team_id', 'assigned_to', 'created_by']) if (q[f]) and.push({ [f]: q[f] });
  if (q.source) and.push({ source: q.source });
  if (q.is_blocked !== undefined) and.push({ is_blocked: q.is_blocked });
  if (q.q) {
    and.push({
      OR: [
        { task_title: { contains: q.q, mode: 'insensitive' } },
        { task_description: { contains: q.q, mode: 'insensitive' } },
        { task_number: { contains: q.q, mode: 'insensitive' } },
      ],
    });
  }
  switch (q.view) {
    case 'assigned':
      and.push({ OR: [{ assigned_to: user.id }, { task_assignments: { some: { employee_id: user.id, unassigned_at: null } } }] });
      break;
    case 'created':
      and.push({ created_by: user.id });
      break;
    case 'team':
      and.push({ team_id: { in: [user.teamId, ...(user.managedTeamIds || [])].filter(Boolean) } });
      break;
    case 'dependencies':
      and.push({ task_dependencies: { some: { OR: [{ allocated_employee_id: user.id }, { assigned_by: user.id }] } } });
      break;
    case 'verification':
      and.push({ created_by: user.id, status: { in: ['Ready_for_Testing', 'Testing'] } });
      break;
    default:
  }
  if (q.overdue === 'true') and.push({ due_date: { lt: startOfToday() }, status: { notIn: CLOSED } });
  if (q.due_from || q.due_to) and.push({ due_date: { ...(q.due_from && { gte: q.due_from }), ...(q.due_to && { lte: q.due_to }) } });
  if (q.task_date_from || q.task_date_to) {
    and.push({ task_date: { ...(q.task_date_from && { gte: q.task_date_from }), ...(q.task_date_to && { lte: q.task_date_to }) } });
  }

  const where = { AND: and };
  const orderBy =
    q.sort === 'due_date'
      ? [{ due_date: { sort: q.order, nulls: 'last' } }, { created_at: 'desc' }]
      : [{ [q.sort]: q.order }, ...(q.sort === 'created_at' ? [] : [{ created_at: 'desc' }])];

  const [items, total] = await prisma.$transaction([
    prisma.tasks.findMany({ where, include: listInclude, orderBy, ...toPrisma(q) }),
    prisma.tasks.count({ where }),
  ]);
  return envelope(items.map((t) => ({ ...t, is_overdue: isOverdue(t) })), total, q);
}

/** Only the creator verifies & completes the main task. Admin/PMO may close administratively. */
function canClose(user, task) {
  return isAdminRole(user.role) || task.created_by === user.id;
}

async function get(user, id) {
  await getVisibleTask(user, id);
  const task = await prisma.tasks.findUnique({ where: { task_id: id }, include: detailInclude });
  const recent_updates = await prisma.task_updates.findMany({
    where: { task_id: id },
    include: { employee: { select: employeeMini } },
    orderBy: { created_at: 'desc' },
    take: 10,
  });
  return {
    ...task,
    is_overdue: isOverdue(task),
    recent_updates,
    permissions: {
      can_edit: canEditTask(user, task),
      can_assign: canAssignTask(user, task),
      can_close: canClose(user, task),
      can_change_status: canEditTask(user, task) || isAssignee(user, task),
    },
  };
}

/** Merged timeline: status history (trigger) + updates + audited field changes. */
async function history(user, id) {
  await getVisibleTask(user, id);
  const [statuses, updates, audits] = await prisma.$transaction([
    prisma.task_status_history.findMany({ where: { task_id: id }, include: { changer: { select: employeeMini } } }),
    prisma.task_updates.findMany({ where: { task_id: id }, include: { employee: { select: employeeMini } } }),
    prisma.audit_logs.findMany({
      where: { entity_type: 'task', entity_id: id },
      select: { audit_log_id: true, action: true, actor_employee_id: true, old_values: true, new_values: true, occurred_at: true, actor: { select: employeeMini } },
    }),
  ]);
  return [
    ...statuses.map((s) => ({ kind: 'STATUS', at: s.changed_at, by: s.changer, ...s })),
    ...updates.map((u) => ({ kind: 'UPDATE', at: u.created_at, by: u.employee, ...u })),
    ...audits.map((a) => ({ kind: 'AUDIT', at: a.occurred_at, by: a.actor, ...a })),
  ].sort((a, b) => new Date(a.at) - new Date(b.at));
}

// ───────────────────────── update ─────────────────────────

const TRACKED = [
  'task_title',
  'task_description',
  'task_category',
  'client_id',
  'project_id',
  'team_id',
  'priority',
  'task_date',
  'due_date',
  'dependency_available',
  'percentage_completed',
];

const fmt = (v) => (v instanceof Date ? v.toISOString().slice(0, 10) : v == null ? '' : String(Number.isNaN(Number(v)) ? v : Number(v)));

async function update(user, id, data, ctx) {
  const task = await getVisibleTask(user, id);
  if (!canEditTask(user, task)) throw ApiError.forbidden('You cannot edit this task');
  if (CLOSED.includes(task.status)) throw ApiError.conflict('Closed tasks cannot be edited; reopen the task first');
  if (data.client_id !== undefined || data.project_id !== undefined) Object.assign(data, await resolveClientProject(data, task));

  const changes = TRACKED.filter((f) => data[f] !== undefined && fmt(data[f]) !== fmt(task[f]));
  if (!changes.length) return get(user, id);
  const patch = Object.fromEntries(changes.map((f) => [f, data[f]]));
  if (patch.task_title || patch.task_description !== undefined) {
    const dups = await findDuplicateCandidates(user, {
      task_title: patch.task_title ?? task.task_title,
      task_description: patch.task_description ?? task.task_description,
      client_id: patch.client_id ?? task.client_id,
      project_id: patch.project_id ?? task.project_id,
      excludeId: id,
    });
    if (dups.length && !data.confirm_duplicate) {
      throw ApiError.conflict('This change makes the task look like an existing one.', { candidates: dups }, 'DUPLICATE_SUSPECTED');
    }
  }

  await withActor(user, async (tx) => {
    await tx.tasks.update({ where: { task_id: id }, data: patch });
    await notifications.notify(
      {
        userIds: [task.created_by, task.assigned_to],
        event: EVENTS.TASK_UPDATED,
        title: `${task.task_number} updated`,
        message: `${user.name} changed ${changes.join(', ')}`,
        entityType: 'task',
        entityId: id,
        exclude: [user.id],
      },
      tx
    );
    await audit.record(
      ctx,
      {
        action: 'TASK_UPDATE',
        entityType: 'task',
        entityId: id,
        before: Object.fromEntries(changes.map((f) => [f, task[f]])),
        after: patch,
      },
      tx
    );
  });
  return get(user, id);
}

// ───────────────────────── status workflow ─────────────────────────

/**
 * Assignee/editor moves work through In_Progress → Ready_for_Testing/Testing.
 * Creator (or Admin) verifies and sets Completed. Reopening a closed task → Reopened.
 * Blocked needs a reason (stored in blocker_reason).
 */
async function changeStatus(user, id, { status, note, blocker_reason: blockerReason }, ctx) {
  const task = await getVisibleTask(user, id);
  if (!canEditTask(user, task) && !isAssignee(user, task)) throw ApiError.forbidden('You cannot change the status of this task');
  if (task.status === status) throw ApiError.conflict(`Task is already ${label(status)}`);

  const reopening = CLOSED.includes(task.status);
  if (reopening) {
    if (!['Reopened', 'In_Progress', 'Assigned', 'New'].includes(status)) {
      throw ApiError.conflict('A closed task can only be reopened (Reopened, In Progress, Assigned or New)');
    }
    if (!canClose(user, task) && !hasFullControl(user)) throw ApiError.forbidden('Only the task owner can reopen this task');
  }

  if (status === 'Completed') {
    if (!canClose(user, task)) {
      throw ApiError.forbidden('Only the original task owner can verify and close the main task. Set status to Ready for Testing instead.');
    }
    const openDeps = task.task_dependencies.filter((d) => OPEN_DEP.includes(d.status));
    if (openDeps.length) {
      throw ApiError.conflict(
        'Task has open cross-team dependencies. Complete or cancel them before closing the task.',
        { open_dependencies: openDeps.map((d) => d.dependency_id) },
        'TASK_HAS_OPEN_ITEMS'
      );
    }
  }
  if (status === 'Cancelled' && !(canClose(user, task) || hasFullControl(user) || user.managedTeamIds?.includes(task.team_id))) {
    throw ApiError.forbidden('Only the task owner, team lead or management can cancel a task');
  }
  const reason = blockerReason || note;
  if (status === 'Blocked' && !reason?.trim()) throw ApiError.badRequest('A blocker_reason is required when blocking a task');

  const now = new Date();
  const patch = { status };
  if (status === 'Blocked') Object.assign(patch, { is_blocked: true, blocker_reason: reason.trim() });
  else if (task.status === 'Blocked' || task.is_blocked) Object.assign(patch, { is_blocked: false, blocker_reason: null });
  if (status === 'Testing') Object.assign(patch, { tested_by: user.id, tested_at: now });
  if (status === 'Completed') {
    Object.assign(patch, { percentage_completed: 100, actual_completion_date: now, closed_by: user.id, closed_at: now, is_blocked: false, blocker_reason: null });
  }
  if (status === 'Cancelled') Object.assign(patch, { closed_by: user.id, closed_at: now });
  if (reopening) Object.assign(patch, { actual_completion_date: null, closed_by: null, closed_at: null });

  await withActor(user, async (tx) => {
    await tx.tasks.update({ where: { task_id: id }, data: patch });
    await annotateLatestHistory(tx, id, note || (status === 'Blocked' ? reason : null));
    const lead = await notifications.teamLeadId(task.team_id, tx);
    const verification = status === 'Ready_for_Testing';
    await notifications.notify(
      {
        userIds: verification ? [task.created_by] : [task.created_by, task.assigned_to, lead],
        event: verification ? EVENTS.TASK_VERIFICATION : status === 'Blocked' ? EVENTS.TASK_BLOCKED : EVENTS.TASK_STATUS,
        title: verification ? `${task.task_number} is ready for your verification` : `${task.task_number} is now ${label(status)}`,
        message: `${user.name}: ${note || reason || `${label(task.status)} → ${label(status)}`}`,
        entityType: 'task',
        entityId: id,
        exclude: [user.id],
      },
      tx
    );
    await audit.record(
      ctx,
      {
        action: status === 'Completed' ? 'TASK_CLOSE' : reopening ? 'TASK_REOPEN' : 'TASK_STATUS_CHANGE',
        entityType: 'task',
        entityId: id,
        before: { status: task.status },
        after: { status, note },
      },
      tx
    );
  });
  return get(user, id);
}

// ───────────────────────── updates ─────────────────────────

async function addUpdate(user, id, body, ctx, { source = 'Manual', tx: outerTx } = {}) {
  const run = async (tx) => {
    const task = await getVisibleTask(user, id, tx);
    if (CLOSED.includes(task.status) && body.progress_percentage !== undefined) throw ApiError.conflict('Task is closed');
    const u = await tx.task_updates.create({
      data: {
        task_id: id,
        employee_id: user.id,
        update_text: body.update_text,
        progress_percentage: body.progress_percentage,
        hours_spent: body.hours_spent,
        update_source: source,
      },
      include: { employee: { select: employeeMini } },
    });
    if (body.progress_percentage !== undefined) {
      const patch = { percentage_completed: body.progress_percentage };
      if (['New', 'Assigned', 'Reopened'].includes(task.status) && body.progress_percentage > 0) patch.status = 'In_Progress';
      await tx.tasks.update({ where: { task_id: id }, data: patch });
      if (patch.status) await annotateLatestHistory(tx, id, 'Progress update');
    }
    await notifications.notify(
      {
        userIds: [task.created_by, task.assigned_to, ...task.task_assignments.map((a) => a.employee_id)],
        event: EVENTS.TASK_UPDATED,
        title: `New update on ${task.task_number}`,
        message: `${user.name}: ${body.update_text.slice(0, 300)}`,
        entityType: 'task',
        entityId: id,
        exclude: [user.id],
      },
      tx
    );
    await audit.record(ctx, { action: 'TASK_UPDATE_ADD', entityType: 'task', entityId: id, after: { task_update_id: u.task_update_id, source } }, tx);
    return u;
  };
  return outerTx ? run(outerTx) : withActor(user, run);
}

async function listUpdates(user, id, q) {
  await getVisibleTask(user, id);
  const where = { task_id: id };
  const [items, total] = await prisma.$transaction([
    prisma.task_updates.findMany({ where, include: { employee: { select: employeeMini } }, orderBy: { created_at: 'desc' }, ...toPrisma(q) }),
    prisma.task_updates.count({ where }),
  ]);
  return envelope(items, total, q);
}

// ───────────────────────── assignments ─────────────────────────

/**
 * primary=true (default) makes the employee the task owner (tasks.assigned_to) and
 * closes the previous owner's assignment row. primary=false adds a contributor.
 */
async function assign(user, id, { employee_id: employeeId, note, primary = true }, ctx) {
  const task = await getVisibleTask(user, id);
  if (!canAssignTask(user, task)) throw ApiError.forbidden('You cannot assign this task');
  if (CLOSED.includes(task.status)) throw ApiError.conflict('Closed tasks cannot be reassigned');
  const assignee = await activeEmployee(employeeId, 'Assignee');
  const alreadyActive = task.task_assignments.some((a) => a.employee_id === employeeId);
  if (!primary && alreadyActive) throw ApiError.conflict('Employee is already assigned to this task');
  if (primary && task.assigned_to === employeeId) throw ApiError.conflict('Employee already owns this task');

  const result = await withActor(user, async (tx) => {
    const now = new Date();
    if (primary) {
      if (task.assigned_to) {
        await tx.task_assignments.updateMany({
          where: { task_id: id, employee_id: task.assigned_to, unassigned_at: null },
          data: { unassigned_at: now },
        });
      }
      await tx.tasks.update({
        where: { task_id: id },
        data: {
          assigned_to: employeeId,
          assigned_by: user.id,
          ...(['New', 'Draft'].includes(task.status) ? { status: 'Assigned' } : {}),
          ...(task.team_id ? {} : { team_id: assignee.team_id }),
        },
      });
      if (['New', 'Draft'].includes(task.status)) await annotateLatestHistory(tx, id, `Assigned to ${assignee.employee_name}`);
    }
    const a = alreadyActive
      ? await tx.task_assignments.findFirst({ where: { task_id: id, employee_id: employeeId, unassigned_at: null } })
      : await tx.task_assignments.create({
          data: { task_id: id, employee_id: employeeId, team_id: assignee.team_id, assigned_by: user.id, assignment_note: note ?? null },
        });
    await notifyAssignment(tx, user, task, assignee, note);
    await audit.record(
      ctx,
      { action: 'TASK_ASSIGN', entityType: 'task', entityId: id, before: { assigned_to: task.assigned_to }, after: { employee_id: employeeId, primary } },
      tx
    );
    return tx.task_assignments.findUnique({
      where: { task_assignment_id: a.task_assignment_id },
      include: { employee: { select: employeeMini }, assigner: { select: employeeMini } },
    });
  });
  return result;
}

async function listAssignments(user, id) {
  await getVisibleTask(user, id);
  return prisma.task_assignments.findMany({
    where: { task_id: id },
    include: { employee: { select: employeeMini }, assigner: { select: employeeMini }, team: { select: teamMini } },
    orderBy: { assigned_at: 'asc' },
  });
}

async function endAssignment(user, id, assignmentId, ctx) {
  const task = await getVisibleTask(user, id);
  if (!canAssignTask(user, task)) throw ApiError.forbidden();
  const a = await prisma.task_assignments.findFirst({ where: { task_assignment_id: assignmentId, task_id: id, unassigned_at: null } });
  if (!a) throw ApiError.notFound('Assignment');
  await withActor(user, async (tx) => {
    await tx.task_assignments.update({ where: { task_assignment_id: assignmentId }, data: { unassigned_at: new Date() } });
    if (a.employee_id === task.assigned_to) await tx.tasks.update({ where: { task_id: id }, data: { assigned_to: null } });
    await audit.record(ctx, { action: 'TASK_UNASSIGN', entityType: 'task', entityId: id, before: a }, tx);
  });
}

async function remove(user, id, ctx) {
  const task = await loadTask(id);
  await withActor(user, async (tx) => {
    await tx.tasks.update({ where: { task_id: id }, data: { deleted_at: new Date() } });
    await audit.record(ctx, { action: 'TASK_DELETE', entityType: 'task', entityId: id, before: task }, tx);
  });
}

module.exports = {
  CLOSED,
  OPEN_DEP,
  OPEN_ISSUE,
  PRIORITY_ORDER,
  isOverdue,
  startOfToday,
  loadTask,
  getVisibleTask,
  isAssignee,
  activeEmployee,
  annotateLatestHistory,
  createTaskTx,
  findDuplicateCandidates,
  resolveClientProject,
  create,
  list,
  get,
  history,
  update,
  changeStatus,
  canClose,
  addUpdate,
  listUpdates,
  assign,
  listAssignments,
  endAssignment,
  remove,
};
