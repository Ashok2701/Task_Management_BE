'use strict';

/**
 * Records real requests and responses for the API documentation:
 *   src/docs/examples.json   used by the OpenAPI document
 *   docs/API-EXAMPLES.md     the same, readable
 * Runs the API in-process against the local TEST database, which it empties first
 * (never the one in .env): TEST_DATABASE_URL=… npm run docs:examples   (run the tests once before, they create it)
 */
require('../tests/env');
const fs = require('fs');
const path = require('path');
const { resetDb, seedOrg, as, prisma } = require('../tests/helpers');
const { businessDate, addDays } = require('../src/utils/dates');

let out = {};
const COMPLETE = new Set(['/queues', '/meta/task-lifecycle', '/meta/role-permissions', '/me/modules', '/reports/task-ageing', '/tasks/{id}/timeline']);
/** Keeps examples short: two rows per list, no long texts. */
const trim = (v, depth = 0) => {
  if (Array.isArray(v)) return v.slice(0, depth > 3 ? 1 : 2).map((x) => trim(x, depth + 1));
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, trim(x, depth + 1)]));
  return typeof v === 'string' && v.length > 200 ? `${v.slice(0, 200)}…` : v;
};

async function call(user, method, template, url, body) {
  const m = method === 'delete' ? 'del' : method;
  const res = await as(user)[m](`/api/v1${url}`, body);
  if (res.status >= 400) throw new Error(`${method} ${url}: ${res.status} ${JSON.stringify(res.body)}`);
  out[`${method.toUpperCase()} ${template}`] = { url: `/api/v1${url}`, ...(body ? { request: body } : {}), status: res.status, response: COMPLETE.has(template) ? res.body : trim(res.body) };
  return res.body.data;
}

async function main() {
  if (!/test/.test(new URL(process.env.DATABASE_URL).pathname)) throw new Error('Refusing to run: the database name does not contain "test"');
  await resetDb();
  const { users: u, teams, client, project } = await seedOrg();
  const today = businessDate();
  const yesterday = addDays(today, -1);
  const get = (user, template, url = template) => call(user, 'get', template, url);
  const sm = await prisma.roles.create({ data: { role_name: 'Scrum Master' } });
  const sam = await as(u.admin).post('/api/v1/employees', { employee_name: 'Sam', email: 'sam@test.local', password: 'Passw0rd!Test', role_ids: [sm.role_id] });
  const scrum = { ...sam.body.data, id: sam.body.data.employee_id };
  await call(u.management, 'put', '/employees/{id}/scrum-teams', `/employees/${scrum.id}/scrum-teams`, { team_ids: [teams.fs.team_id] });
  await as(u.admin).put('/api/v1/settings/calendar.weeklyOffDays', { value: [] });

  const t = await call(u.john, 'post', '/tasks', '/tasks', {
    task_title: 'Coke invoice export', task_description: 'Invoices from X3 must reach the portal', client_id: client.client_id, project_id: project.project_id,
    assigned_to: u.john.id, reviewer_id: u.fsLead.id, priority: 'High', task_date: addDays(today, -6), due_date: addDays(today, -1), estimated_hours: 16,
  });
  const id = t.task_id;
  const open = (await as(u.management).post('/api/v1/tasks', { task_title: 'Update the user guide', team_id: teams.fs.team_id })).body.data;

  await call(u.john, 'post', '/submissions', '/submissions', {
    submission_date: yesterday, completed_work: 'Export mapping finished', plan_for_tomorrow: 'Test with real invoices',
    task_updates: [{ task_id: id, update_text: 'Mapping of invoice header and lines', hours_spent: 5, progress_percentage: 40, blockers: 'VPN is slow', next_action: 'Test import' }],
  });
  const w = await call(u.john, 'post', '/tasks/{id}/updates', `/tasks/${id}/updates`, {
    update_text: 'Tested with 20 invoices', work_date: today, hours_spent: 3, progress_percentage: 60, remaining_hours: 6, next_action: 'Handle credit notes', client_entry_id: '6f1c2a34-9a51-4a0e-8f0e-1f6a5f0f7b21',
  });
  await call(u.john, 'patch', '/tasks/{id}/updates/{updateId}', `/tasks/${id}/updates/${w.task_update_id}`, { hours_spent: 2.5, correction_reason: 'Lunch counted by mistake' });
  await get(u.john, '/tasks/{id}/updates', `/tasks/${id}/updates`);
  await get(u.john, '/tasks/{id}/updates/{updateId}/history', `/tasks/${id}/updates/${w.task_update_id}/history`);
  await get(u.fsLead, '/work-logs', `/work-logs?from=${yesterday}&to=${today}&team_id=${teams.fs.team_id}`);
  await get(u.fsLead, '/work-logs/summary', `/work-logs/summary?from=${yesterday}&to=${today}&group_by=employee`);

  const d = await call(u.john, 'post', '/tasks/{id}/dependencies', `/tasks/${id}/dependencies`, {
    dependency_team_id: teams.x3.team_id, dependency_description: 'Enable the invoice endpoint in X3', reason: 'Only the X3 team has access', due_date: addDays(today, 3),
  });
  await call(u.x3Lead, 'post', '/dependencies/{id}/status', `/dependencies/${d.dependency_id}/status`, { status: 'Acknowledged' });
  await call(u.x3Lead, 'post', '/dependencies/{id}/accept', `/dependencies/${d.dependency_id}/accept`, { allocated_employee_id: u.paul.id });
  await get(u.x3Lead, '/dependencies', '/dependencies?scope=team&open=true');

  const c = await call(u.john, 'post', '/tasks/{id}/comments', `/tasks/${id}/comments`, { comment_text: 'Can you check the VAT rounding?', mentions: [u.fsLead.id] });
  await as(u.fsLead).post(`/api/v1/tasks/${id}/comments`, { comment_text: 'Looks right to me', parent_comment_id: c.comment_id });
  await get(u.john, '/tasks/{id}/comments', `/tasks/${id}/comments`);
  await get(u.john, '/tasks/{id}/mentionable', `/tasks/${id}/mentionable?q=lead`);

  await get(u.john, '/queues');
  await call(u.john, 'post', '/tasks/{id}/claim', `/tasks/${open.task_id}/claim`);
  await call(u.management, 'post', '/tasks/{id}/transfer', `/tasks/${open.task_id}/transfer`, { team_id: teams.x3.team_id, reason: 'The guide is about X3 screens', assigned_to: u.paul.id });
  await get(u.x3Lead, '/tasks/{id}/transfers', `/tasks/${open.task_id}/transfers`);

  await call(scrum, 'post', '/reminders', '/reminders', { type: 'daily_update', team_id: teams.fs.team_id, message: 'Please close your day before 19:00' });
  await get(scrum, '/reminders');
  await call(scrum, 'post', '/tasks/{id}/escalate', `/tasks/${id}/escalate`, { reason: 'The client is waiting for this export' });
  await call(u.x3Lead, 'post', '/calendar', '/calendar', { entry_type: 'Leave', employee_id: u.paul.id, date_from: addDays(today, 5), date_to: addDays(today, 7), title: 'Annual leave' });
  await get(u.x3Lead, '/calendar', `/calendar?from=${today}`);

  await call(u.john, 'post', '/tasks/{id}/status', `/tasks/${id}/status`, { status: 'Ready_for_Testing', note: 'Please verify with the June invoices' });
  await get(u.fsLead, '/tasks/{id}', `/tasks/${id}`);
  await get(u.fsLead, '/tasks', '/tasks?view=team_open&include_permissions=true&pageSize=1');
  await get(u.john, '/tasks/{id}/timeline', `/tasks/${id}/timeline?order=asc`);
  await get(u.john, '/meta/task-lifecycle');
  await get(u.john, '/meta/role-permissions');
  await get(scrum, '/me/modules');
  await get(u.john, '/submissions/day', `/submissions/day?date=${yesterday}`);
  await get(u.fsLead, '/submissions/status', `/submissions/status?from=${yesterday}&to=${today}`);
  await get(u.fsLead, '/submissions/missing', `/submissions/missing?date=${today}`);
  await get(u.fsLead, '/reports/daily-updates', `/reports/daily-updates?from=${yesterday}&to=${today}&page=1&pageSize=20`);
  await get(u.fsLead, '/reports/task-ageing', '/reports/task-ageing?page=1&pageSize=20');
  await get(u.fsLead, '/reports/blockers', '/reports/blockers?page=1&pageSize=20');
  await get(u.fsLead, '/reports/submission-compliance', `/reports/submission-compliance?from=${yesterday}&to=${today}`);
  await get(u.fsLead, '/reports/effort', '/reports/effort?group_by=project');
  await get(u.management, '/reports/tasks', `/reports/tasks?group_by=project&from=${addDays(today, -30)}&to=${today}&sort=open&order=desc&page=1&pageSize=20`);
  await get(u.management, '/reports/dependencies', `/reports/dependencies?department_id=${teams.x3.department_id}&sort=open&order=desc&page=1&pageSize=20`);
  await get(u.fsLead, '/work-logs/summary', `/work-logs/summary?from=${yesterday}&to=${today}&group_by=project&sort=hours&order=desc&page=1&pageSize=20`);
  await get(u.management, '/reports/data-quality');
  await get(u.management, '/reports/data-quality/{key}', '/reports/data-quality/open_tasks_without_estimate?page=1&pageSize=20');
  await get(u.fsLead, '/notifications', '/notifications?pageSize=3');

  await get(u.fsLead, '/dashboards/team');
  await call(u.admin, 'put', '/settings/{key}', '/settings/calendar.weeklyOffDays', { value: [0, 6] });
  await get(u.opsAdmin, '/settings');
  const roles = Object.fromEntries((await prisma.roles.findMany()).map((r) => [r.role_name, r.role_id]));
  await call(u.management, 'put', '/employees/{id}/roles', `/employees/${u.john.id}/roles`, { role_ids: [roles.Employee, roles['Scrum Master']], primary_role_id: roles.Employee });
  await call(u.opsAdmin, 'patch', '/employees/{id}', `/employees/${u.paul.id}`, { daily_reporting_required: false });
  await get(u.john, '/auth/me');

  // the test users have @test.local addresses; show the company domain in the documents
  out = JSON.parse(JSON.stringify(out).replaceAll('@test.local', '@tema-systems.com'));
  fs.writeFileSync(path.join(__dirname, '../src/docs/examples.json'), `${JSON.stringify(out, null, 1)}\n`);
  let md = '# TEMA NEXUS – request and response examples\n\nRecorded from the running API (`npm run docs:examples`), with test data. Long lists are cut to two rows.\nAll calls need `Authorization: Bearer <accessToken>`.\n';
  for (const [k, e] of Object.entries(out)) {
    const [method, p] = k.split(' ');
    md += `\n## ${method} ${p}\n\n\`${method} ${e.url}\`\n`;
    if (e.request) md += `\nRequest\n\n\`\`\`json\n${JSON.stringify(e.request, null, 2)}\n\`\`\`\n`;
    md += `\nResponse ${e.status}\n\n\`\`\`json\n${JSON.stringify(e.response, null, 2)}\n\`\`\`\n`;
  }
  fs.writeFileSync(path.join(__dirname, '../docs/API-EXAMPLES.md'), md);
  // eslint-disable-next-line no-console
  console.log(`Wrote ${Object.keys(out).length} examples`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
