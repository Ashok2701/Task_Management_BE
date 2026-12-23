'use strict';

/** Who may create a task for whom: directly, and by converting a call or a meeting action item. */
const { resetDb, seedOrg, as, clearTokens, prisma } = require('./helpers');

let u;
let teams;
let scrum;
const create = (user, body) => as(user).post('/api/v1/tasks', { task_title: 'Scope check', confirm_duplicate: true, ...body });
const refused = (res, code) => {
  expect(res.status).toBe(403);
  expect(res.body.error.code).toBe(code);
};

beforeAll(async () => {
  await resetDb();
  clearTokens();
  const org = await seedOrg();
  u = org.users;
  teams = org.teams;
  // Olga (QA) becomes Scrum Master of Full Stack: she may look at the team, not hand out its work
  const role = await prisma.roles.create({ data: { role_name: 'Scrum Master' } });
  await prisma.employee_roles.updateMany({ where: { employee_id: u.outsider.id }, data: { role_id: role.role_id } });
  scrum = u.outsider;
});
afterAll(() => prisma.$disconnect());

test('an employee creates tasks only for themselves, or unassigned, in their own team', async () => {
  const own = await create(u.john, { assigned_to: u.john.id, team_id: teams.fs.team_id });
  expect(own.status).toBe(201);
  expect(own.body.data).toMatchObject({ assigned_to: u.john.id, team_id: teams.fs.team_id });
  const queue = await create(u.john, {});
  expect(queue.status).toBe(201);
  expect(queue.body.data).toMatchObject({ assigned_to: null, team_id: teams.fs.team_id });

  const before = await prisma.tasks.count();
  const reported = await create(u.john, { team_id: teams.x3.team_id, assigned_to: u.paul.id });
  refused(reported, 'TEAM_OUT_OF_SCOPE');
  expect(reported.body.error.details.allowed_team_ids).toEqual([teams.fs.team_id]);
  refused(await create(u.john, { team_id: teams.x3.team_id }), 'TEAM_OUT_OF_SCOPE');
  refused(await create(u.john, { team_id: teams.x3.team_id, assigned_to: u.john.id }), 'TEAM_OUT_OF_SCOPE');
  refused(await create(u.john, { assigned_to: u.paul.id }), 'TEAM_OUT_OF_SCOPE'); // the team follows the assignee
  refused(await create(u.john, { team_id: teams.fs.team_id, assigned_to: u.paul.id }), 'ASSIGNEE_OUT_OF_SCOPE');
  refused(await create(u.john, { assigned_to: u.fsLead.id }), 'ASSIGNEE_OUT_OF_SCOPE'); // same team, other person
  expect(await prisma.tasks.count()).toBe(before);
});

test('a Scrum Master has the same limits as an employee', async () => {
  expect((await create(scrum, { assigned_to: scrum.id })).status).toBe(201);
  refused(await create(scrum, { team_id: teams.fs.team_id }), 'TEAM_OUT_OF_SCOPE');
  refused(await create(scrum, { team_id: teams.qa.team_id, assigned_to: u.john.id }), 'ASSIGNEE_OUT_OF_SCOPE');
});

test('leads create tasks for the people and teams they lead, Management and above for everyone', async () => {
  expect((await create(u.fsLead, { assigned_to: u.john.id })).status).toBe(201);
  refused(await create(u.fsLead, { team_id: teams.x3.team_id, assigned_to: u.paul.id }), 'TEAM_OUT_OF_SCOPE');
  refused(await create(u.fsLead, { team_id: teams.fs.team_id, assigned_to: u.paul.id }), 'ASSIGNEE_OUT_OF_SCOPE');
  expect((await create(u.deptHead, { team_id: teams.fs.team_id, assigned_to: u.john.id })).status).toBe(201);
  refused(await create(u.deptHead, { team_id: teams.x3.team_id }), 'TEAM_OUT_OF_SCOPE');
  for (const user of [u.management, u.opsAdmin, u.admin]) {
    expect((await create(user, { team_id: teams.x3.team_id, assigned_to: u.paul.id })).status).toBe(201);
  }
});

test('converting a call or an action item follows the same rule', async () => {
  const call = await as(u.john).post('/api/v1/calls', { subject: 'Scope call', call_started_at: new Date().toISOString() });
  expect(call.status).toBe(201);
  const convertCall = (body) => as(u.john).post(`/api/v1/calls/${call.body.data.call_id}/convert-to-task`, { confirm_duplicate: true, ...body });
  refused(await convertCall({ team_id: teams.x3.team_id, assigned_to: u.paul.id }), 'TEAM_OUT_OF_SCOPE');
  expect((await convertCall({ assigned_to: u.john.id })).status).toBe(201); // the refused attempt left the call open

  const start = new Date();
  const meeting = await as(u.john).post('/api/v1/meetings', {
    subject: 'Scope meeting', starts_at: start.toISOString(), ends_at: new Date(+start + 3600e3).toISOString(), participants: [{ employee_id: u.paul.id }],
  });
  expect(meeting.status).toBe(201);
  const item = await as(u.john).post(`/api/v1/meetings/${meeting.body.data.meeting_id}/action-items`, { action_description: 'Paul checks the export', assigned_to: u.paul.id });
  expect(item.status).toBe(201);
  const convertItem = (user) => as(user).post(`/api/v1/action-items/${item.body.data.action_item_id}/convert-to-task`, { confirm_duplicate: true });
  refused(await convertItem(u.john), 'TEAM_OUT_OF_SCOPE');
  expect((await convertItem(u.paul)).status).toBe(201); // Paul can take his own item
});

test('an employee cannot hand their own task to somebody else afterwards, except by a transfer with a reason', async () => {
  const { task_id: id } = (await create(u.john, { assigned_to: u.john.id })).body.data;
  const assign = (user, body) => as(user).post(`/api/v1/tasks/${id}/assign`, body);
  refused(await assign(u.john, { employee_id: u.paul.id }), 'ASSIGNEE_OUT_OF_SCOPE');
  refused(await assign(u.john, { employee_id: u.fsLead.id }), 'ASSIGNEE_OUT_OF_SCOPE');
  refused(await assign(u.john, { employee_id: u.paul.id, primary: false }), 'ASSIGNEE_OUT_OF_SCOPE');
  expect((await prisma.tasks.findUnique({ where: { task_id: id } })).assigned_to).toBe(u.john.id);
  expect((await assign(u.john, { employee_id: u.fsLead.id, primary: false })).status).toBe(201); // a colleague may help

  const queued = (await create(u.john, {})).body.data.task_id;
  expect((await as(u.john).post(`/api/v1/tasks/${queued}/assign`, { employee_id: u.john.id })).status).toBe(201);

  const dep = await as(u.john).post(`/api/v1/tasks/${id}/dependencies`, { dependency_team_id: teams.x3.team_id, allocated_employee_id: u.paul.id, dependency_description: 'Need the X3 export' });
  expect(dep.status).toBe(201);
  const moved = await as(u.john).post(`/api/v1/tasks/${queued}/transfer`, { team_id: teams.x3.team_id, assigned_to: u.paul.id, reason: 'Belongs to X3' });
  expect(moved.status).toBe(200);
  expect(moved.body.data.assigned_to).toBe(u.paul.id);
});

test('task_create_team_ids tells the app which teams to offer', async () => {
  const of = async (user) => {
    const [me, modules] = [await as(user).get('/api/v1/auth/me'), await as(user).get('/api/v1/me/modules')];
    expect(modules.body.data.task_create_team_ids).toEqual((me.body.data || me.body).task_create_team_ids);
    return modules.body.data.task_create_team_ids;
  };
  expect(await of(u.john)).toEqual([teams.fs.team_id]);
  expect(await of(scrum)).toEqual([teams.qa.team_id]);
  expect(await of(u.fsLead)).toEqual([teams.fs.team_id]);
  expect(await of(u.management)).toBeNull();
});

test('a request that cannot be read gets a JSON answer, not a 500', async () => {
  const res = await as(u.john).get('/api/v1/tasks/%E0%A4%A');
  expect(res.status).toBe(400);
  expect(res.body.error.code).toBe('BAD_REQUEST');
});
