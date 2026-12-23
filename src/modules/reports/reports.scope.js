'use strict';

const { Prisma } = require('@prisma/client');
const ApiError = require('../../utils/ApiError');
const { hasPermission, PERMISSIONS: P } = require('../../config/permissions');

/** Teams a user may report on (null = all teams). Includes the teams given to a Scrum Master. */
function reportableTeams(user, teamId) {
  if (hasPermission(user.role, P.REPORT_ORG)) return teamId ? [teamId] : null;
  const teams = user.viewTeamIds || [];
  if (!hasPermission(user.role, P.REPORT_TEAM) || !teams.length) {
    throw ApiError.forbidden(user.role === 'SCRUM_MASTER' ? 'No teams have been given to you yet' : 'You do not manage a team');
  }
  if (teamId) {
    if (!teams.includes(teamId)) throw ApiError.forbidden('You do not manage this team');
    return [teamId];
  }
  return teams;
}

const uuidList = (ids) => Prisma.join(ids.map((id) => Prisma.sql`${id}::uuid`));

module.exports = { reportableTeams, uuidList };
