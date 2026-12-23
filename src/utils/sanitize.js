'use strict';

/** Compact employee projection used inside other resources. */
const employeeMini = { employee_id: true, employee_name: true, employee_code: true, team_id: true };

/** Directory projection (never includes credentials). */
const employeeDirectory = {
  employee_id: true,
  employee_code: true,
  employee_name: true,
  email: true,
  department_id: true,
  team_id: true,
  reporting_manager_id: true,
  account_status: true,
  daily_reporting_required: true,
  created_at: true,
  department: { select: { department_id: true, department_name: true } },
  team: { select: { team_id: true, team_name: true } },
  reporting_manager: { select: { employee_id: true, employee_name: true } },
  employee_roles: { select: { is_primary: true, role: { select: { role_id: true, role_name: true } } } },
};

const teamMini = { team_id: true, team_name: true };
const clientMini = { client_id: true, client_code: true, client_name: true };
const projectMini = { project_id: true, project_code: true, project_name: true };

module.exports = { employeeMini, employeeDirectory, teamMini, clientMini, projectMini };
