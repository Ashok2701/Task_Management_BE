'use strict';

/** Remove secrets before returning a user to a client. */
function publicUser(u) {
  if (!u) return u;
  // eslint-disable-next-line no-unused-vars
  const { passwordHash, ...rest } = u;
  return rest;
}

const userSummarySelect = {
  id: true,
  employeeCode: true,
  name: true,
  email: true,
  role: true,
  designation: true,
  teamId: true,
  departmentId: true,
};

const userMiniSelect = { id: true, name: true, employeeCode: true, teamId: true };

module.exports = { publicUser, userSummarySelect, userMiniSelect };
