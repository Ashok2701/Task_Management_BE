'use strict';

const jwt = require('jsonwebtoken');
const config = require('../config');
const prisma = require('../config/prisma');
const ApiError = require('../utils/ApiError');
const settings = require('../services/settings.service');
const { PERMISSIONS: P } = require('../config/permissions');
const { effectiveRole, mapRoleName } = require('../config/roles');

/**
 * Loads the employee behind a token and derives:
 *  role            – effective API role (employee_roles → roles.role_name, plus team leadership)
 *  managedTeamIds  – teams led (teams.team_lead_employee_id) and, for Department Heads,
 *                    every team in their department. Managing a team allows changing its work.
 *  scrumTeamIds    – teams a Scrum Master may see (scrum_master_teams), view-only
 *  viewTeamIds     – managedTeamIds + scrumTeamIds
 *  grants          – permissions given to this person on top of the role (setting reminders.administrators)
 */
async function loadAuthUser(employeeId) {
  const e = await prisma.employees.findUnique({
    where: { employee_id: employeeId },
    select: {
      employee_id: true,
      employee_name: true,
      email: true,
      account_status: true,
      deleted_at: true,
      team_id: true,
      department_id: true,
      employee_credentials: { select: { password_changed_at: true } },
      employee_roles: { select: { role: { select: { role_name: true } } } },
      scrum_teams: { select: { team_id: true } },
      teams_led: { where: { is_active: true }, select: { team_id: true } },
    },
  });
  if (!e) return null;
  const roleNames = e.employee_roles.map((r) => r.role.role_name);
  const role = effectiveRole(roleNames, { leadsATeam: e.teams_led.length > 0 });
  const managed = new Set(e.teams_led.map((t) => t.team_id));
  if (role === 'DEPARTMENT_HEAD' && e.department_id) {
    const deptTeams = await prisma.teams.findMany({ where: { department_id: e.department_id }, select: { team_id: true } });
    deptTeams.forEach((t) => managed.add(t.team_id));
  }
  const scrumTeamIds = roleNames.some((n) => mapRoleName(n) === 'SCRUM_MASTER') ? e.scrum_teams.map((t) => t.team_id) : [];
  const configuresReminders = role === 'ADMIN' && (await settings.get('reminders.administrators')).includes(e.employee_id);
  return {
    id: e.employee_id,
    name: e.employee_name,
    email: e.email,
    role,
    roleNames,
    grants: configuresReminders ? [P.REMINDER_CONFIGURE] : [],
    active: e.account_status === 'Active' && !e.deleted_at,
    teamId: e.team_id,
    departmentId: e.department_id,
    passwordChangedAt: e.employee_credentials?.password_changed_at || null,
    managedTeamIds: [...managed],
    scrumTeamIds,
    viewTeamIds: [...new Set([...managed, ...scrumTeamIds])],
  };
}

/** Requires a valid `Authorization: Bearer <access token>` header. */
async function authenticate(req, res, next) {
  const header = req.get('authorization') || '';
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) return next(ApiError.unauthorized());

  let payload;
  try {
    payload = jwt.verify(token, config.jwt.accessSecret, {
      algorithms: ['HS256'],
      issuer: config.jwt.issuer,
      audience: config.jwt.audience,
    });
  } catch (err) {
    const expired = err.name === 'TokenExpiredError';
    return next(ApiError.unauthorized(expired ? 'Access token expired' : 'Invalid token', expired ? 'TOKEN_EXPIRED' : 'INVALID_TOKEN'));
  }
  if (payload.typ !== 'access') return next(ApiError.unauthorized('Invalid token', 'INVALID_TOKEN'));

  const user = await loadAuthUser(payload.sub);
  if (!user || !user.active) return next(ApiError.unauthorized('Account inactive or not found'));
  if (user.passwordChangedAt && payload.iat * 1000 < user.passwordChangedAt.getTime() - 1000) {
    return next(ApiError.unauthorized('Token no longer valid, please sign in again', 'INVALID_TOKEN'));
  }

  req.user = user;
  if (req.auditCtx) req.auditCtx.actorId = user.id;
  return next();
}

module.exports = { authenticate, loadAuthUser };
