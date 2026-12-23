'use strict';

const ApiError = require('../utils/ApiError');
const { hasPermission, atLeast } = require('../config/permissions');

/** Require every listed permission. */
function requirePermission(...permissions) {
  return (req, res, next) => {
    if (!req.user) return next(ApiError.unauthorized());
    const ok = permissions.every((p) => hasPermission(req.user.role, p));
    return ok ? next() : next(ApiError.forbidden());
  };
}

/** Require at least one of the listed permissions. */
function requireAnyPermission(...permissions) {
  return (req, res, next) => {
    if (!req.user) return next(ApiError.unauthorized());
    return permissions.some((p) => hasPermission(req.user.role, p)) ? next() : next(ApiError.forbidden());
  };
}

/** Require one of the given roles exactly. */
function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) return next(ApiError.unauthorized());
    return roles.includes(req.user.role) ? next() : next(ApiError.forbidden());
  };
}

/** Require role rank >= minRole (EMPLOYEE < SCRUM_MASTER < TEAM_LEAD < DEPARTMENT_HEAD < MANAGEMENT < ADMIN). */
function requireMinRole(minRole) {
  return (req, res, next) => {
    if (!req.user) return next(ApiError.unauthorized());
    return atLeast(req.user.role, minRole) ? next() : next(ApiError.forbidden());
  };
}

module.exports = { requirePermission, requireAnyPermission, requireRole, requireMinRole };
