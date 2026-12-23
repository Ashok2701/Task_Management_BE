'use strict';

/**
 * Cross-team dependency workflow on tema_nexus.task_dependencies.
 *
 *  John (Full Stack) owns task T. He allocates a dependency on Paul (X3 team):
 *   → the DB trigger trg_dependency_assignment_notify notifies Paul and the X3 Team Lead
 *     (the API deliberately does not send those two notifications again)
 *   → it shows in Paul's list (scope=assigned) and the X3 lead's list (scope=team)
 *   → John keeps visibility (assigned_by + task owner); Management sees everything
 *  Paul moves it Assigned → Acknowledged → In Progress → (Blocked) → Completed.
 *  A Team Lead can acknowledge before anyone is allocated; work itself needs an allocated employee.
 *  Completing a dependency NEVER closes T – John is asked to verify and close T himself.
 *
 *  Team Lead acceptance is off unless the setting dependency.requireLeadAcceptance
 *  is on (globally or for the team). When on, the dependency is created with no
 *  allocated employee and the lead accepts it by allocating someone.
 */
const prisma = require('../../config/prisma');
const { isAdminRole } = require('../../config/permissions');
const ApiError = require('../../utils/ApiError');
const audit = require('../../services/audit.service');
const settings = require('../../services/settings.service');
const notifications = require('../../services/notifications/notification.service');
const { withActor } = require('../../utils/db');
const { toPrisma, envelope } = require('../../utils/pagination');
const { employeeMini, clientMini, teamMini } = require('../../utils/sanitize');
const { canEditTask, managesTeam, hasFullVisibility, taskVisibilityWhere, canViewTask } = require('../../utils/scope');
const { label } = require('../../utils/enums');
const { asDate, businessDate } = require('../../utils/dates');
const tasks = require('../tasks/tasks.service');

const { EVENTS } = notifications;
const OPEN = tasks.OPEN_DEP;

const TRANSITIONS = {
  Assigned: ['Acknowledged', 'In_Progress', 'Blocked', 'Completed', 'Cancelled'],
  Acknowledged: ['In_Progress', 'Blocked', 'Completed', 'Cancelled'],
  In_Progress: ['Blocked', 'Completed', 'Cancelled'],
  Blocked: ['In_Progress', 'Completed', 'Cancelled'],
  Completed: ['In_Progress'], // requester reopens if the result is not acceptable
  Cancelled: [],
};

// Statuses the dependency side (allocated employee / their team lead) drives
const ASSIGNEE_SIDE = new Set(['Acknowledged', 'In_Progress', 'Blocked', 'Completed']);
const BLOCK_PREFIX = 'Dependency blocked:';

const include = {
  main_task: {
    select: {
      task_id: true,
      task_number: true,
      task_title: true,
      status: true,
      priority: true,
      due_date: true,
      created_by: true,
      assigned_to: true,
      client: { select: clientMini },
      team: { select: teamMini },
    },
  },
  allocated_employee: { select: employeeMini },
  assigner: { select: employeeMini },
  acknowledger: { select: employeeMini },
  dependency_team: { select: { ...teamMini, team_lead_employee_id: true } },
};

const ref = (dep) => `dependency on ${dep.dependency_team?.team_name || 'team'} for ${dep.main_task?.task_number || 'task'}`;
const isOverdue = (d) => !!d.due_date && new Date(d.due_date) < tasks.startOfToday() && OPEN.includes(d.status);
const decorate = (d) => ({ ...d, is_overdue: isOverdue(d), awaiting_allocation: !d.allocated_employee_id && OPEN.includes(d.status) });

async function requiresLeadAcceptance(teamId) {
  const v = await settings.get('dependency.requireLeadAcceptance');
  if (v === true) return true;
  if (v && typeof v === 'object' && Array.isArray(v.teamIds)) return v.teamIds.includes(teamId);
  return false;
}

async function load(id, tx = prisma) {
  const dep = await tx.task_dependencies.findUnique({ where: { dependency_id: id }, include });
  if (!dep) throw ApiError.notFound('Dependency');
  return dep;
}

async function loadVisible(user, id) {
  const dep = await load(id);
  const task = await tasks.loadTask(dep.main_task_id).catch(() => null);
  if (!task || !canViewTask(user, task)) throw ApiError.notFound('Dependency');
  return { dep, task };
}

const isAssigneeSide = (user, dep) =>
  dep.allocated_employee_id === user.id || managesTeam(user, dep.dependency_team_id) || isAdminRole(user.role);
const isRequesterSide = (user, dep, task) => dep.assigned_by === user.id || canEditTask(user, task) || isAdminRole(user.role);

/** Records a dependency note on the main task's update feed. */
function logOnTask(tx, user, dep, text) {
  return tx.task_updates.create({
    data: { task_id: dep.main_task_id, employee_id: user.id, update_text: text.slice(0, 10000), update_source: 'Manual', entry_type: 'System', work_date: asDate(businessDate()) },
  });
}

async function validateAllocation(employeeId, teamId) {
  const e = await prisma.employees.findUnique({
    where: { employee_id: employeeId },
    select: { employee_id: true, employee_name: true, team_id: true, account_status: true, deleted_at: true, teams_led: { select: { team_id: true } } },
  });
  if (!e || e.deleted_at || e.account_status !== 'Active') throw ApiError.badRequest('Allocated employee must be an active employee');
  if (teamId && e.team_id !== teamId && !e.teams_led.some((t) => t.team_id === teamId)) {
    throw ApiError.badRequest('Allocated employee is not a member or lead of the dependency team');
  }
  return e;
}

// ───────────────────────── create ─────────────────────────

async function create(user, taskId, body, ctx) {
  const task = await tasks.getVisibleTask(user, taskId);
  if (!canEditTask(user, task) && !tasks.isAssignee(user, task)) throw ApiError.forbidden('You cannot add dependencies to this task');
  if (tasks.CLOSED.includes(task.status)) throw ApiError.conflict('Cannot add a dependency to a closed task');

  let teamId = body.dependency_team_id;
  let employee = null;
  if (body.allocated_employee_id) {
    employee = await validateAllocation(body.allocated_employee_id, teamId);
    teamId = teamId || employee.team_id;
  }
  if (!teamId) throw ApiError.badRequest('dependency_team_id is required when the employee has no team');
  const team = await prisma.teams.findUnique({ where: { team_id: teamId }, select: { team_id: true, team_name: true, is_active: true } });
  if (!team || !team.is_active) throw ApiError.badRequest('Dependency team not found');

  const needsAcceptance = await requiresLeadAcceptance(teamId);
  const dep = await withActor(user, async (tx) => {
    // the task cannot be closed between this check and the insert
    await tasks.lockTask(tx, taskId);
    if (tasks.CLOSED.includes((await tasks.loadTask(taskId, tx)).status)) throw ApiError.conflict('Cannot add a dependency to a closed task');
    const d = await tx.task_dependencies.create({
      data: {
        main_task_id: taskId,
        dependency_team_id: teamId,
        // with lead acceptance on, the lead allocates (= accepts) later
        allocated_employee_id: needsAcceptance ? null : employee?.employee_id ?? null,
        dependency_description: body.dependency_description,
        reason: body.reason ?? null,
        assigned_by: user.id,
        due_date: body.due_date ?? null,
      },
      include,
    });
    // trg_dependency_assignment_notify has notified the employee + team lead.
    await logOnTask(
      tx,
      user,
      d,
      `Dependency raised on ${team.team_name}${employee && !needsAcceptance ? ` (${employee.employee_name})` : ''}: ${body.dependency_description}${body.reason ? ` (reason: ${body.reason})` : ''}` +
        (needsAcceptance ? ' – awaiting Team Lead acceptance' : '')
    );
    await audit.record(
      ctx,
      { action: 'DEPENDENCY_CREATE', entityType: 'task_dependency', entityId: d.dependency_id, after: { ...body, requires_lead_acceptance: needsAcceptance } },
      tx
    );
    return d;
  });
  return { ...decorate(dep), requires_lead_acceptance: needsAcceptance, suggested_employee_id: needsAcceptance ? employee?.employee_id : undefined };
}

// ───────────────────────── read ─────────────────────────

/** GET /dependencies?sort= */
const SORTS = {
  due_date: (order) => ({ due_date: { sort: order, nulls: 'last' } }),
  completed_at: (order) => ({ completed_at: { sort: order, nulls: 'last' } }),
  created_at: (order) => ({ created_at: order }),
  status: (order) => ({ status: order }),
  team: (order) => ({ dependency_team: { team_name: order } }),
  employee: (order) => ({ allocated_employee: { employee_name: order } }),
  task_number: (order) => ({ main_task: { task_number: order } }),
};

async function list(user, q) {
  const and = [{ main_task: { deleted_at: null } }];
  switch (q.scope) {
    case 'assigned':
      and.push({ allocated_employee_id: user.id });
      break;
    case 'requested':
      and.push({ assigned_by: user.id });
      break;
    case 'team': {
      const teams = hasFullVisibility(user) ? null : user.viewTeamIds || [];
      if (teams && !teams.length) throw ApiError.forbidden('You do not manage a team');
      if (q.team_id && teams && !teams.includes(q.team_id)) throw ApiError.forbidden('You do not manage this team');
      if (q.team_id) and.push({ dependency_team_id: q.team_id });
      else if (teams) and.push({ dependency_team_id: { in: teams } });
      break;
    }
    default: // all visible
      if (!hasFullVisibility(user)) {
        and.push({
          OR: [
            { allocated_employee_id: user.id },
            { assigned_by: user.id },
            { dependency_team_id: { in: user.viewTeamIds || [] } },
            { main_task: taskVisibilityWhere(user) },
          ],
        });
      }
      if (q.team_id) and.push({ dependency_team_id: q.team_id });
  }
  if (q.status) and.push({ status: { in: q.status } });
  if (q.open === 'true') and.push({ status: { in: OPEN } });
  if (q.awaiting_allocation === 'true') and.push({ allocated_employee_id: null, status: { in: OPEN } });
  if (q.department_id) and.push({ dependency_team: { department_id: q.department_id } });
  if (q.allocated_employee_id) and.push({ allocated_employee_id: q.allocated_employee_id });
  if (q.client_id) and.push({ main_task: { client_id: q.client_id } });
  if (q.project_id) and.push({ main_task: { project_id: q.project_id } });
  if (q.priority) and.push({ main_task: { priority: { in: q.priority } } });
  if (q.created_from || q.created_to) and.push({ created_at: tasks.dayRange(q.created_from, q.created_to) });
  if (q.overdue === 'true') and.push({ due_date: { lt: tasks.startOfToday() }, status: { in: OPEN } });

  const where = { AND: and };
  const [items, total] = await prisma.$transaction([
    prisma.task_dependencies.findMany({
      where,
      include,
      orderBy: [SORTS[q.sort](q.order), { created_at: 'desc' }, { dependency_id: 'asc' }],
      ...toPrisma(q),
    }),
    prisma.task_dependencies.count({ where }),
  ]);
  return envelope(items.map(decorate), total, q);
}

async function get(user, id) {
  return decorate((await loadVisible(user, id)).dep);
}

async function listForTask(user, taskId) {
  await tasks.getVisibleTask(user, taskId);
  const rows = await prisma.task_dependencies.findMany({ where: { main_task_id: taskId }, include, orderBy: { created_at: 'asc' } });
  return rows.map(decorate);
}

// ───────────────────────── allocation / acceptance ─────────────────────────

/** Team Lead accepts by allocating an employee (defaults to themselves). */
async function accept(user, id, body, ctx) {
  const { dep } = await loadVisible(user, id);
  if (!managesTeam(user, dep.dependency_team_id) && !isAdminRole(user.role)) throw ApiError.forbidden('Only the Team Lead can accept');
  if (!OPEN.includes(dep.status)) throw ApiError.conflict('Only open dependencies can be accepted');
  if (dep.allocated_employee_id && !body?.allocated_employee_id) throw ApiError.conflict('Already accepted');
  return allocate(user, dep, body?.allocated_employee_id || user.id, ctx, 'DEPENDENCY_ACCEPT');
}

async function allocate(user, dep, employeeId, ctx, action = 'DEPENDENCY_ALLOCATE') {
  const employee = await validateAllocation(employeeId, dep.dependency_team_id);
  return withActor(user, async (tx) => {
    const d = await tx.task_dependencies.update({
      where: { dependency_id: dep.dependency_id },
      data: {
        allocated_employee_id: employee.employee_id,
        ...(dep.allocated_employee_id && dep.allocated_employee_id !== employee.employee_id ? { status: 'Assigned', assigned_at: new Date(), acknowledged_at: null, acknowledged_by: null }
          : {}),
      },
      include,
    });
    // The insert trigger does not fire on update, so the API notifies here.
    await notifications.notify(
      {
        userIds: [employee.employee_id],
        event: EVENTS.DEPENDENCY_ASSIGNED,
        title: 'Task dependency assigned to you',
        message: `${user.name} allocated you the ${ref(dep)}: ${dep.dependency_description.slice(0, 300)}`,
        entityType: 'task_dependency',
        entityId: dep.dependency_id,
        exclude: [user.id],
      },
      tx
    );
    await notifications.notify(
      {
        userIds: [dep.assigned_by],
        event: EVENTS.DEPENDENCY_STATUS,
        title: `${dep.dependency_team.team_name} picked up your dependency`,
        message: `${employee.employee_name} will work on the ${ref(dep)}`,
        entityType: 'task_dependency',
        entityId: dep.dependency_id,
        exclude: [user.id, employee.employee_id],
      },
      tx
    );
    await logOnTask(tx, user, dep, `Dependency on ${dep.dependency_team.team_name} allocated to ${employee.employee_name}`);
    await audit.record(
      ctx,
      { action, entityType: 'task_dependency', entityId: dep.dependency_id, before: { allocated_employee_id: dep.allocated_employee_id }, after: { allocated_employee_id: employee.employee_id } },
      tx
    );
    return decorate(d);
  });
}

// ───────────────────────── status ─────────────────────────

async function syncTaskBlock(tx, dep, user, blockedNote) {
  const task = await tx.tasks.findUnique({ where: { task_id: dep.main_task_id }, select: { is_blocked: true, blocker_reason: true, status: true } });
  if (blockedNote !== undefined) {
    if (!task.is_blocked) {
      await tx.tasks.update({
        where: { task_id: dep.main_task_id },
        data: { is_blocked: true, blocker_reason: `${BLOCK_PREFIX} ${dep.dependency_team.team_name} – ${blockedNote}`.slice(0, 4000) },
      });
    }
    return;
  }
  // unblocking: clear only a dependency-raised block when no other dependency is blocked
  const stillBlocked = await tx.task_dependencies.count({
    where: { main_task_id: dep.main_task_id, status: 'Blocked', dependency_id: { not: dep.dependency_id } },
  });
  if (!stillBlocked && task.is_blocked && task.status !== 'Blocked' && task.blocker_reason?.startsWith(BLOCK_PREFIX)) {
    await tx.tasks.update({ where: { task_id: dep.main_task_id }, data: { is_blocked: false, blocker_reason: null } });
  }
}

async function changeStatus(user, id, { status, note }, ctx) {
  const { dep, task } = await loadVisible(user, id);
  if (!TRANSITIONS[dep.status].includes(status)) {
    throw ApiError.conflict(`Cannot move dependency from ${label(dep.status)} to ${label(status)}`, { allowed: TRANSITIONS[dep.status] });
  }
  const reopening = dep.status === 'Completed';
  if (status === 'Cancelled' || reopening) {
    if (!isRequesterSide(user, dep, task)) throw ApiError.forbidden('Only the requester or task owner can do this');
  } else if (ASSIGNEE_SIDE.has(status)) {
    if (!isAssigneeSide(user, dep)) throw ApiError.forbidden('Only the allocated employee or their Team Lead can do this');
    if (!dep.allocated_employee_id && status !== 'Acknowledged') {
      throw ApiError.conflict('The Team Lead must accept/allocate this dependency before work can start', undefined, 'LEAD_ACCEPTANCE_REQUIRED');
    }
  }
  if (status === 'Blocked' && !note) throw ApiError.badRequest('A note is required when blocking');

  const patch = { status };
  if (status === 'Acknowledged') Object.assign(patch, { acknowledged_at: new Date(), acknowledged_by: user.id });
  if (status === 'Completed' || status === 'Cancelled') patch.completed_at = new Date();
  if (reopening) patch.completed_at = null;

  const updated = await withActor(user, async (tx) => {
    const d = await tx.task_dependencies.update({ where: { dependency_id: id }, data: patch, include });
    await logOnTask(tx, user, dep, `Dependency on ${dep.dependency_team.team_name}: ${label(dep.status)} → ${label(status)}${note ? ` – ${note}` : ''}`);
    if (status === 'Blocked') await syncTaskBlock(tx, dep, user, note);
    else if (dep.status === 'Blocked') await syncTaskBlock(tx, dep, user);

    const lead = dep.dependency_team?.team_lead_employee_id;
    if (status === 'Completed') {
      // Do NOT close the main task – ask the owner to verify.
      await notifications.notify(
        {
          userIds: [dep.assigned_by, task.created_by, task.assigned_to],
          event: EVENTS.TASK_VERIFICATION,
          title: `Dependency completed – please verify ${task.task_number}`,
          message: `${user.name} completed the ${ref(dep)}${note ? `: ${note.slice(0, 300)}` : ''}. The main task stays open until its owner verifies and closes it.`,
          entityType: 'task',
          entityId: task.task_id,
          exclude: [user.id],
        },
        tx
      );
      await notifications.notify(
        {
          userIds: [lead],
          event: EVENTS.DEPENDENCY_STATUS,
          title: 'Team dependency completed',
          message: `${user.name} completed the ${ref(dep)}`,
          entityType: 'task_dependency',
          entityId: id,
          exclude: [user.id, dep.assigned_by, task.created_by],
        },
        tx
      );
    } else {
      const recipients =
        status === 'Cancelled' || reopening
          ? [dep.allocated_employee_id, lead]
          : status === 'Blocked'
            ? [dep.assigned_by, task.created_by, task.assigned_to, lead, await notifications.teamLeadId(task.team_id, tx)]
            : [dep.assigned_by, task.created_by];
      await notifications.notify(
        {
          userIds: recipients,
          event: status === 'Blocked' ? EVENTS.TASK_BLOCKED : EVENTS.DEPENDENCY_STATUS,
          title: `Dependency for ${task.task_number} is now ${label(status)}`,
          message: `${user.name} moved the ${ref(dep)} from ${label(dep.status)} to ${label(status)}${note ? `: ${note.slice(0, 300)}` : ''}`,
          entityType: 'task_dependency',
          entityId: id,
          exclude: [user.id],
        },
        tx
      );
    }
    await audit.record(
      ctx,
      { action: 'DEPENDENCY_STATUS', entityType: 'task_dependency', entityId: id, before: { status: dep.status }, after: { status, note } },
      tx
    );
    return d;
  });
  return decorate(updated);
}

// ───────────────────────── edit ─────────────────────────

async function update(user, id, body, ctx) {
  const { dep, task } = await loadVisible(user, id);
  if (!OPEN.includes(dep.status)) throw ApiError.conflict('Only open dependencies can be edited');
  const requester = isRequesterSide(user, dep, task);
  const teamLead = managesTeam(user, dep.dependency_team_id);
  if (!requester && !teamLead) throw ApiError.forbidden();

  const patch = {};
  if (body.dependency_description !== undefined) patch.dependency_description = body.dependency_description;
  if (body.reason !== undefined) patch.reason = body.reason;
  if (body.due_date !== undefined) patch.due_date = body.due_date;
  if (body.dependency_team_id && body.dependency_team_id !== dep.dependency_team_id) {
    if (!requester) throw ApiError.forbidden('Only the requester can move a dependency to another team');
    patch.dependency_team_id = body.dependency_team_id;
    patch.allocated_employee_id = null;
    patch.status = 'Assigned';
    patch.acknowledged_at = null;
    patch.acknowledged_by = null;
  }

  let result = dep;
  if (Object.keys(patch).length) {
    result = await withActor(user, async (tx) => {
      const d = await tx.task_dependencies.update({ where: { dependency_id: id }, data: patch, include });
      if (patch.dependency_team_id) {
        await notifications.notify(
          {
            userIds: [d.dependency_team.team_lead_employee_id],
            event: EVENTS.DEPENDENCY_ASSIGNED,
            title: 'Team dependency assigned',
            message: `${user.name} moved the ${ref(d)} to your team: ${d.dependency_description.slice(0, 300)}`,
            entityType: 'task_dependency',
            entityId: id,
            exclude: [user.id],
          },
          tx
        );
      }
      await audit.record(ctx, { action: 'DEPENDENCY_UPDATE', entityType: 'task_dependency', entityId: id, before: Object.fromEntries(Object.keys(patch).map((k) => [k, dep[k]])), after: patch }, tx);
      return d;
    });
  }
  if (body.allocated_employee_id && body.allocated_employee_id !== result.allocated_employee_id) {
    if (!teamLead && !requester) throw ApiError.forbidden();
    return allocate(user, await load(id), body.allocated_employee_id, ctx);
  }
  return decorate(result);
}

module.exports = { OPEN, TRANSITIONS, list, get, listForTask, create, accept, changeStatus, update, requiresLeadAcceptance };
