'use strict';

const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const passwords = require('../../utils/password');
const jwt = require('jsonwebtoken');
const config = require('../../config');
const prisma = require('../../config/prisma');
const ApiError = require('../../utils/ApiError');
const audit = require('../../services/audit.service');
const { loadAuthUser } = require('../../middleware/auth');
const { ROLE_PERMISSIONS } = require('../../config/permissions');
const { modulesFor } = require('../../config/modules');
const { employeeDirectory } = require('../../utils/sanitize');
const { describeRoles } = require('../../config/roles');
const { taskCreateTeamIds } = require('../../utils/scope');

const sha256 = (s) => crypto.createHash('sha256').update(s).digest('hex');
const DUMMY_HASH = bcrypt.hashSync('dummy-password-for-timing', 10);

const hashPassword = (plain) => passwords.hash(plain, config.bcryptRounds);

function signAccessToken(employeeId, role) {
  return jwt.sign({ role, typ: 'access' }, config.jwt.accessSecret, {
    algorithm: 'HS256',
    subject: employeeId,
    expiresIn: config.jwt.accessTtl,
    issuer: config.jwt.issuer,
    audience: config.jwt.audience,
  });
}

async function issueRefreshToken(employeeId, ip, tx = prisma) {
  const raw = crypto.randomBytes(48).toString('base64url');
  const expires_at = new Date(Date.now() + config.jwt.refreshTtlDays * 86400000);
  const rec = await tx.refresh_tokens.create({
    data: { employee_id: employeeId, token_hash: sha256(raw), expires_at, created_ip: ip ? String(ip).slice(0, 64) : null },
  });
  return { raw, record: rec };
}

async function profile(employeeId) {
  const [employee, auth] = await Promise.all([
    prisma.employees.findUnique({ where: { employee_id: employeeId }, select: employeeDirectory }),
    loadAuthUser(employeeId),
  ]);
  return {
    employee,
    role: auth.role,
    managed_team_ids: auth.managedTeamIds,
    permissions: [...(ROLE_PERMISSIONS[auth.role] || []), ...auth.grants],
    ...describeRoles(employee.employee_roles),
    scrum_team_ids: auth.scrumTeamIds,
    viewable_team_ids: auth.viewTeamIds,
    task_create_team_ids: taskCreateTeamIds(auth),
    modules: await modulesFor(auth),
  };
}

async function login({ email, password }, ctx) {
  const emp = await prisma.employees.findUnique({
    where: { email },
    select: { employee_id: true, account_status: true, deleted_at: true, employee_credentials: true },
  });
  const cred = emp?.employee_credentials;
  if (cred?.locked_until && cred.locked_until > new Date()) {
    throw new ApiError(423, 'ACCOUNT_LOCKED', 'Too many failed attempts. Try again later.');
  }
  const ok = await passwords.compare(password, cred ? cred.password_hash : DUMMY_HASH);
  const active = emp && emp.account_status === 'Active' && !emp.deleted_at;
  if (!emp || !cred || !ok || !active) {
    if (cred && !ok) {
      const failed = cred.failed_login_count + 1;
      await prisma.employee_credentials.update({
        where: { employee_id: emp.employee_id },
        data: {
          failed_login_count: failed,
          locked_until: failed >= config.login.maxFailed ? new Date(Date.now() + config.login.lockMinutes * 60000) : null,
        },
      });
    }
    await audit.record(ctx, { action: 'LOGIN_FAILED', entityType: 'employee', entityId: emp?.employee_id, after: { email } });
    throw ApiError.unauthorized('Invalid email or password', 'INVALID_CREDENTIALS');
  }
  await prisma.employee_credentials.update({
    where: { employee_id: emp.employee_id },
    data: { last_login_at: new Date(), failed_login_count: 0, locked_until: null },
  });
  await audit.record({ ...ctx, actorId: emp.employee_id }, { action: 'LOGIN', entityType: 'employee', entityId: emp.employee_id });

  const p = await profile(emp.employee_id);
  const { raw, record } = await issueRefreshToken(emp.employee_id, ctx.ip);
  return {
    accessToken: signAccessToken(emp.employee_id, p.role),
    refreshToken: raw,
    tokenType: 'Bearer',
    expiresIn: config.jwt.accessTtl,
    refreshTokenExpiresAt: record.expires_at,
    ...p,
  };
}

/** Rotates the refresh token; re-use of a revoked token revokes every session of that employee. */
async function refresh({ refreshToken }, ctx) {
  const rec = await prisma.refresh_tokens.findUnique({ where: { token_hash: sha256(refreshToken) } });
  if (!rec) throw ApiError.unauthorized('Invalid refresh token', 'INVALID_TOKEN');
  if (rec.revoked_at) {
    await prisma.refresh_tokens.updateMany({ where: { employee_id: rec.employee_id, revoked_at: null }, data: { revoked_at: new Date() } });
    await audit.record({ ...ctx, actorId: rec.employee_id }, { action: 'REFRESH_TOKEN_REUSE', entityType: 'employee', entityId: rec.employee_id });
    throw ApiError.unauthorized('Refresh token reuse detected; all sessions revoked', 'TOKEN_REUSED');
  }
  if (rec.expires_at < new Date()) throw ApiError.unauthorized('Refresh token expired', 'TOKEN_EXPIRED');
  const auth = await loadAuthUser(rec.employee_id);
  if (!auth || !auth.active) throw ApiError.unauthorized('Account inactive');

  return prisma.$transaction(async (tx) => {
    const { raw, record } = await issueRefreshToken(rec.employee_id, ctx.ip, tx);
    const upd = await tx.refresh_tokens.updateMany({
      where: { token_id: rec.token_id, revoked_at: null },
      data: { revoked_at: new Date(), replaced_by: record.token_id },
    });
    if (upd.count !== 1) throw ApiError.unauthorized('Refresh token already used', 'TOKEN_REUSED');
    return {
      accessToken: signAccessToken(rec.employee_id, auth.role),
      refreshToken: raw,
      tokenType: 'Bearer',
      expiresIn: config.jwt.accessTtl,
      refreshTokenExpiresAt: record.expires_at,
    };
  });
}

async function logout(employeeId, refreshToken, ctx) {
  await prisma.refresh_tokens.updateMany({
    where: { employee_id: employeeId, revoked_at: null, ...(refreshToken ? { token_hash: sha256(refreshToken) } : {}) },
    data: { revoked_at: new Date() },
  });
  await audit.record(ctx, { action: 'LOGOUT', entityType: 'employee', entityId: employeeId });
}

/** Sets (or replaces) an employee's password and revokes their sessions. */
async function setPassword(employeeId, newPassword, tx = prisma) {
  const password_hash = await hashPassword(newPassword);
  await tx.employee_credentials.upsert({
    where: { employee_id: employeeId },
    update: { password_hash, password_changed_at: new Date(), failed_login_count: 0, locked_until: null },
    create: { employee_id: employeeId, password_hash },
  });
  await tx.refresh_tokens.updateMany({ where: { employee_id: employeeId, revoked_at: null }, data: { revoked_at: new Date() } });
}

async function changePassword(employeeId, { currentPassword, newPassword }, ctx) {
  const cred = await prisma.employee_credentials.findUnique({ where: { employee_id: employeeId } });
  if (!cred || !(await passwords.compare(currentPassword, cred.password_hash))) {
    throw ApiError.unauthorized('Current password is incorrect', 'INVALID_CREDENTIALS');
  }
  await setPassword(employeeId, newPassword);
  await audit.record(ctx, { action: 'PASSWORD_CHANGE', entityType: 'employee', entityId: employeeId });
}

module.exports = { login, refresh, logout, me: profile, changePassword, setPassword, hashPassword, signAccessToken, sha256 };
