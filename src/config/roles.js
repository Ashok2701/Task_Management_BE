'use strict';

/**
 * Maps rows of tema_nexus.roles (free-text role_name) onto the six API roles.
 * An employee may hold several roles; the highest one wins.
 * Being the team_lead_employee_id of a team always grants at least TEAM_LEAD.
 *
 * Matching ignores case, spaces and punctuation, so "Team Lead", "team-lead"
 * and "TEAM_LEAD" are equivalent. Extend ALIASES if your role names differ.
 */
const { ROLE_RANK } = require('./permissions');

const ALIASES = {
  EMPLOYEE: ['employee', 'staff', 'member', 'user', 'developer', 'consultant'],
  TEAM_LEAD: ['teamlead', 'lead', 'tl', 'teamleader'],
  DEPARTMENT_HEAD: ['departmenthead', 'depthead', 'hod', 'headofdepartment', 'departmentmanager'],
  // tema_nexus has "Project Manager" – mapped to MANAGEMENT (org-wide visibility)
  MANAGEMENT: ['management', 'manager', 'projectmanager', 'pm', 'director', 'executive', 'leadership', 'ceo', 'coo', 'cto'],
  ADMIN: ['admin', 'pmo', 'adminpmo'],
  // tema_nexus "Administrator" is the all-access account created by scripts/create-admin.js
  SUPER_ADMIN: ['superadmin', 'administrator', 'systemadmin', 'sysadmin'],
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

/** Preferred role_name to store for an API role (used when an admin grants a role). */
const CANONICAL_NAME = {
  EMPLOYEE: 'Employee',
  TEAM_LEAD: 'Team Lead',
  DEPARTMENT_HEAD: 'Department Head',
  MANAGEMENT: 'Management',
  ADMIN: 'Admin',
  SUPER_ADMIN: 'Administrator',
};

module.exports = { mapRoleName, effectiveRole, CANONICAL_NAME, ALIASES };
