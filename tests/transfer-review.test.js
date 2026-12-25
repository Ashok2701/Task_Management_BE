'use strict';

/**
 * After a transfer: the Team Lead of the receiving team may name themselves as reviewer, and can then
 * verify and close the task. Nobody gets more rights than that. ZZ-TEST data only.
 */
const { prisma, resetDb, seedOrg, as } = require('./helpers');

let u, teams;
const url = (t, s = '') => `/api/v1/tasks/${t.task_id}${s}`;
const status = (user, t, to, extra) => as(user).post(url(t, '/status'), { status: to, ...extra });
const permissions = async (user, t) => (await as(user).get(url(t))).body.data.permissions;
const moves = async (user, t) => (await permissions(user, t)).allowed_transitions.map((x) => x.status);

/** John's task goes from Full Stack to X3, where its lead gives it to Paul. */
async function transferred() {
  const made = await as(u.john).post('/api/v1/tasks', { task_title: `ZZ-TEST transfer ${Math.random()}`, assigned_to: u.john.id, confirm_duplicate: true });
  const t = made.body.data;
  expect((await as(u.john).post(url(t, '/transfer'), { team_id: teams.x3.team_id, reason: 'ZZ-TEST' })).status).toBe(200);
  expect((await as(u.x3Lead).post(url(t, '/assign'), { employee_id: u.paul.id })).status).toBe(201);
  return t;
}

beforeAll(async () => {
  await resetDb();
  ({ users: u, teams } = await seedOrg());
});
afterAll(() => prisma.$disconnect());

test('the receiving Team Lead becomes reviewer, verifies and closes', async () => {
  const t = await transferred();
  // before: may move the work along and name a reviewer, but not close
  expect(await permissions(u.x3Lead, t)).toMatchObject({ can_set_reviewer: true, can_close: false, can_verify: false });
  expect(await moves(u.x3Lead, t)).not.toContain('Completed');
  expect((await status(u.x3Lead, t, 'Completed')).status).toBe(403);

  expect((await as(u.x3Lead).patch(url(t), { reviewer_id: u.x3Lead.id })).status).toBe(200);
  expect(await permissions(u.x3Lead, t)).toMatchObject({ can_close: true });
  expect((await status(u.paul, t, 'In_Progress')).status).toBe(200);
  expect((await status(u.paul, t, 'Completed')).status).toBe(403); // the person who did the work hands it back
  expect((await status(u.paul, t, 'Ready_for_Testing')).status).toBe(200);
  expect(await prisma.notifications.count({ where: { employee_id: u.x3Lead.id, related_entity_id: t.task_id, title: { contains: 'verif', mode: 'insensitive' } } })).toBeGreaterThan(0);
  expect(await permissions(u.x3Lead, t)).toMatchObject({ can_verify: true });
  expect((await status(u.x3Lead, t, 'Testing')).status).toBe(200);
  expect((await status(u.x3Lead, t, 'Completed')).status).toBe(200);
  const row = await prisma.tasks.findUnique({ where: { task_id: t.task_id } });
  expect(row).toMatchObject({ status: 'Completed', closed_by: u.x3Lead.id, created_by: u.john.id, reviewer_id: u.x3Lead.id, assigned_to: u.paul.id, task_number: t.task_number });
  expect((await as(u.x3Lead).get(url(t, '/transfers'))).body.data).toHaveLength(1);
  expect((await status(u.x3Lead, t, 'Reopened')).status).toBe(200); // a reviewer may also reject it later
});

test('nobody else gains the right', async () => {
  const t = await transferred();
  for (const user of [u.paul, u.fsLead, u.outsider]) expect((await as(user).patch(url(t), { reviewer_id: user.id })).status).not.toBe(200);
  expect((await prisma.tasks.findUnique({ where: { task_id: t.task_id } })).reviewer_id).toBeNull();
  // the lead of the giving team is out once the task has left it
  expect((await status(u.fsLead, t, 'Completed')).status).toBeGreaterThanOrEqual(403);
  // the creator can always verify and close
  expect(await permissions(u.john, t)).toMatchObject({ can_close: true });
});

test('a lead who does the work cannot sign it off as reviewer', async () => {
  const t = await transferred();
  expect((await as(u.x3Lead).patch(url(t), { reviewer_id: u.x3Lead.id })).status).toBe(200);
  await as(u.x3Lead).post(url(t, '/assign'), { employee_id: u.x3Lead.id });
  expect((await status(u.x3Lead, t, 'Completed')).status).toBe(403);
  const own = await transferred();
  await as(u.x3Lead).post(url(own, '/assign'), { employee_id: u.x3Lead.id });
  expect((await as(u.x3Lead).patch(url(own), { reviewer_id: u.x3Lead.id })).status).toBe(400);
});

test('open dependencies still block closing, also for the reviewer', async () => {
  const t = await transferred();
  await as(u.x3Lead).patch(url(t), { reviewer_id: u.x3Lead.id });
  const dep = await as(u.x3Lead).post(url(t, '/dependencies'), { dependency_team_id: teams.qa.team_id, dependency_description: 'ZZ-TEST' });
  expect(dep.status).toBe(201);
  const refused = await status(u.x3Lead, t, 'Completed');
  expect([refused.status, refused.body.error.code]).toEqual([409, 'TASK_HAS_OPEN_ITEMS']);
  await as(u.management).post(`/api/v1/dependencies/${dep.body.data.dependency_id}/status`, { status: 'Cancelled', note: 'ZZ-TEST' });
  expect((await status(u.x3Lead, t, 'Completed')).status).toBe(200);
});
