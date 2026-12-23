'use strict';

/**
 * Main task service on tema_nexus.tasks.
 *
 * - One main task per work item: creation checks for likely duplicates and needs
 *   confirm_duplicate=true to go ahead.
 * - Status history is written by the DB trigger (record_task_status_change); every
 *   write runs through withActor() so the trigger records who made the change.
 * - Only the creator, the named reviewer or Management/Admin can verify and complete a
 *   task (rules in lifecycle.js); open cross-team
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
const { hasPermission, PERMISSIONS } = require('../../config/permissions');
const { taskVisibilityWhere, canViewTask, canEditTask, canAssignTask, taskCreateTeamIds, reportingTasks } = require('../../utils/scope');
const { label } = require('../../utils/enums');
const settings = require('../../services/settings.service');
const lifecycle = require('./lifecycle');
const { businessDate, asDate, dayStart, dayEnd } = require('../../utils/dates');

const { EVENTS } = notifications;
const { CLOSED, OPEN_DEP, canClose, isAssignee } = lifecycle;
const OPEN_ISSUE = ['Open', 'In_Progress', 'Blocked'];
const PRIORITY_ORDER = { Critical: 4, High: 3, Medium: 2, Low: 1 };

const planningSelect = {
  estimated_hours: true,
  remaining_hours: true,
  expected_completion_date: true,
  next_action: true,
  updated_at: true,
};
const latestUpdateSelect = {
  task_update_id: true,
  update_text: true,
  progress_percentage: true,
  hours_spent: true,
  update_source: true,
  work_date: true,
  created_at: true,
  employee: { select: employeeMini },
};

const listInclude = {
  planning: { select: planningSelect },
  task_updates: { select: latestUpdateSelect, where: { deleted_at: null }, orderBy: { created_at: 'desc' }, take: 1 },
  client: { select: clientMini },
  project: { select: projectMini },
  team: { select: teamMini },
  creator: { select: employeeMini },
  assignee: { select: employeeMini },
  reviewer: { select: employeeMini },
  _count: {
    select: {
      task_dependencies: { where: { status: { in: OPEN_DEP } } },
      issues: { where: { status: { in: OPEN_ISSUE } } },
      task_attachments: true,
      task_updates: { where: { deleted_at: null } },
      task_comments: { where: { deleted_at: null } },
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
const DAY = 86400000;
const daysBetween = (from, to) => Math.floor((to.getTime() - from.getTime()) / DAY);

/**
 * Derived fields shown on task lists and details:
 *  is_overdue / overdue_days    – how long an open task has been past its due date
 *  latest_update                – the most recent progress update (null if none yet)
 *  days_since_last_update       – age of that update (or of the task when it has none)
 *  completed_at                 – when the task was completed (null unless Completed)
 *  expected_completion_date     – what the assignee last reported, else the due date
 */
function decorate(t) {
  const today = startOfToday();
  const overdue = isOverdue(t);
  const { task_updates: updates, ...rest } = t;
  const latest = Array.isArray(updates) && updates.length ? updates[0] : null;
  const lastActivity = latest ? new Date(latest.created_at) : new Date(t.created_at);
  return {
    ...rest,
    is_overdue: overdue,
    completed_at: t.status === 'Completed' ? t.closed_at || t.actual_completion_date || null : null,
    overdue_days: overdue ? daysBetween(new Date(t.due_date), today) : 0,
    latest_update: latest,
    days_since_last_update: Math.max(0, daysBetween(new Date(Date.UTC(lastActivity.getUTCFullYear(), lastActivity.getUTCMonth(), lastActivity.getUTCDate())), today)),
    expected_completion_date: t.planning?.expected_completion_date || t.due_date || null,
  };
}

/**
 * Task-count buckets used by the dashboards. Each one matches the SQL of the reporting views
 * (vw_task_dashboard, vw_team_task_summary, vw_client_task_summary, vw_project_progress,
 * vw_employee_task_summary), so clicking a count lists exactly the tasks behind it.
 */
const BUCKETS = {
  all: () => ({}),
  open: () => ({ status: { notIn: CLOSED } }),
  completed: () => ({ status: 'Completed' }),
  in_progress: () => ({ status: 'In_Progress' }),
  new: () => ({ status: 'New' }),
  on_hold: () => ({ status: 'On_Hold' }),
  blocked: () => ({ OR: [{ is_blocked: true }, { status: 'Blocked' }] }),
  active: () => ({ status: { notIn: [...CLOSED, 'Draft'] } }), // workload: drafts are nobody's work yet
  open_blocked: () => ({ status: { notIn: CLOSED }, OR: [{ is_blocked: true }, { status: 'Blocked' }] }),
  overdue: () => ({ due_date: { lt: startOfToday() }, status: { notIn: CLOSED } }),
  pending_verification: () => ({ status: { in: lifecycle.VERIFYING } }),
};

/** Today as a `date` value, the same day as CURRENT_DATE in the database (see config/prisma). */
const startOfToday = () => asDate(businessDate());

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

/** Row lock on the task, so a check and the change it allows see the same state. */
const lockTask = (tx, id) => tx.$executeRaw`SELECT 1 FROM tema_nexus.tasks WHERE task_id = ${id}::uuid FOR UPDATE`;

async function activeTeam(id, tx = prisma) {
  const team = await tx.teams.findUnique({ where: { team_id: id }, select: { ...teamMini, is_active: true, team_lead_employee_id: true } });
  if (!team || !team.is_active) throw ApiError.badRequest('Team not found or inactive');
  return team;
}

async function assertReviewer(reviewerId, assignedTo) {
  await activeEmployee(reviewerId, 'Reviewer');
  if (reviewerId === assignedTo) throw ApiError.badRequest('The reviewer must be someone other than the assignee');
}

/** Writes the user's note onto the history row the status trigger just inserted. */
async function annotateLatestHistory(tx, taskId, reason) {
  if (!reason) return;
  const row = await tx.task_status_history.findFirst({ where: { task_id: taskId }, orderBy: { changed_at: 'desc' } });
  if (row) await tx.task_status_history.update({ where: { status_history_id: row.status_history_id }, data: { change_reason: reason.slice(0, 4000) } });
}

// ───────────────────────── planning ─────────────────────────

const PLANNING_FIELDS = ['estimated_hours', 'remaining_hours', 'expected_completion_date', 'next_action'];
const planningPatch = (data = {}) => Object.fromEntries(PLANNING_FIELDS.filter((f) => data[f] !== undefined).map((f) => [f, data[f]]));

/** Upserts tema_nexus.task_planning for the fields present in `data` (db/007_task_planning.sql). */
async function savePlanning(tx, user, taskId, data) {
  const patch = planningPatch(data);
  if (!Object.keys(patch).length) return null;
  return tx.task_planning.upsert({
    where: { task_id: taskId },
    update: { ...patch, updated_by: user.id },
    create: { ...patch, task_id: taskId, updated_by: user.id },
    select: planningSelect,
  });
}

/** PUT /tasks/:id/planning – editors and assignees keep the estimate and outlook current. */
async function setPlanning(user, id, body, ctx) {
  const task = await getVisibleTask(user, id);
  if (!canEditTask(user, task) && !isAssignee(user, task)) throw ApiError.forbidden('You cannot plan this task');
  const before = await prisma.task_planning.findUnique({ where: { task_id: id }, select: planningSelect });
  const planning = await withActor(user, async (tx) => {
    const p = await savePlanning(tx, user, id, body);
    await audit.record(ctx, { action: 'TASK_PLANNING_UPDATE', entityType: 'task', entityId: id, before, after: planningPatch(body) }, tx);
    return p;
  });
  return { task_id: id, ...planning };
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

/** Is this person in a team the user belongs to or leads, or the lead of such a team? */
async function inOwnTeams(user, employee, db = prisma) {
  const allowed = taskCreateTeamIds(user);
  if (!allowed || allowed.includes(employee.team_id)) return true;
  return (await db.teams.count({ where: { team_id: { in: allowed }, team_lead_employee_id: employee.employee_id } })) > 0;
}

/**
 * Whom the user may make the owner of a new task: a Team Lead people of their teams, Management and
 * above everyone, everybody else only themselves (also when they assign their own task later).
 */
async function assertOwnerInScope(user, employee, db = prisma) {
  if (employee.employee_id === user.id) return;
  if (!hasPermission(user.role, PERMISSIONS.TASK_ASSIGN)) {
    throw new ApiError(403, 'ASSIGNEE_OUT_OF_SCOPE', 'You can give a task only to yourself. Leave it unassigned for your team\'s queue, or transfer it to another team with a reason.');
  }
  if (!(await inOwnTeams(user, employee, db))) {
    throw new ApiError(403, 'ASSIGNEE_OUT_OF_SCOPE', 'You can assign a new task only to people of your own teams. Use a transfer or a dependency for another team.');
  }
}

/**
 * The team a new task goes to, or 403 when it is outside the user's scope. Everybody below
 * Management creates tasks for their own team or a team they lead. A Team Lead may assign them to
 * people of those teams, everybody else only to themselves. Work for another team goes through a
 * dependency or a transfer.
 */
async function teamForNewTask(user, data, assignee, db = prisma) {
  const teamId = data.team_id || assignee?.team_id || user.teamId || null;
  const allowed = taskCreateTeamIds(user);
  if (!allowed) return teamId;
  const refuse = (message) => {
    throw new ApiError(403, 'TEAM_OUT_OF_SCOPE', message, { allowed_team_ids: allowed });
  };
  if (teamId && !allowed.includes(teamId)) {
    refuse('You can create tasks only for your own team. Ask the other team for help with a dependency, or have the task transferred.');
  }
  if (assignee) await assertOwnerInScope(user, assignee, db);
  return teamId;
}

/**
 * Core task creation – shared by the REST API, calls, meeting action items and intake drafts.
 * Must run inside withActor() so the status trigger knows the actor.
 */
async function createTaskTx(tx, user, data, { source = 'Manual', ctx, duplicateOf } = {}) {
  const assignedTo = data.assigned_to || null;
  const assignee = assignedTo ? await activeEmployee(assignedTo, 'Assignee', tx) : null;
  const teamId = await teamForNewTask(user, data, assignee, tx);

  const task = await tx.tasks.create({
    data: {
      task_title: data.task_title,
      task_description: data.task_description ?? null,
      task_category: data.task_category || 'Other',
      client_id: data.client_id ?? null,
      project_id: data.project_id ?? null,
      created_by: user.id,
      reviewer_id: data.reviewer_id ?? null,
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
  const assignee = data.assigned_to ? await activeEmployee(data.assigned_to, 'Assignee') : null;
  await teamForNewTask(user, data, assignee);
  if (data.reviewer_id) await assertReviewer(data.reviewer_id, data.assigned_to);

  const candidates = await findDuplicateCandidates(user, data);
  if (candidates.length && !confirm) {
    throw ApiError.conflict(
      'Possible duplicate task found. Review the candidates, add an update to the existing task, or resubmit with confirm_duplicate=true.',
      { candidates },
      'DUPLICATE_SUSPECTED'
    );
  }
  const task = await withActor(user, async (tx) => {
    const t = await createTaskTx(tx, user, data, { ctx, duplicateOf: candidates.length ? candidates.map((c) => c.task_number) : undefined });
    await savePlanning(tx, user, t.task_id, data);
    return t;
  });
  return get(user, task.task_id);
}

// ───────────────────────── read ─────────────────────────

const column = (name) => (order) => [{ [name]: order }];
const emptyLast = (name) => (order) => [{ [name]: { sort: order, nulls: 'last' } }];
const byName = (relation, name) => (order) => [{ [relation]: { [name]: order } }];
/** GET /tasks?sort= */
const SORTS = {
  ...Object.fromEntries(['created_at', 'updated_at', 'task_date', 'priority', 'task_number', 'task_title', 'status', 'percentage_completed'].map((c) => [c, column(c)])),
  ...Object.fromEntries(['due_date', 'closed_at'].map((c) => [c, emptyLast(c)])),
  assignee: byName('assignee', 'employee_name'),
  team: byName('team', 'team_name'),
  client: byName('client', 'client_name'),
  project: byName('project', 'project_name'),
};

async function list(user, q) {
  const and = [taskVisibilityWhere(user)];
  if (q.status) and.push({ status: { in: q.status } });
  if (q.priority) and.push({ priority: { in: q.priority } });
  if (q.task_category) and.push({ task_category: { in: q.task_category } });
  for (const f of ['client_id', 'project_id', 'team_id', 'assigned_to', 'created_by', 'reviewer_id']) if (q[f]) and.push({ [f]: q[f] });
  if (q.source) and.push({ source: q.source });
  if (q.is_blocked !== undefined) and.push({ is_blocked: q.is_blocked });
  if (q.bucket) and.push(BUCKETS[q.bucket]());
  if (q.department_id) and.push({ team: { department_id: q.department_id } });
  if (q.no_team) and.push({ team_id: null });
  if (q.no_client) and.push({ client_id: null });
  if (q.no_project) and.push({ project_id: null });
  if (q.unassigned) and.push({ assigned_to: null });
  if (q.no_estimate) and.push({ OR: [{ planning: null }, { planning: { estimated_hours: null } }] });
  if (q.no_effort) and.push({ OR: [{ planning: null }, { planning: { estimated_hours: null, remaining_hours: null } }] });
  if (q.worked_from || q.worked_to) {
    const work_date = { ...(q.worked_from && { gte: asDate(q.worked_from) }), ...(q.worked_to && { lte: asDate(q.worked_to) }) };
    and.push({ task_updates: { some: { entry_type: 'WorkLog', deleted_at: null, work_date } } });
  }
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
      and.push({ team_id: { in: myTeams(user) } });
      break;
    case 'team_open':
      and.push({ team_id: { in: myTeams(user) }, status: { notIn: CLOSED } });
      break;
    case 'team_unassigned':
      and.push({ team_id: { in: myTeams(user) }, assigned_to: null, status: { notIn: CLOSED } });
      break;
    case 'claimable':
      and.push({ team_id: { in: claimTeams(user) }, assigned_to: null, status: { notIn: [...CLOSED, 'Draft'] } });
      break;
    case 'incoming_dependencies':
      and.push({
        task_dependencies: {
          some: { status: { in: OPEN_DEP }, OR: [{ allocated_employee_id: user.id }, { dependency_team_id: { in: user.viewTeamIds || [] } }] },
        },
      });
      break;
    case 'dependencies':
      and.push({ task_dependencies: { some: { OR: [{ allocated_employee_id: user.id }, { assigned_by: user.id }] } } });
      break;
    case 'reporting':
      and.push(reportingTasks(user));
      break;
    case 'verification':
      and.push({ OR: [{ created_by: user.id }, { reviewer_id: user.id }], status: { in: ['Ready_for_Testing', 'Testing'] } });
      break;
    default:
  }
  if (q.overdue === 'true') and.push({ due_date: { lt: startOfToday() }, status: { notIn: CLOSED } });
  if (q.due_from || q.due_to) and.push({ due_date: { ...(q.due_from && { gte: q.due_from }), ...(q.due_to && { lte: q.due_to }) } });
  if (q.task_date_from || q.task_date_to) {
    and.push({ task_date: { ...(q.task_date_from && { gte: q.task_date_from }), ...(q.task_date_to && { lte: q.task_date_to }) } });
  }

  if (q.created_from || q.created_to) and.push({ created_at: dayRange(q.created_from, q.created_to) });
  if (q.completed_from || q.completed_to) {
    const done = dayRange(q.completed_from, q.completed_to);
    and.push({ status: 'Completed', OR: [{ closed_at: done }, { closed_at: null, actual_completion_date: done }] });
  }

  const where = { AND: and };
  // task_id last: many imported tasks share a creation time, and a page must not repeat or skip one
  const orderBy = [...SORTS[q.sort](q.order), ...(q.sort === 'created_at' ? [] : [{ created_at: 'desc' }]), { task_id: 'asc' }];

  const [items, total] = await prisma.$transaction([
    prisma.tasks.findMany({ where, include: listInclude, orderBy, ...toPrisma(q) }),
    prisma.tasks.count({ where }),
  ]);
  const rows = items.map(decorate);
  if (q.include_permissions && rows.length) await attachPermissions(user, rows);
  return envelope(rows, total, q);
}

/** Adds the same `permissions` object as the task detail to each listed task, in one extra query. */
async function attachPermissions(user, rows) {
  const [access, claimEnabled] = await Promise.all([
    prisma.tasks.findMany({
      where: { task_id: { in: rows.map((r) => r.task_id) } },
      select: {
        task_id: true,
        task_assignments: { where: { unassigned_at: null }, select: { employee_id: true, unassigned_at: true } },
        task_dependencies: { select: { status: true } },
      },
    }),
    settings.get('task.claimEnabled'),
  ]);
  const byId = new Map(access.map((a) => [a.task_id, a]));
  for (const r of rows) r.permissions = lifecycle.permissionsFor(user, { ...r, ...byId.get(r.task_id) }, { claimEnabled });
}

const myTeams = (user) => [...new Set([user.teamId, ...(user.viewTeamIds || [])].filter(Boolean))];
const claimTeams = (user) => [...new Set([user.teamId, ...(user.managedTeamIds || [])].filter(Boolean))];

/** From and to, both included. A date means the whole business day; an exact time is taken as it is. */
const isDay = (s) => s.length === 10;
const dayRange = (from, to) => ({
  ...(from && { gte: isDay(from) ? dayStart(from) : new Date(from) }),
  ...(to && { lte: isDay(to) ? dayEnd(to) : new Date(to) }),
});

/** Teams and people taking part in a task, with the part each one plays. */
function participantsOf(task) {
  const collect = (key) => {
    const map = new Map();
    const add = (item, role) => {
      if (!item) return;
      const entry = map.get(item[key]) || { ...item, roles: [] };
      if (!entry.roles.includes(role)) entry.roles.push(role);
      map.set(item[key], entry);
    };
    return { add, values: () => [...map.values()] };
  };
  const people = collect('employee_id');
  const teams = collect('team_id');
  const team = (t, role) => teams.add(t && { team_id: t.team_id, team_name: t.team_name }, role);
  team(task.team, 'owner');
  people.add(task.assignee, 'owner');
  people.add(task.creator, 'creator');
  people.add(task.reviewer, 'reviewer');
  for (const a of task.task_assignments) {
    if (a.employee_id !== task.assigned_to) people.add(a.employee, 'contributor');
    if (a.team_id !== task.team_id) team(a.team, 'contributor');
  }
  for (const d of task.task_dependencies.filter((x) => x.status !== 'Cancelled')) {
    team(d.dependency_team, 'dependency');
    people.add(d.allocated_employee, 'dependency');
  }
  return { teams: teams.values(), employees: people.values() };
}

async function get(user, id) {
  await getVisibleTask(user, id);
  const task = await prisma.tasks.findUnique({ where: { task_id: id }, include: detailInclude });
  const recent_updates = await prisma.task_updates.findMany({
    where: { task_id: id, deleted_at: null },
    include: { employee: { select: employeeMini } },
    orderBy: { created_at: 'desc' },
    take: 10,
  });
  return {
    ...decorate({ ...task, task_updates: recent_updates }),
    recent_updates,
    participants: participantsOf(task),
    permissions: lifecycle.permissionsFor(user, task, { claimEnabled: await settings.get('task.claimEnabled') }),
  };
}

/** Merged timeline: status history (trigger) + updates + audited field changes. */
async function history(user, id) {
  await getVisibleTask(user, id);
  const [statuses, updates, audits] = await prisma.$transaction([
    prisma.task_status_history.findMany({ where: { task_id: id }, include: { changer: { select: employeeMini } } }),
    prisma.task_updates.findMany({ where: { task_id: id, deleted_at: null }, include: { employee: { select: employeeMini } } }),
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
  'reviewer_id',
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
  const plan = planningPatch(data);
  if (!changes.length) {
    if (Object.keys(plan).length) return setPlanning(user, id, plan, ctx).then(() => get(user, id));
    return get(user, id);
  }
  const patch = Object.fromEntries(changes.map((f) => [f, data[f]]));
  if (patch.reviewer_id !== undefined) {
    if (!canAssignTask(user, task)) throw ApiError.forbidden('Only the creator, the Team Lead or Management can change the reviewer');
    if (patch.reviewer_id) await assertReviewer(patch.reviewer_id, task.assigned_to);
  }
  const toTeam = patch.team_id ? await activeTeam(patch.team_id) : null;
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
    await savePlanning(tx, user, id, plan);
    // Changing the team by editing keeps working; it is recorded like any other transfer
    if (patch.team_id !== undefined) {
      await recordTransfer(tx, user, task, { toTeam, toEmployeeId: task.assigned_to, reason: data.transfer_reason || 'Team changed while editing the task' });
    }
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
 * Moves a task through the lifecycle. Which moves exist and who may make them is defined in
 * lifecycle.js. The task row is locked, so two people (or a new dependency) cannot slip a
 * conflicting change in between the check and the update.
 */
async function changeStatus(user, id, body, ctx) {
  await getVisibleTask(user, id);
  await withActor(user, async (tx) => {
    await lockTask(tx, id);
    await applyStatus(tx, user, await getVisibleTask(user, id, tx), body, ctx);
  });
  return get(user, id);
}

function assertTransition(user, task, status) {
  if (task.status === status) throw ApiError.conflict(`Task is already ${label(status)}`);
  const no = lifecycle.refusal(user, task, status);
  if (!no) return;
  if (no.type === 'forbidden') throw ApiError.forbidden(no.message);
  if (no.type === 'dependencies') {
    throw ApiError.conflict(no.message, { open_dependencies: lifecycle.openDependencies(task).map((d) => d.dependency_id) }, 'TASK_HAS_OPEN_ITEMS');
  }
  throw ApiError.conflict(no.message, { from: task.status, allowed: lifecycle.TRANSITIONS[task.status] }, 'INVALID_TRANSITION');
}

async function applyStatus(tx, user, task, { status, note, blocker_reason: blockerReason }, ctx) {
  const id = task.task_id;
  assertTransition(user, task, status);
  const reopening = CLOSED.includes(task.status);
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

  await tx.tasks.update({ where: { task_id: id }, data: patch });
  await annotateLatestHistory(tx, id, note || (status === 'Blocked' ? reason : null));
  const lead = await notifications.teamLeadId(task.team_id, tx);
  const verification = status === 'Ready_for_Testing';
  await notifications.notify(
    {
      userIds: verification ? [task.created_by, task.reviewer_id] : [task.created_by, task.assigned_to, lead],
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
}

// ───────────────────────── team transfer history ─────────────────────────

const transferInclude = {
  from_team: { select: teamMini },
  to_team: { select: teamMini },
  from_employee: { select: employeeMini },
  to_employee: { select: employeeMini },
  transferrer: { select: employeeMini },
};

/** History row plus notifications for a change of owning team. The caller updates the task itself. */
async function recordTransfer(tx, user, task, { toTeam, toEmployeeId, reason }) {
  const row = await tx.task_team_transfers.create({
    data: {
      task_id: task.task_id,
      from_team_id: task.team_id,
      to_team_id: toTeam?.team_id ?? null,
      from_employee_id: task.assigned_to,
      to_employee_id: toEmployeeId ?? null,
      reason,
      transferred_by: user.id,
    },
    include: transferInclude,
  });
  const newLead = toTeam?.team_lead_employee_id;
  const to = toTeam?.team_name || 'no team';
  const base = {
    event: EVENTS.TASK_TRANSFERRED,
    entityType: 'task',
    entityId: task.task_id,
    message: `${user.name} transferred "${task.task_title}" from ${row.from_team?.team_name || 'no team'} to ${to}: ${reason}`,
  };
  await notifications.notify({ ...base, userIds: [newLead], title: `${task.task_number} transferred to your team`, exclude: [user.id] }, tx);
  await notifications.notify(
    {
      ...base,
      userIds: [task.created_by, task.assigned_to, await notifications.teamLeadId(task.team_id, tx)],
      title: `${task.task_number} moved to ${to}`,
      exclude: [user.id, newLead],
    },
    tx
  );
  return row;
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
  // The creator of a task may assign it, but without task:assign not further than when creating one
  if (!hasPermission(user.role, PERMISSIONS.TASK_ASSIGN)) {
    if (primary) await assertOwnerInScope(user, assignee);
    else if (!(await inOwnTeams(user, assignee))) {
      throw new ApiError(403, 'ASSIGNEE_OUT_OF_SCOPE', 'You can add only people of your own team as contributors. Use a dependency for help from another team.');
    }
  }
  const alreadyActive = task.task_assignments.some((a) => a.employee_id === employeeId);
  if (!primary && alreadyActive) throw ApiError.conflict('Employee is already assigned to this task');
  if (primary && task.assigned_to === employeeId) throw ApiError.conflict('Employee already owns this task');

  const result = await withActor(user, async (tx) => {
    await lockTask(tx, id);
    const current = await tx.tasks.findUnique({ where: { task_id: id }, select: { assigned_to: true, status: true } });
    if (CLOSED.includes(current.status) || (primary && current.assigned_to !== task.assigned_to)) {
      throw ApiError.conflict('Someone else changed this task at the same moment. Reload it and try again.', undefined, 'CONCURRENT_CHANGE');
    }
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
  dayRange,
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
  lockTask,
  activeTeam,
  myTeams,
  claimTeams,
  recordTransfer,
  transferInclude,
  notifyAssignment,
  assign,
  listAssignments,
  endAssignment,
  remove,
  BUCKETS,
  decorate,
  savePlanning,
  setPlanning,
};
