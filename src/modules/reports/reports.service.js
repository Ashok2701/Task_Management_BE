'use strict';

/**
 * Dashboards and reports. All aggregation queries use Prisma's query builder or
 * Prisma.sql tagged templates – user input is always bound as parameters.
 */
const { Prisma } = require('@prisma/client');
const prisma = require('../../config/prisma');
const ApiError = require('../../utils/ApiError');
const { hasPermission, PERMISSIONS: P } = require('../../config/permissions');
const { userMiniSelect } = require('../../utils/sanitize');

const CLOSED = ['COMPLETED', 'CANCELLED'];
const OPEN_DEP = ['ASSIGNED', 'ACKNOWLEDGED', 'IN_PROGRESS', 'BLOCKED'];

const toMap = (rows, key) => Object.fromEntries(rows.map((r) => [r[key], r._count._all]));
const startOfToday = () => {
  const d = new Date();
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
};

/** Teams a user may report on (null = all teams). */
function reportableTeams(user, teamId) {
  if (hasPermission(user.role, P.REPORT_ORG)) return teamId ? [teamId] : null;
  const managed = user.managedTeamIds || [];
  if (!hasPermission(user.role, P.REPORT_TEAM) || !managed.length) throw ApiError.forbidden('You do not manage a team');
  if (teamId) {
    if (!managed.includes(teamId)) throw ApiError.forbidden('You do not manage this team');
    return [teamId];
  }
  return managed;
}

// ───────────────────────── dashboards ─────────────────────────

async function myDashboard(user) {
  const now = new Date();
  const weekEnd = new Date(now.getTime() + 7 * 86400000);
  const mine = { deletedAt: null, OR: [{ assignedToId: user.id }, { assignments: { some: { assigneeId: user.id, active: true } } }] };
  const [byStatus, overdue, dueThisWeek, depsAssigned, depsRequested, awaitingMyVerification, blockersOnMine, unread, submittedToday, actionItems] =
    await Promise.all([
      prisma.task.groupBy({ by: ['status'], where: mine, _count: { _all: true } }),
      prisma.task.count({ where: { ...mine, dueDate: { lt: now }, status: { notIn: CLOSED } } }),
      prisma.task.findMany({
        where: { ...mine, dueDate: { gte: now, lte: weekEnd }, status: { notIn: CLOSED } },
        select: { id: true, taskCode: true, title: true, dueDate: true, priority: true, status: true },
        orderBy: { dueDate: 'asc' },
        take: 20,
      }),
      prisma.taskDependency.groupBy({ by: ['status'], where: { assigneeId: user.id, status: { in: OPEN_DEP } }, _count: { _all: true } }),
      prisma.taskDependency.count({ where: { requestedById: user.id, status: { in: OPEN_DEP } } }),
      // tasks I own that wait for my verification / closure
      prisma.task.findMany({
        where: {
          createdById: user.id,
          deletedAt: null,
          status: { notIn: CLOSED },
          OR: [
            { status: 'PENDING_VERIFICATION' },
            { AND: [{ dependencies: { some: { status: 'COMPLETED' } } }, { dependencies: { none: { status: { in: OPEN_DEP } } } }] },
          ],
        },
        select: { id: true, taskCode: true, title: true, status: true },
        take: 20,
      }),
      prisma.blocker.count({ where: { status: 'OPEN', task: mine } }),
      prisma.notification.count({ where: { userId: user.id, readAt: null } }),
      prisma.dailySubmission.count({ where: { userId: user.id, workDate: startOfToday() } }),
      prisma.meetingActionItem.count({ where: { ownerId: user.id, status: { in: ['OPEN', 'IN_PROGRESS'] } } }),
    ]);
  return {
    tasksByStatus: toMap(byStatus, 'status'),
    overdueTasks: overdue,
    dueThisWeek,
    dependenciesAssignedToMe: toMap(depsAssigned, 'status'),
    dependenciesIRequestedOpen: depsRequested,
    awaitingMyVerification,
    openBlockersOnMyTasks: blockersOnMine,
    unreadNotifications: unread,
    dailySubmissionDoneToday: submittedToday > 0,
    openActionItems: actionItems,
  };
}

async function teamDashboard(user, { teamId }) {
  const teams = reportableTeams(user, teamId);
  const teamFilter = teams ? { teamId: { in: teams } } : {};
  const now = new Date();
  const [byStatus, byPriority, overdue, incoming, incomingList, outgoing, blockers, workload, members, submitted] = await Promise.all([
    prisma.task.groupBy({ by: ['status'], where: { deletedAt: null, ...teamFilter }, _count: { _all: true } }),
    prisma.task.groupBy({
      by: ['priority'],
      where: { deletedAt: null, status: { notIn: CLOSED }, ...teamFilter },
      _count: { _all: true },
    }),
    prisma.task.count({ where: { deletedAt: null, dueDate: { lt: now }, status: { notIn: CLOSED }, ...teamFilter } }),
    // dependencies other teams have placed on this team
    prisma.taskDependency.groupBy({ by: ['status'], where: { ...teamFilter, task: { deletedAt: null } }, _count: { _all: true } }),
    prisma.taskDependency.findMany({
      where: { ...teamFilter, status: { in: OPEN_DEP }, task: { deletedAt: null } },
      include: {
        assignee: { select: userMiniSelect },
        requestedBy: { select: userMiniSelect },
        task: { select: { id: true, taskCode: true, title: true, client: { select: { name: true } }, team: { select: { name: true } } } },
      },
      orderBy: [{ dueDate: { sort: 'asc', nulls: 'last' } }],
      take: 50,
    }),
    // dependencies this team has placed on others
    prisma.taskDependency.count({ where: { status: { in: OPEN_DEP }, task: { deletedAt: null, ...teamFilter } } }),
    prisma.blocker.findMany({
      where: { status: 'OPEN', task: { deletedAt: null, ...teamFilter } },
      include: { task: { select: { id: true, taskCode: true, title: true } }, owner: { select: userMiniSelect } },
      orderBy: { createdAt: 'desc' },
      take: 50,
    }),
    prisma.task.groupBy({
      by: ['assignedToId'],
      where: { deletedAt: null, status: { notIn: CLOSED }, assignedToId: { not: null }, ...teamFilter },
      _count: { _all: true },
    }),
    prisma.user.findMany({ where: { status: 'ACTIVE', ...(teams ? { teamId: { in: teams } } : {}) }, select: userMiniSelect }),
    prisma.dailySubmission.findMany({
      where: { workDate: startOfToday(), ...(teams ? { user: { teamId: { in: teams } } } : {}) },
      select: { userId: true },
    }),
  ]);
  const load = toMap(workload, 'assignedToId');
  const done = new Set(submitted.map((s) => s.userId));
  return {
    teams: teams || 'ALL',
    tasksByStatus: toMap(byStatus, 'status'),
    openTasksByPriority: toMap(byPriority, 'priority'),
    overdueTasks: overdue,
    incomingDependenciesByStatus: toMap(incoming, 'status'),
    incomingDependencies: incomingList,
    outgoingDependenciesOpen: outgoing,
    openBlockers: blockers,
    memberWorkload: members.map((m) => ({ ...m, openTasks: load[m.id] || 0, submittedToday: done.has(m.id) })),
  };
}

async function managementDashboard(user) {
  if (!hasPermission(user.role, P.REPORT_ORG)) throw ApiError.forbidden();
  const now = new Date();
  const [byStatus, byPriority, overdueByTeam, openByClient, crossTeam, critical, depAging] = await Promise.all([
    prisma.task.groupBy({ by: ['status'], where: { deletedAt: null }, _count: { _all: true } }),
    prisma.task.groupBy({ by: ['priority'], where: { deletedAt: null, status: { notIn: CLOSED } }, _count: { _all: true } }),
    prisma.$queryRaw`
      SELECT t."teamId", tm."name" AS team, COUNT(*)::int AS overdue
      FROM "Task" t LEFT JOIN "Team" tm ON tm.id = t."teamId"
      WHERE t."deletedAt" IS NULL AND t."dueDate" < ${now}
        AND t.status NOT IN ('COMPLETED','CANCELLED')
      GROUP BY t."teamId", tm."name" ORDER BY overdue DESC`,
    prisma.$queryRaw`
      SELECT c.id AS "clientId", c.name AS client, COUNT(t.*)::int AS "openTasks",
             COUNT(t.*) FILTER (WHERE t.status = 'BLOCKED')::int AS blocked
      FROM "Task" t JOIN "Client" c ON c.id = t."clientId"
      WHERE t."deletedAt" IS NULL AND t.status NOT IN ('COMPLETED','CANCELLED')
      GROUP BY c.id, c.name ORDER BY "openTasks" DESC LIMIT 25`,
    // consolidated cross-team dependency matrix: requesting team → providing team
    prisma.$queryRaw`
      SELECT ft."name" AS "fromTeam", tt."name" AS "toTeam", COUNT(*)::int AS open,
             COUNT(*) FILTER (WHERE d.status = 'BLOCKED')::int AS blocked,
             COUNT(*) FILTER (WHERE d."dueDate" < ${now})::int AS overdue
      FROM "TaskDependency" d
      JOIN "Task" t ON t.id = d."taskId"
      LEFT JOIN "Team" ft ON ft.id = t."teamId"
      JOIN "Team" tt ON tt.id = d."teamId"
      WHERE t."deletedAt" IS NULL AND d.status IN ('ASSIGNED','ACKNOWLEDGED','IN_PROGRESS','BLOCKED')
      GROUP BY ft."name", tt."name" ORDER BY open DESC`,
    prisma.blocker.findMany({
      where: { status: 'OPEN', severity: { in: ['HIGH', 'CRITICAL'] }, task: { deletedAt: null } },
      include: {
        task: { select: { id: true, taskCode: true, title: true, team: { select: { name: true } }, client: { select: { name: true } } } },
        owner: { select: userMiniSelect },
      },
      orderBy: [{ severity: 'desc' }, { createdAt: 'asc' }],
      take: 50,
    }),
    prisma.$queryRaw`
      SELECT
        COUNT(*) FILTER (WHERE now() - d."createdAt" <= interval '2 days')::int AS "lt2d",
        COUNT(*) FILTER (WHERE now() - d."createdAt" > interval '2 days' AND now() - d."createdAt" <= interval '7 days')::int AS "d2to7",
        COUNT(*) FILTER (WHERE now() - d."createdAt" > interval '7 days')::int AS "gt7d"
      FROM "TaskDependency" d JOIN "Task" t ON t.id = d."taskId"
      WHERE t."deletedAt" IS NULL AND d.status IN ('ASSIGNED','ACKNOWLEDGED','IN_PROGRESS','BLOCKED')`,
  ]);
  return {
    tasksByStatus: toMap(byStatus, 'status'),
    openTasksByPriority: toMap(byPriority, 'priority'),
    overdueByTeam,
    openTasksByClient: openByClient,
    crossTeamDependencies: crossTeam,
    openDependencyAging: depAging[0],
    highSeverityBlockers: critical,
  };
}

// ───────────────────────── reports ─────────────────────────

const GROUP_SQL = {
  team: { key: Prisma.sql`t."teamId"`, label: Prisma.sql`COALESCE(tm.name, 'Unassigned')` },
  client: { key: Prisma.sql`t."clientId"`, label: Prisma.sql`COALESCE(c.name, 'No client')` },
  project: { key: Prisma.sql`t."projectId"`, label: Prisma.sql`COALESCE(p.name, 'No project')` },
  assignee: { key: Prisma.sql`t."assignedToId"`, label: Prisma.sql`COALESCE(u.name, 'Unassigned')` },
  status: { key: Prisma.sql`t.status::text`, label: Prisma.sql`t.status::text` },
  priority: { key: Prisma.sql`t.priority::text`, label: Prisma.sql`t.priority::text` },
};

async function taskReport(user, q) {
  const teams = reportableTeams(user, q.teamId);
  const from = q.from || new Date(Date.now() - 30 * 86400000);
  const to = q.to || new Date();
  const g = GROUP_SQL[q.groupBy];
  const conds = [Prisma.sql`t."deletedAt" IS NULL`, Prisma.sql`t."createdAt" <= ${to}`];
  if (teams) conds.push(Prisma.sql`t."teamId" IN (${Prisma.join(teams)})`);
  if (q.clientId) conds.push(Prisma.sql`t."clientId" = ${q.clientId}`);
  const rows = await prisma.$queryRaw`
    SELECT ${g.key} AS key, ${g.label} AS label,
      COUNT(*) FILTER (WHERE t."createdAt" >= ${from})::int AS created,
      COUNT(*) FILTER (WHERE t."completedAt" BETWEEN ${from} AND ${to})::int AS completed,
      COUNT(*) FILTER (WHERE t.status NOT IN ('COMPLETED','CANCELLED'))::int AS open,
      COUNT(*) FILTER (WHERE t.status NOT IN ('COMPLETED','CANCELLED') AND t."dueDate" < now())::int AS overdue,
      COUNT(*) FILTER (WHERE t."completedAt" BETWEEN ${from} AND ${to} AND t."dueDate" IS NOT NULL AND t."completedAt" <= t."dueDate")::int AS "completedOnTime",
      ROUND(AVG(EXTRACT(EPOCH FROM (t."completedAt" - t."createdAt")) / 86400)
        FILTER (WHERE t."completedAt" BETWEEN ${from} AND ${to})::numeric, 2)::float AS "avgCycleDays"
    FROM "Task" t
    LEFT JOIN "Team" tm ON tm.id = t."teamId"
    LEFT JOIN "Client" c ON c.id = t."clientId"
    LEFT JOIN "Project" p ON p.id = t."projectId"
    LEFT JOIN "User" u ON u.id = t."assignedToId"
    WHERE ${Prisma.join(conds, ' AND ')}
    GROUP BY 1, 2 ORDER BY open DESC, label ASC`;
  return { from, to, groupBy: q.groupBy, rows };
}

async function dependencyReport(user, q) {
  const teams = reportableTeams(user, q.teamId);
  const from = q.from || new Date(Date.now() - 30 * 86400000);
  const to = q.to || new Date();
  const teamCond = teams ? Prisma.sql`AND d."teamId" IN (${Prisma.join(teams)})` : Prisma.empty;
  const rows = await prisma.$queryRaw`
    SELECT tm.id AS "teamId", tm.name AS team,
      COUNT(*)::int AS received,
      COUNT(*) FILTER (WHERE d.status = 'COMPLETED')::int AS completed,
      COUNT(*) FILTER (WHERE d.status IN ('ASSIGNED','ACKNOWLEDGED','IN_PROGRESS','BLOCKED'))::int AS open,
      COUNT(*) FILTER (WHERE d.status = 'BLOCKED')::int AS blocked,
      ROUND(AVG(EXTRACT(EPOCH FROM (d."acknowledgedAt" - d."createdAt")) / 3600)::numeric, 2)::float AS "avgHoursToAcknowledge",
      ROUND(AVG(EXTRACT(EPOCH FROM (d."completedAt" - d."createdAt")) / 3600)::numeric, 2)::float AS "avgHoursToComplete"
    FROM "TaskDependency" d JOIN "Team" tm ON tm.id = d."teamId" JOIN "Task" t ON t.id = d."taskId"
    WHERE t."deletedAt" IS NULL AND d."createdAt" BETWEEN ${from} AND ${to} ${teamCond}
    GROUP BY tm.id, tm.name ORDER BY received DESC`;
  return { from, to, rows };
}

async function submissionReport(user, q) {
  const teams = reportableTeams(user, q.teamId);
  const from = new Date(`${q.from}T00:00:00Z`);
  const to = new Date(`${q.to}T00:00:00Z`);
  if (to < from) throw ApiError.badRequest('"to" must be on or after "from"');
  const teamCond = teams ? Prisma.sql`AND u."teamId" IN (${Prisma.join(teams)})` : Prisma.empty;
  const rows = await prisma.$queryRaw`
    SELECT u.id AS "userId", u.name, tm.name AS team,
      COUNT(s.id)::int AS "daysSubmitted",
      COALESCE(SUM(s."totalHours"), 0)::float AS "totalHours",
      ROUND(COALESCE(AVG(s."totalHours"), 0)::numeric, 2)::float AS "avgHoursPerDay"
    FROM "User" u
    LEFT JOIN "Team" tm ON tm.id = u."teamId"
    LEFT JOIN "DailySubmission" s ON s."userId" = u.id AND s."workDate" BETWEEN ${from}::date AND ${to}::date
    WHERE u.status = 'ACTIVE' ${teamCond}
    GROUP BY u.id, u.name, tm.name ORDER BY tm.name NULLS LAST, u.name`;
  return { from: q.from, to: q.to, rows };
}

function toCsv(rows) {
  if (!rows.length) return '';
  const cols = Object.keys(rows[0]);
  const esc = (v) => {
    if (v == null) return '';
    let s = v instanceof Date ? v.toISOString() : String(v);
    if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`; // CSV/formula injection guard
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [cols.join(','), ...rows.map((r) => cols.map((c) => esc(r[c])).join(','))].join('\n');
}

module.exports = {
  myDashboard,
  teamDashboard,
  managementDashboard,
  taskReport,
  dependencyReport,
  submissionReport,
  toCsv,
};
