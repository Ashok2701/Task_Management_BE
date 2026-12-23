'use strict';

const prisma = require('../../config/prisma');
const ApiError = require('../../utils/ApiError');
const audit = require('../../services/audit.service');
const settings = require('../../services/settings.service');
const { employeeMini } = require('../../utils/sanitize');

const teamInclude = {
  department: { select: { department_id: true, department_name: true } },
  team_lead: { select: employeeMini },
  _count: { select: { members: { where: { deleted_at: null, account_status: 'Active' } } } },
};

async function ensureActiveEmployee(employeeId, label) {
  if (!employeeId) return;
  const e = await prisma.employees.findUnique({
    where: { employee_id: employeeId },
    select: { account_status: true, deleted_at: true },
  });
  if (!e || e.deleted_at || e.account_status !== 'Active') throw ApiError.badRequest(`${label} must be an active employee`);
}

async function ensureActiveDepartment(departmentId, message = 'Department not found or inactive') {
  const d = await prisma.departments.findUnique({ where: { department_id: departmentId }, select: { is_active: true } });
  if (!d?.is_active) throw ApiError.badRequest(message);
}

/** The chosen department, else the default one (ERP; setting org.defaultDepartmentId). */
async function departmentForNewTeam(chosen) {
  if (chosen) {
    await ensureActiveDepartment(chosen);
    return chosen;
  }
  const fallback = await settings.get('org.defaultDepartmentId');
  if (fallback) await ensureActiveDepartment(fallback, 'The default department is no longer active. Choose a department for this team.');
  return fallback;
}

module.exports = {
  listTeams: (q = {}) =>
    prisma.teams.findMany({
      where: { ...(q.include_inactive ? {} : { is_active: true }), ...(q.department_id ? { department_id: q.department_id } : {}) },
      include: teamInclude,
      orderBy: { team_name: 'asc' },
    }),

  async getTeam(id) {
    const team = await prisma.teams.findUnique({
      where: { team_id: id },
      include: {
        ...teamInclude,
        members: {
          where: { deleted_at: null, account_status: 'Active' },
          select: { ...employeeMini, email: true },
          orderBy: { employee_name: 'asc' },
        },
      },
    });
    if (!team) throw ApiError.notFound('Team');
    return team;
  },

  async createTeam(body, ctx) {
    await ensureActiveEmployee(body.team_lead_employee_id, 'Team lead');
    const data = { ...body, department_id: await departmentForNewTeam(body.department_id) };
    const team = await prisma.teams.create({ data, include: teamInclude });
    await audit.record(ctx, { action: 'TEAM_CREATE', entityType: 'team', entityId: team.team_id, after: data });
    return team;
  },

  async updateTeam(id, data, ctx) {
    await ensureActiveEmployee(data.team_lead_employee_id, 'Team lead');
    const before = await prisma.teams.findUnique({ where: { team_id: id } });
    if (!before) throw ApiError.notFound('Team');
    if (data.department_id && data.department_id !== before.department_id) await ensureActiveDepartment(data.department_id);
    const team = await prisma.teams.update({ where: { team_id: id }, data, include: teamInclude });
    await audit.record(ctx, { action: 'TEAM_UPDATE', entityType: 'team', entityId: id, before, after: data });
    return team;
  },

  /** Moves employees into the team (and the team's department, if it has one). */
  async addMembers(id, employeeIds, ctx) {
    const team = await prisma.teams.findUnique({ where: { team_id: id } });
    if (!team) throw ApiError.notFound('Team');
    const res = await prisma.employees.updateMany({
      where: { employee_id: { in: employeeIds }, deleted_at: null },
      data: { team_id: id, ...(team.department_id ? { department_id: team.department_id } : {}) },
    });
    await audit.record(ctx, { action: 'TEAM_MEMBERS_ADD', entityType: 'team', entityId: id, after: { employee_ids: employeeIds } });
    return { updated: res.count };
  },

  /** is_default marks the department to preselect when a team is created. */
  async listDepartments(q = {}) {
    const fallback = await settings.get('org.defaultDepartmentId');
    const rows = await prisma.departments.findMany({
      where: q.include_inactive ? {} : { is_active: true },
      include: { teams: { select: { team_id: true, team_name: true, is_active: true }, orderBy: { team_name: 'asc' } } },
      orderBy: { department_name: 'asc' },
    });
    return rows.map((d) => ({ ...d, is_default: d.department_id === fallback }));
  },

  async createDepartment(data, ctx) {
    const d = await prisma.departments.create({ data });
    await audit.record(ctx, { action: 'DEPARTMENT_CREATE', entityType: 'department', entityId: d.department_id, after: data });
    return d;
  },

  async updateDepartment(id, data, ctx) {
    const before = await prisma.departments.findUnique({ where: { department_id: id } });
    if (!before) throw ApiError.notFound('Department');
    const d = await prisma.departments.update({ where: { department_id: id }, data });
    await audit.record(ctx, { action: 'DEPARTMENT_UPDATE', entityType: 'department', entityId: id, before, after: data });
    return d;
  },
};
