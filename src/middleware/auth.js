'use strict';

const jwt = require('jsonwebtoken');
const config = require('../config');
const prisma = require('../config/prisma');
const ApiError = require('../utils/ApiError');

async function loadAuthUser(userId) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      status: true,
      teamId: true,
      departmentId: true,
      passwordChangedAt: true,
      ledTeams: { select: { id: true } },
      headedDepartments: { select: { id: true, teams: { select: { id: true } } } },
    },
  });
  if (!user) return null;
  const managed = new Set(user.ledTeams.map((t) => t.id));
  for (const d of user.headedDepartments) d.teams.forEach((t) => managed.add(t.id));
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    status: user.status,
    teamId: user.teamId,
    departmentId: user.departmentId,
    passwordChangedAt: user.passwordChangedAt,
    managedTeamIds: [...managed],
    headedDepartmentIds: user.headedDepartments.map((d) => d.id),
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
    const code = err.name === 'TokenExpiredError' ? 'TOKEN_EXPIRED' : 'INVALID_TOKEN';
    return next(ApiError.unauthorized(code === 'TOKEN_EXPIRED' ? 'Access token expired' : 'Invalid token', code));
  }
  if (payload.typ !== 'access') return next(ApiError.unauthorized('Invalid token', 'INVALID_TOKEN'));

  const user = await loadAuthUser(payload.sub);
  if (!user || user.status !== 'ACTIVE') return next(ApiError.unauthorized('Account inactive or not found'));
  if (user.passwordChangedAt && payload.iat * 1000 < user.passwordChangedAt.getTime() - 1000) {
    return next(ApiError.unauthorized('Token no longer valid, please sign in again', 'INVALID_TOKEN'));
  }

  req.user = user;
  if (req.auditCtx) req.auditCtx.actorId = user.id;
  return next();
}

module.exports = { authenticate, loadAuthUser };
