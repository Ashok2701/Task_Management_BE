'use strict';

/**
 * GET /queues – the number behind each task queue and the request that lists it.
 * The lists themselves are GET /tasks and GET /dependencies, so filters, sorting and paging
 * work the same everywhere, and each count is produced by the very same query as its list.
 */
const { Router } = require('express');
const tasks = require('../tasks/tasks.service');
const dependencies = require('../dependencies/dependencies.service');
const taskV = require('../tasks/tasks.validation');
const depV = require('../dependencies/dependencies.validation');
const settings = require('../../services/settings.service');
const { requirePermission } = require('../../middleware/rbac');
const { hasPermission, PERMISSIONS: P } = require('../../config/permissions');

const TASK_QUEUES = [
  { key: 'my_assigned', label: 'Assigned to me', query: { view: 'assigned', bucket: 'open' } },
  { key: 'my_created', label: 'Created by me', query: { view: 'created', bucket: 'open' } },
  { key: 'team_open', label: 'Open in my team', query: { view: 'team_open' } },
  { key: 'team_unassigned', label: 'Unassigned in my team', query: { view: 'team_unassigned' } },
  { key: 'claimable', label: 'Available to claim', query: { view: 'claimable' } },
  { key: 'awaiting_my_verification', label: 'Waiting for my verification', query: { view: 'verification' } },
  { key: 'my_overdue', label: 'My overdue tasks', query: { view: 'assigned', bucket: 'overdue' } },
  { key: 'my_blocked', label: 'My blocked tasks', query: { view: 'assigned', bucket: 'blocked' } },
  { key: 'team_overdue', label: 'Overdue in my team', query: { view: 'team', bucket: 'overdue' }, team: true },
  { key: 'team_blocked', label: 'Blocked in my team', query: { view: 'team', bucket: 'blocked' }, team: true },
];
const DEP_QUEUES = [
  { key: 'incoming_dependencies', label: 'Dependencies for me', query: { scope: 'assigned', open: 'true' } },
  { key: 'team_incoming_dependencies', label: 'Dependencies for my team', query: { scope: 'team', open: 'true' }, team: true },
  { key: 'my_requested_dependencies', label: 'Dependencies I raised', query: { scope: 'requested', open: 'true' } },
];

const total = async (service, schema, user, query) => (await service.list(user, schema.parse({ ...query, page: '1', pageSize: '1' }))).meta.total;

const r = Router();
r.get('/', requirePermission(P.TASK_READ), async (req, res) => {
  const { user } = req;
  const claimEnabled = await settings.get('task.claimEnabled');
  const show = (q) => (!q.team || hasPermission(user.role, P.REPORT_TEAM)) && (q.key !== 'claimable' || claimEnabled);
  const run = (defs, path, service, schema) =>
    Promise.all(defs.filter(show).map(async ({ key, label, query }) => ({ key, label, count: await total(service, schema, user, query), url: `${path}?${new URLSearchParams(query)}` })));
  const [t, d] = await Promise.all([run(TASK_QUEUES, '/tasks', tasks, taskV.list.query), run(DEP_QUEUES, '/dependencies', dependencies, depV.list.query)]);
  res.json({ data: [...t, ...d] });
});

module.exports = r;
