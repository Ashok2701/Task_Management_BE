'use strict';

/**
 * Maps rows of tema_nexus.roles (free-text role_name) onto the seven API roles.
 * An employee may hold several roles; the highest one wins.
 * Being the team_lead_employee_id of a team always grants at least TEAM_LEAD.
 *
 * Matching ignores case, spaces and punctuation, so "Team Lead", "team-lead"
 * and "TEAM_LEAD" are equivalent. Extend ALIASES if your role names differ.
 */
const { ROLE_RANK } = require('./permissions');

const ALIASES = {
  EMPLOYEE: ['employee', 'staff', 'member', 'user', 'developer', 'consultant'],
  SCRUM_MASTER: ['scrummaster'],
  TEAM_LEAD: ['teamlead', 'lead', 'tl', 'teamleader'],
  DEPARTMENT_HEAD: ['departmenthead', 'depthead', 'hod', 'headofdepartment', 'departmentmanager'],
  MANAGEMENT: ['management', 'manager', 'projectmanager', 'pm', 'director', 'executive', 'leadership', 'ceo', 'coo', 'cto'],
  // "Administrator" is the limited admin since db/009_roles_and_teams.sql; full access is "SuperAdmin"
  ADMIN: ['admin', 'administrator', 'pmo', 'adminpmo'],
  SUPER_ADMIN: ['superadmin', 'systemadmin', 'sysadmin'],
};

const LOOKUP = new Map();
for (const [role, names] of Object.entries(ALIASES)) for (const n of names) LOOKUP.set(n, role);

const norm = (s) => String(s || '').toLowerCase().replace(/[^a-z]/g, '');

function mapRoleName(roleName) {
  return LOOKUP.get(norm(roleName)) || null;
}

/** Highest API role from a list of role_name strings. */
function effectiveRole(roleNames = [], { leadsATeam = false } = {}) {
  let best = 'EMPLOYEE';
  for (const n of roleNames) {
    const r = mapRoleName(n);
    if (r && ROLE_RANK[r] > ROLE_RANK[best]) best = r;
  }
  if (leadsATeam && ROLE_RANK[best] < ROLE_RANK.TEAM_LEAD) best = 'TEAM_LEAD';
  return best;
}

/**
 * The primary role among employee_roles rows ({ is_primary, role }): the one marked as such, else the
 * highest. It is a label for people; access always follows effectiveRole() over all roles.
 */
const rankOf = (r) => ROLE_RANK[mapRoleName(r.role.role_name)] || 0;
const primaryRole = (rows) => rows.find((r) => r.is_primary) || [...rows].sort((a, b) => rankOf(b) - rankOf(a))[0] || null;

/** What the API returns about an employee's roles. */
function describeRoles(rows) {
  const primary = primaryRole(rows);
  return {
    roles: [...rows].sort((a, b) => (b === primary) - (a === primary) || rankOf(b) - rankOf(a)).map((r) => ({
      role_id: r.role.role_id, role_name: r.role.role_name, api_role: mapRoleName(r.role.role_name) || 'EMPLOYEE', is_primary: r === primary,
    })),
    primary_role_id: primary?.role.role_id || null,
  };
}

/** Preferred role_name to store for an API role (used when an admin grants a role). */
const CANONICAL_NAME = {
  EMPLOYEE: 'Employee',
  SCRUM_MASTER: 'Scrum Master',
  TEAM_LEAD: 'Team Lead',
  DEPARTMENT_HEAD: 'Department Head',
  MANAGEMENT: 'Management',
  ADMIN: 'Administrator',
  SUPER_ADMIN: 'SuperAdmin',
};

/** Who has to submit the daily work report when nothing is set on the employee. */
const reportsDailyByDefault = (apiRole) => ROLE_RANK[apiRole] < ROLE_RANK.MANAGEMENT;

module.exports = { reportsDailyByDefault, mapRoleName, effectiveRole, primaryRole, describeRoles, CANONICAL_NAME, ALIASES };
