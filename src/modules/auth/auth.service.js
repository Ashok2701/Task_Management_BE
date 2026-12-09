'use strict';

const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const config = require('../../config');
const prisma = require('../../config/prisma');
const ApiError = require('../../utils/ApiError');
const audit = require('../../services/audit.service');
const { publicUser } = require('../../utils/sanitize');
const { ROLE_PERMISSIONS } = require('../../config/permissions');

const sha256 = (s) => crypto.createHash('sha256').update(s).digest('hex');

// Constant-time-ish dummy hash so unknown emails cost the same as wrong passwords
const DUMMY_HASH = bcrypt.hashSync('dummy-password-for-timing', 10);

async function hashPassword(plain) {
  return bcrypt.hash(plain, config.bcryptRounds);
}

function signAccessToken(user) {
  return jwt.sign({ role: user.role, typ: 'access' }, config.jwt.accessSecret, {
    algorithm: 'HS256',
    subject: user.id,
    expiresIn: config.jwt.accessTtl,
    issuer: config.jwt.issuer,
    audience: config.jwt.audience,
  });
}

async function issueRefreshToken(userId, ip, tx = prisma) {
  const raw = crypto.randomBytes(48).toString('base64url');
  const expiresAt = new Date(Date.now() + config.jwt.refreshTtlDays * 24 * 3600 * 1000);
  const rec = await tx.refreshToken.create({
    data: { userId, tokenHash: sha256(raw), expiresAt, createdIp: ip || null },
  });
  return { raw, record: rec };
}

async function buildSession(user, ip) {
  const accessToken = signAccessToken(user);
  const { raw, record } = await issueRefreshToken(user.id, ip);
  return {
    accessToken,
    refreshToken: raw,
    tokenType: 'Bearer',
    expiresIn: config.jwt.accessTtl,
    refreshTokenExpiresAt: record.expiresAt,
    user: publicUser(user),
    permissions: [...(ROLE_PERMISSIONS[user.role] || [])],
  };
}

async function login({ email, password }, ctx) {
  const user = await prisma.user.findUnique({ where: { email } });
  const ok = await bcrypt.compare(password, user ? user.passwordHash : DUMMY_HASH);
  if (!user || !ok || user.status !== 'ACTIVE') {
    await audit.record(ctx, { action: 'LOGIN_FAILED', entityType: 'USER', entityId: user?.id, after: { email } });
    throw ApiError.unauthorized('Invalid email or password', 'INVALID_CREDENTIALS');
  }
  await prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
  await audit.record({ ...ctx, actorId: user.id }, { action: 'LOGIN', entityType: 'USER', entityId: user.id });
  return buildSession(user, ctx.ip);
}

/** Rotates the refresh token. Re-use of a revoked token revokes the whole family (all user sessions). */
async function refresh({ refreshToken }, ctx) {
  const rec = await prisma.refreshToken.findUnique({
    where: { tokenHash: sha256(refreshToken) },
    include: { user: true },
  });
  if (!rec) throw ApiError.unauthorized('Invalid refresh token', 'INVALID_TOKEN');

  if (rec.revokedAt) {
    await prisma.refreshToken.updateMany({
      where: { userId: rec.userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    await audit.record(
      { ...ctx, actorId: rec.userId },
      { action: 'REFRESH_TOKEN_REUSE', entityType: 'USER', entityId: rec.userId }
    );
    throw ApiError.unauthorized('Refresh token reuse detected; all sessions revoked', 'TOKEN_REUSED');
  }
  if (rec.expiresAt < new Date()) throw ApiError.unauthorized('Refresh token expired', 'TOKEN_EXPIRED');
  if (rec.user.status !== 'ACTIVE') throw ApiError.unauthorized('Account inactive');

  return prisma.$transaction(async (tx) => {
    const { raw, record } = await issueRefreshToken(rec.userId, ctx.ip, tx);
    const upd = await tx.refreshToken.updateMany({
      where: { id: rec.id, revokedAt: null },
      data: { revokedAt: new Date(), replacedBy: record.id },
    });
    if (upd.count !== 1) throw ApiError.unauthorized('Refresh token already used', 'TOKEN_REUSED');
    return {
      accessToken: signAccessToken(rec.user),
      refreshToken: raw,
      tokenType: 'Bearer',
      expiresIn: config.jwt.accessTtl,
      refreshTokenExpiresAt: record.expiresAt,
    };
  });
}

async function logout(userId, refreshToken, ctx) {
  if (refreshToken) {
    await prisma.refreshToken.updateMany({
      where: { tokenHash: sha256(refreshToken), userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  } else {
    await prisma.refreshToken.updateMany({ where: { userId, revokedAt: null }, data: { revokedAt: new Date() } });
  }
  await audit.record(ctx, { action: 'LOGOUT', entityType: 'USER', entityId: userId });
}

async function me(userId) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      team: { select: { id: true, name: true, code: true } },
      department: { select: { id: true, name: true, code: true } },
      ledTeams: { select: { id: true, name: true } },
      headedDepartments: { select: { id: true, name: true } },
    },
  });
  if (!user) throw ApiError.notFound('User');
  return { user: publicUser(user), permissions: [...(ROLE_PERMISSIONS[user.role] || [])] };
}

async function changePassword(userId, { currentPassword, newPassword }, ctx) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user || !(await bcrypt.compare(currentPassword, user.passwordHash))) {
    throw ApiError.unauthorized('Current password is incorrect', 'INVALID_CREDENTIALS');
  }
  await prisma.$transaction([
    prisma.user.update({
      where: { id: userId },
      data: { passwordHash: await hashPassword(newPassword), passwordChangedAt: new Date() },
    }),
    prisma.refreshToken.updateMany({ where: { userId, revokedAt: null }, data: { revokedAt: new Date() } }),
  ]);
  await audit.record(ctx, { action: 'PASSWORD_CHANGE', entityType: 'USER', entityId: userId });
}

module.exports = { login, refresh, logout, me, changePassword, hashPassword, signAccessToken, sha256 };
