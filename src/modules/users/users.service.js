'use strict';

const prisma = require('../../config/prisma');
const ApiError = require('../../utils/ApiError');
const audit = require('../../services/audit.service');
const auth = require('../auth/auth.service');
const { toPrisma, envelope } = require('../../utils/pagination');
const { employeeDirectory } = require('../../utils/sanitize');
const { hasPermission, PERMISSIONS: P, ROLE_RANK } = require('../../config/permissions');
const { effectiveRole, primaryRole, describeRoles, reportsDailyByDefault } = require('../../config/roles');

/**
 * Only a Super Admin may grant Admin/Super Admin, or touch an account that holds one.
 * Stops an Admin from promoting themselves (or a friend) to full access.
 */
const PRIVILEGED_RANK = ROLE_RANK.ADMIN;
const isSuper = (actor) => actor.role === 'SUPER_ADMIN';

async function assertGrantable(actor, roleIds = []) {
  if (isSuper(actor) || !roleIds.length) return;
  const rows = await prisma.roles.findMany({ where: { role_id: { in: roleIds } }, select: { role_name: true } });
  const blocked = rows.filter((r) => ROLE_RANK[effectiveRole([r.role_name])] >= PRIVILEGED_RANK).map((r) => r.role_name);
  if (blocked.length) throw ApiError.forbidden(`Only a Super Admin can grant: ${blocked.join(', ')}`);
}

async function assertManageable(actor, id) {
  if (isSuper(actor) || actor.id === id) return;
  const roles = await prisma.employee_roles.findMany({ where: { employee_id: id }, select: { role: { select: { role_name: true } } } });
  if (ROLE_RANK[effectiveRole(roles.map((x) => x.role.role_name))] >= PRIVILEGED_RANK) {
    throw ApiError.forbidden('Only a Super Admin can change an Admin account');
  }
}

/** Daily work reporting: what applies, and whether that comes from the role or was set for this person. */
function dailyReporting(value, apiRole) {
  const byRole = reportsDailyByDefault(apiRole);
  return { daily_reporting_required: value ?? byRole, daily_reporting: { setting: value, role_default: byRole, source: value === null ? 'role' : 'employee' } };
}

const withRole = (e) => {
  if (!e) return e;
  const apiRole = effectiveRole(e.employee_roles.map((r) => r.role.role_name));
  return { ...e, api_role: apiRole, ...describeRoles(e.employee_roles), ...dailyReporting(e.daily_reporting_required, apiRole) };
};

/** Management may edit employees, but only an Administrator or Super Admin decides who has to report. */
function assertDailyReporting(actor, data) {
  if (data.daily_reporting_required !== undefined && !hasPermission(actor.role, P.DAILY_REPORTING_MANAGE)) {
    throw ApiError.forbidden('Only an Administrator can change whether daily work reporting is required');
  }
}

const isSuperAdmin = (employeeRoles) => employeeRoles.some((r) => effectiveRole([r.role.role_name]) === 'SUPER_ADMIN');

/**
 * Somebody must always be able to act as Super Admin. Call inside the transaction, after a change
 * that took this away from somebody. The lock lets two such changes wait for each other, so two Super Admins cannot remove one another.
 */
async function assertSuperAdminLeft(tx) {
  const holders = await tx.employee_roles.findMany({
    where: { employee: { account_status: 'Active', deleted_at: null, employee_credentials: { isNot: null } } },
    select: { role: { select: { role_name: true } } },
  });
  if (!isSuperAdmin(holders)) throw ApiError.conflict('At least one active Super Admin with a login must remain', undefined, 'LAST_SUPER_ADMIN');
}
const lockSuperAdmins = (tx) => tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('tema_nexus.super_admins'))`;
const rolesOf = (tx, id) => tx.employee_roles.findMany({ where: { employee_id: id }, select: { role: { select: { role_name: true } } } });

async function list(actor, q) {
  const isAdmin = hasPermission(actor.role, P.USER_DEACTIVATE);
  const where = { deleted_at: null, account_status: isAdmin ? q.account_status : 'Active' };
  if (q.team_id) where.team_id = q.team_id;
  if (q.department_id) where.department_id = q.department_id;
  if (q.q) {
    where.OR = [
      { employee_name: { contains: q.q, mode: 'insensitive' } },
      { email: { contains: q.q, mode: 'insensitive' } },
      { employee_code: { contains: q.q, mode: 'insensitive' } },
    ];
  }
  const [items, total] = await prisma.$transaction([
    prisma.employees.findMany({ where, select: employeeDirectory, orderBy: { employee_name: 'asc' }, ...toPrisma(q) }),
    prisma.employees.count({ where }),
  ]);
  return envelope(items.map(withRole), total, q);
}

async function get(actor, id) {
  const e = await prisma.employees.findUnique({
    where: { employee_id: id },
    select: {
      ...employeeDirectory,
      deleted_at: true,
      teams_led: { select: { team_id: true, team_name: true } },
      employee_credentials: { select: { last_login_at: true } },
    },
  });
  const isAdmin = hasPermission(actor.role, P.USER_DEACTIVATE);
  if (!e || (e.deleted_at && !isAdmin) || (e.account_status !== 'Active' && !isAdmin)) throw ApiError.notFound('Employee');
  const { employee_credentials: cred, ...rest } = e;
  return { ...withRole(rest), has_login: !!cred, last_login_at: actor.id === id || isAdmin ? cred?.last_login_at || null : undefined };
}

async function create(actor, body, ctx) {
  const { role_ids = [], primary_role_id: primaryId, password, ...data } = body;
  if (primaryId && !role_ids.includes(primaryId)) throw ApiError.badRequest('primary_role_id must be one of role_ids');
  await assertGrantable(actor, role_ids);
  assertDailyReporting(actor, data);
  const emp = await prisma.$transaction(async (tx) => {
    const e = await tx.employees.create({ data });
    if (role_ids.length) {
      await tx.employee_roles.createMany({
        data: role_ids.map((role_id) => ({ employee_id: e.employee_id, role_id, assigned_by: ctx.actorId, is_primary: role_id === primaryId })),
      });
    }
    if (password) await auth.setPassword(e.employee_id, password, tx);
    await audit.record(ctx, { action: 'EMPLOYEE_CREATE', entityType: 'employee', entityId: e.employee_id, after: { ...data, role_ids } }, tx);
    return e;
  });
  return get({ role: 'ADMIN', id: ctx.actorId }, emp.employee_id);
}

const SELF_EDITABLE = new Set(['employee_name']);

async function update(actor, id, data, ctx) {
  const before = await prisma.employees.findUnique({ where: { employee_id: id } });
  if (!before || before.deleted_at) throw ApiError.notFound('Employee');
  if (!hasPermission(actor.role, P.USER_UPDATE)) {
    if (actor.id !== id) throw ApiError.forbidden();
    const illegal = Object.keys(data).filter((k) => !SELF_EDITABLE.has(k));
    if (illegal.length) throw ApiError.forbidden(`You cannot change: ${illegal.join(', ')}`);
  }
  assertDailyReporting(actor, data);
  if (actor.id !== id) await assertManageable(actor, id);
  if (data.account_status && actor.id === id) throw ApiError.badRequest('You cannot change your own account status');
  const deactivates = data.account_status && data.account_status !== 'Active';
  await prisma.$transaction(async (tx) => {
    if (deactivates) await lockSuperAdmins(tx);
    const e = await tx.employees.update({ where: { employee_id: id }, data });
    if (deactivates) {
      if (isSuperAdmin(await rolesOf(tx, id))) await assertSuperAdminLeft(tx);
      await tx.refresh_tokens.updateMany({ where: { employee_id: id, revoked_at: null }, data: { revoked_at: new Date() } });
    }
    await audit.record(ctx, { action: 'EMPLOYEE_UPDATE', entityType: 'employee', entityId: id, before, after: e }, tx);
  });
  return get(actor, id);
}

/**
 * Changes roles without losing any by accident. role_ids are the roles the employee should have:
 * they are added, and the primary role is replaced when it is not among them. Any other role the
 * employee holds stays, and is only taken away when it is named in remove_role_ids. With empty
 * role_ids nothing replaces the primary role, so it stays too. Nobody is left without a role.
 */
async function setRoles(actor, id, { role_ids: ids, primary_role_id: primaryId, remove_role_ids: remove = [] }, ctx) {
  const wanted = [...new Set(ids)];
  if (actor.id === id) throw ApiError.badRequest('You cannot change your own roles');
  if (wanted.some((r) => remove.includes(r))) throw ApiError.badRequest('A role cannot be in both role_ids and remove_role_ids');
  await assertManageable(actor, id);
  await assertGrantable(actor, wanted);
  if ((await prisma.roles.count({ where: { role_id: { in: wanted } } })) !== wanted.length) throw ApiError.badRequest('Role not found');

  const kept = await prisma.$transaction(async (tx) => {
    await lockSuperAdmins(tx);
    // one change per employee at a time
    const [locked] = await tx.$queryRaw`SELECT employee_id FROM tema_nexus.employees WHERE employee_id = ${id}::uuid AND deleted_at IS NULL FOR UPDATE`;
    if (!locked) throw ApiError.notFound('Employee');
    const read = () => tx.employee_roles.findMany({ where: { employee_id: id }, select: { role_id: true, is_primary: true, role: { select: { role_id: true, role_name: true } } } });
    const before = await read();
    const oldPrimary = primaryRole(before);
    const gone = before.filter((r) => remove.includes(r.role_id) || (wanted.length && r === oldPrimary && !wanted.includes(r.role_id)));
    const extra = before.filter((r) => !wanted.includes(r.role_id) && !gone.includes(r)); // secondary roles nobody asked to remove

    await tx.employee_roles.deleteMany({ where: { employee_id: id, role_id: { in: gone.map((r) => r.role_id) } } });
    await tx.employee_roles.createMany({ data: wanted.map((role_id) => ({ employee_id: id, role_id, assigned_by: actor.id })), skipDuplicates: true });

    const now = await read();
    if (!now.length) throw new ApiError(400, 'ROLE_REQUIRED', 'An employee must keep at least one role');
    if (isSuperAdmin(before) && !isSuperAdmin(now)) await assertSuperAdminLeft(tx);
    // the teams of a Scrum Master go with the role, so they do not come back unnoticed with it later
    const isScrumMaster = (rows) => rows.some((r) => effectiveRole([r.role.role_name]) === 'SCRUM_MASTER');
    const scrumTeamsRemoved = isScrumMaster(before) && !isScrumMaster(now)
      ? await tx.scrum_master_teams.findMany({ where: { employee_id: id }, select: { team: { select: { team_id: true, team_name: true } } } })
      : [];
    if (scrumTeamsRemoved.length) await tx.scrum_master_teams.deleteMany({ where: { employee_id: id } });
    if (primaryId && !now.some((r) => r.role_id === primaryId)) throw ApiError.badRequest('primary_role_id must be one of the roles the employee has');
    const primary = primaryId
      || now.find((r) => r.is_primary)?.role_id
      || primaryRole(now.filter((r) => wanted.includes(r.role_id)))?.role_id
      || primaryRole(now)?.role_id;
    if (primary) {
      await tx.employee_roles.updateMany({ where: { employee_id: id, is_primary: true, role_id: { not: primary } }, data: { is_primary: false } });
      await tx.employee_roles.updateMany({ where: { employee_id: id, role_id: primary }, data: { is_primary: true } });
    }

    const names = (rows) => rows.map((r) => r.role.role_name).sort();
    await audit.record(ctx, {
      action: 'EMPLOYEE_ROLE_CHANGE',
      entityType: 'employee',
      entityId: id,
      before: { roles: names(before), primary_role: oldPrimary?.role.role_name || null },
      after: { roles: names(now), primary_role: now.find((r) => r.role_id === primary)?.role.role_name || null, removed: names(gone), kept: names(extra), ...(scrumTeamsRemoved.length && { scrum_teams_removed: scrumTeamsRemoved.map((t) => t.team.team_name).sort() }) },
    }, tx);
    return extra.map((r) => r.role);
  });
  return { ...(await get(actor, id)), kept_roles: kept };
}

/** Teams a Scrum Master may see. They only take effect while the employee holds the Scrum Master role. */
async function scrumTeams(id) {
  const e = await prisma.employees.findFirst({
    where: { employee_id: id, deleted_at: null },
    select: {
      employee_roles: { select: { role: { select: { role_name: true } } } },
      scrum_teams: { select: { team: { select: { team_id: true, team_name: true } } }, orderBy: { team: { team_name: 'asc' } } },
    },
  });
  if (!e) throw ApiError.notFound('Employee');
  return {
    employee_id: id,
    has_scrum_master_role: e.employee_roles.some((r) => effectiveRole([r.role.role_name]) === 'SCRUM_MASTER'),
    teams: e.scrum_teams.map((t) => t.team),
  };
}

async function setScrumTeams(actor, id, teamIds, ctx) {
  if (actor.id === id) throw ApiError.badRequest('You cannot change your own access');
  await assertManageable(actor, id);
  const before = await scrumTeams(id);
  const ids = [...new Set(teamIds)];
  if ((await prisma.teams.count({ where: { team_id: { in: ids } } })) !== ids.length) throw ApiError.badRequest('Team not found');
  await prisma.$transaction([
    prisma.scrum_master_teams.deleteMany({ where: { employee_id: id, team_id: { notIn: ids } } }),
    prisma.scrum_master_teams.createMany({ data: ids.map((team_id) => ({ employee_id: id, team_id, assigned_by: actor.id })), skipDuplicates: true }),
  ]);
  const after = await scrumTeams(id);
  await audit.record(ctx, { action: 'SCRUM_TEAMS_CHANGE', entityType: 'employee', entityId: id, before: { teams: before.teams.map((t) => t.team_name) }, after: { teams: after.teams.map((t) => t.team_name) } });
  return after;
}

async function setPassword(actor, id, newPassword, ctx) {
  await assertManageable(actor, id);
  const e = await prisma.employees.findUnique({ where: { employee_id: id }, select: { employee_id: true } });
  if (!e) throw ApiError.notFound('Employee');
  await auth.setPassword(id, newPassword);
  await audit.record(ctx, { action: 'EMPLOYEE_PASSWORD_SET', entityType: 'employee', entityId: id });
}

async function remove(actor, id, ctx) {
  if (actor.id === id) throw ApiError.badRequest('You cannot delete yourself');
  await assertManageable(actor, id);
  await prisma.$transaction(async (tx) => {
    await lockSuperAdmins(tx);
    await tx.employees.update({ where: { employee_id: id }, data: { deleted_at: new Date(), account_status: 'Inactive' } });
    await tx.refresh_tokens.updateMany({ where: { employee_id: id, revoked_at: null }, data: { revoked_at: new Date() } });
    if (isSuperAdmin(await rolesOf(tx, id))) await assertSuperAdminLeft(tx);
  });
  await audit.record(ctx, { action: 'EMPLOYEE_DELETE', entityType: 'employee', entityId: id });
}

const listRoles = () => prisma.roles.findMany({ orderBy: { role_name: 'asc' } }).then((rows) =>
  rows.map((r) => ({ ...r, api_role: effectiveRole([r.role_name]) })));

module.exports = { list, get, create, update, setRoles, scrumTeams, setScrumTeams, setPassword, remove, listRoles };
