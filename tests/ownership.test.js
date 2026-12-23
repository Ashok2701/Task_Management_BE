'use strict';

/** Transfers, dependencies with reasons, comments and mentions, timeline, lifecycle, reviewer, claiming and queues. */
const { resetDb, seedOrg, as, clearTokens, prisma } = require('./helpers');

let org;
let u;
let teams;
const mk = async (user, body) => (await as(user).post('/api/v1/tasks', { confirm_duplicate: true, ...body })).body.data;
const get = async (user, id) => (await as(user).get(`/api/v1/tasks/${id}`)).body.data;
const move = (user, id, status, extra) => as(user).post(`/api/v1/tasks/${id}/status`, { status, ...extra });
const notified = (user, title) => prisma.notifications.count({ where: { employee_id: user.id, title: { contains: title } } });

beforeAll(async () => {
  await resetDb();
  clearTokens();
  org = await seedOrg();
  u = org.users;
  teams = org.teams;
});
afterAll(() => prisma.$disconnect());

describe('Transfer', () => {
  test('moves team and owner, keeps the id, history and creator, and tells the receiving lead', async () => {
    const t = await mk(u.john, { task_title: 'Label print', assigned_to: u.john.id });
    expect((await as(u.john).post(`/api/v1/tasks/${t.task_id}/transfer`, { team_id: teams.x3.team_id })).status).toBe(422); // reason needed
    expect((await as(u.outsider).post(`/api/v1/tasks/${t.task_id}/transfer`, { team_id: teams.x3.team_id, reason: 'Mine' })).status).toBe(404);
    const r = await as(u.john).post(`/api/v1/tasks/${t.task_id}/transfer`, { team_id: teams.x3.team_id, reason: 'Belongs to ERP' });
    expect(r.status).toBe(200);
    expect(r.body.data).toMatchObject({ task_id: t.task_id, task_number: t.task_number, team_id: teams.x3.team_id, assigned_to: null, created_by: u.john.id, status: 'New' });
    expect(await notified(u.x3Lead, t.task_number)).toBe(1);
    const hist = await as(u.x3Lead).get(`/api/v1/tasks/${t.task_id}/transfers`);
    expect(hist.body.data).toHaveLength(1);
    expect(hist.body.data[0]).toMatchObject({ reason: 'Belongs to ERP', from_team: { team_name: 'Full Stack' }, to_team: { team_name: 'X3' } });
    expect((await as(u.john).post(`/api/v1/tasks/${t.task_id}/transfer`, { team_id: teams.x3.team_id, reason: 'Again' })).status).toBe(409);
    // receiving lead assigns, creator still closes
    expect((await as(u.x3Lead).post(`/api/v1/tasks/${t.task_id}/assign`, { employee_id: u.paul.id })).status).toBe(201);
    expect((await move(u.paul, t.task_id, 'Completed')).status).toBe(403);
    expect((await move(u.john, t.task_id, 'Completed')).status).toBe(200);
  });

  test('assigned_to must belong to the receiving team; the previous owner can stay as contributor', async () => {
    const t = await mk(u.john, { task_title: 'Shared work', assigned_to: u.john.id });
    const url = `/api/v1/tasks/${t.task_id}/transfer`;
    expect((await as(u.management).post(url, { team_id: teams.x3.team_id, reason: 'Wrong person', assigned_to: u.outsider.id })).status).toBe(400);
    const r = await as(u.management).post(url, { team_id: teams.x3.team_id, reason: 'Paul leads', assigned_to: u.paul.id, keep_previous_owner: true });
    expect(r.body.data).toMatchObject({ assigned_to: u.paul.id, status: 'Assigned' });
    const roles = Object.fromEntries(r.body.data.participants.employees.map((p) => [p.employee_name, p.roles]));
    expect(roles.Paul).toContain('owner');
    expect(roles.John).toEqual(expect.arrayContaining(['creator', 'contributor']));
    expect(await notified(u.paul, t.task_number)).toBe(1);
  });
});

describe('Dependencies', () => {
  test('reason, acknowledgement by the lead, work in parallel, and completion leaves the task open', async () => {
    const t = await mk(u.john, { task_title: 'ERP sync', assigned_to: u.john.id });
    const add = (body) => as(u.john).post(`/api/v1/tasks/${t.task_id}/dependencies`, body);
    const d1 = (await add({ dependency_team_id: teams.x3.team_id, dependency_description: 'Need X3 endpoint', reason: 'Only X3 has access' })).body.data;
    const d2 = (await add({ dependency_team_id: teams.qa.team_id, allocated_employee_id: u.outsider.id, dependency_description: 'Need test data' })).body.data;
    expect(d1.reason).toBe('Only X3 has access');
    const st = (user, d, status, note) => as(user).post(`/api/v1/dependencies/${d.dependency_id}/status`, { status, note });

    const ack = await st(u.x3Lead, d1, 'Acknowledged');
    expect(ack.status).toBe(200);
    expect(ack.body.data.acknowledger.employee_name).toBe('X3 Lead');
    expect((await st(u.x3Lead, d1, 'In_Progress')).body.error.code).toBe('LEAD_ACCEPTANCE_REQUIRED');
    expect((await as(u.x3Lead).post(`/api/v1/dependencies/${d1.dependency_id}/accept`, { allocated_employee_id: u.paul.id })).status).toBe(200);
    // both teams and the owner work at the same time
    const all = await Promise.all([st(u.paul, d1, 'In_Progress'), st(u.outsider, d2, 'In_Progress'), move(u.john, t.task_id, 'In_Progress')]);
    expect(all.map((r) => r.status)).toEqual([200, 200, 200]);

    const closed = await move(u.john, t.task_id, 'Completed');
    expect(closed.status).toBe(409);
    expect((await get(u.john, t.task_id)).permissions).toMatchObject({ blocking_dependencies: 2 });
    await st(u.paul, d1, 'Completed');
    await st(u.outsider, d2, 'Completed');
    expect((await get(u.john, t.task_id)).status).toBe('In_Progress');
    expect((await move(u.john, t.task_id, 'Completed')).status).toBe(200);
  });
});

describe('Comments, mentions and timeline', () => {
  test('replies, mentions only for people with access, edits and deletes', async () => {
    const t = await mk(u.john, { task_title: 'Discuss me', assigned_to: u.john.id });
    const url = `/api/v1/tasks/${t.task_id}/comments`;
    const leak = await as(u.john).post(url, { comment_text: 'Look', mentions: [u.outsider.id] });
    expect(leak.status).toBe(400);
    expect(await notified(u.outsider, 'mentioned')).toBe(0);
    const c = await as(u.john).post(url, { comment_text: 'Please check', mentions: [u.fsLead.id] });
    expect(c.status).toBe(201);
    expect(await notified(u.fsLead, `mentioned you on ${t.task_number}`)).toBe(1);
    const reply = await as(u.fsLead).post(url, { comment_text: 'Done', parent_comment_id: c.body.data.comment_id });
    expect(reply.body.data.parent_comment_id).toBe(c.body.data.comment_id);
    expect(await notified(u.john, `replied on ${t.task_number}`)).toBe(1);
    expect((await as(u.outsider).get(url)).status).toBe(404);

    const one = `${url}/${c.body.data.comment_id}`;
    expect((await as(u.fsLead).patch(one, { comment_text: 'Hacked' })).status).toBe(403);
    expect((await as(u.john).patch(one, { comment_text: 'Please check today' })).body.data).toMatchObject({ is_edited: true, comment_text: 'Please check today' });
    expect((await as(u.fsLead).del(one)).status).toBe(403);
    expect((await as(u.john).del(one)).status).toBe(204);
    const l = await as(u.john).get(url);
    expect(l.body.data[0]).toMatchObject({ is_deleted: true, comment_text: null });
    expect(l.body.data[0].replies[0].comment_text).toBe('Done');
    const people = await as(u.john).get(`/api/v1/tasks/${t.task_id}/mentionable`);
    expect(people.body.data.map((p) => p.employee_name)).toEqual(['FS Lead', 'John']);
  });

  test('the timeline shows every kind of event once and in order', async () => {
    const t = await mk(u.john, { task_title: 'Whole story', assigned_to: u.john.id });
    const base = `/api/v1/tasks/${t.task_id}`;
    const w = (await as(u.john).post(`${base}/updates`, { update_text: 'Started', hours_spent: 2, progress_percentage: 10 })).body.data;
    const voided = (await as(u.john).post(`${base}/updates`, { update_text: 'Oops', hours_spent: 1 })).body.data;
    await as(u.john).del(`${base}/updates/${voided.task_update_id}`);
    const d = (await as(u.john).post(`${base}/dependencies`, { dependency_team_id: teams.x3.team_id, allocated_employee_id: u.paul.id, dependency_description: 'Need endpoint' })).body.data;
    await as(u.paul).post(`/api/v1/dependencies/${d.dependency_id}/status`, { status: 'Completed' });
    await as(u.john).post(`${base}/comments`, { comment_text: 'Nearly there' });
    await as(u.john).with('post', `/api/v1/attachments/task/${t.task_id}`, (r) => r.attach('files', Buffer.from('hello'), { filename: 'note.txt', contentType: 'text/plain' }));
    await as(u.fsLead).post(`${base}/transfer`, { team_id: teams.x3.team_id, reason: 'X3 finishes', assigned_to: u.paul.id });
    await move(u.paul, t.task_id, 'Ready_for_Testing');
    await move(u.john, t.task_id, 'Completed');
    await move(u.john, t.task_id, 'Reopened', { note: 'Bug found' });

    const r = await as(u.john).get(`${base}/timeline?order=asc&pageSize=100`);
    expect(r.status).toBe(200);
    const ev = r.body.data.map((e) => e.event);
    for (const e of ['task_created', 'assigned', 'work_logged', 'dependency_raised', 'dependency_status_changed', 'commented', 'attachment_added', 'transferred', 'sent_for_verification', 'closed', 'reopened']) expect(ev.filter((x) => x === e).length).toBeGreaterThanOrEqual(1);
    expect(ev[0]).toBe('task_created');
    expect(ev[ev.length - 1]).toBe('reopened');
    expect(ev.filter((e) => e === 'work_logged')).toHaveLength(1); // the voided entry is gone, system notes are not repeated
    const at = r.body.data.map((e) => Date.parse(e.at));
    expect(at).toEqual([...at].sort((a, b) => a - b));
    expect(new Set(r.body.data.map((e) => e.id)).size).toBe(ev.length);
    expect(r.body.data.find((e) => e.id === w.task_update_id).data.hours_spent).toBe(2);
    const some = await as(u.john).get(`${base}/timeline?types=comment,transfer&pageSize=1`);
    expect(some.body.meta).toMatchObject({ total: 2, totalPages: 2 });
    expect(some.body.data).toHaveLength(1);
    expect((await as(u.outsider).get(`${base}/timeline`)).status).toBe(404);
  });
});

describe('Lifecycle and task permissions', () => {
  test('published rules match what the API does', async () => {
    const r = await as(u.john).get('/api/v1/meta/task-lifecycle');
    const statuses = r.body.data.statuses;
    expect(statuses).toHaveLength(11);
    expect(statuses.find((s) => s.status === 'Completed').next).toEqual(['Reopened', 'In_Progress', 'Assigned', 'New']);
    const t = await mk(u.john, { task_title: 'Lifecycle', assigned_to: u.john.id });
    await move(u.john, t.task_id, 'Completed');
    const bad = await move(u.john, t.task_id, 'Blocked', { blocker_reason: 'x' });
    expect(bad.status).toBe(409);
    expect(bad.body.error.code).toBe('INVALID_TRANSITION');
    // every offered transition is accepted, and only those
    const offered = (await get(u.john, t.task_id)).permissions.allowed_transitions.map((x) => x.status);
    expect(offered.sort()).toEqual(['Assigned', 'In_Progress', 'New', 'Reopened']);
    expect((await move(u.john, t.task_id, offered[0])).status).toBe(200);
  });

  test('a reviewer may close, but not while they are the owner', async () => {
    const t = await mk(u.john, { task_title: 'Reviewed work', assigned_to: u.john.id, reviewer_id: u.fsLead.id });
    expect((await as(u.john).patch(`/api/v1/tasks/${t.task_id}`, { reviewer_id: u.john.id })).status).toBe(400);
    await move(u.john, t.task_id, 'Ready_for_Testing');
    expect(await notified(u.fsLead, t.task_number)).toBeGreaterThanOrEqual(1);
    const q = await as(u.fsLead).get('/api/v1/tasks?view=verification');
    expect(q.body.data.map((x) => x.task_id)).toContain(t.task_id);
    expect((await get(u.fsLead, t.task_id)).permissions).toMatchObject({ can_close: true, can_verify: true });
    expect((await move(u.fsLead, t.task_id, 'Completed')).status).toBe(200);

    // created by management, assigned to John: John cannot close it by naming himself reviewer
    const m = await mk(u.management, { task_title: 'From management', team_id: teams.fs.team_id, assigned_to: u.john.id });
    await as(u.john).patch(`/api/v1/tasks/${m.task_id}`, { reviewer_id: u.john.id });
    expect((await move(u.john, m.task_id, 'Completed')).status).toBe(403);
  });

  test('permissions on lists, completion date and date filters', async () => {
    const r = await as(u.john).get('/api/v1/tasks?status=Completed&include_permissions=true&sort=closed_at&order=desc');
    expect(r.body.data.length).toBeGreaterThan(0);
    for (const t of r.body.data) {
      expect(t.completed_at).toBeTruthy();
      expect(t.permissions).toHaveProperty('allowed_transitions');
      expect(t.permissions).toEqual((await get(u.john, t.task_id)).permissions);
    }
    const today = new Date().toISOString().slice(0, 10);
    const inRange = await as(u.john).get(`/api/v1/tasks?completed_from=${today}&completed_to=${today}`);
    expect(inRange.body.meta.total).toBe(r.body.meta.total);
    expect((await as(u.john).get('/api/v1/tasks?completed_to=2020-01-01')).body.meta.total).toBe(0);
  });
});

describe('Claiming and queues', () => {
  test('only one of several simultaneous claims wins', async () => {
    const lena = await prisma.employees.create({ data: { employee_name: 'Lena', email: 'lena@test.local', team_id: teams.fs.team_id } });
    const cred = await prisma.employee_credentials.findUnique({ where: { employee_id: u.john.id } });
    await prisma.employee_credentials.create({ data: { employee_id: lena.employee_id, password_hash: cred.password_hash } });
    const l = { ...lena, id: lena.employee_id };
    const t = await mk(u.management, { task_title: 'Up for grabs', team_id: teams.fs.team_id });
    expect((await as(u.john).get('/api/v1/tasks?view=claimable')).body.data.map((x) => x.task_id)).toContain(t.task_id);
    expect((await as(u.paul).post(`/api/v1/tasks/${t.task_id}/claim`)).status).toBe(404); // other team
    const res = await Promise.all([u.john, l, u.fsLead].map((x) => as(x).post(`/api/v1/tasks/${t.task_id}/claim`)));
    expect(res.map((r) => r.status).sort()).toEqual([200, 409, 409]);
    const winner = res.find((r) => r.status === 200).body.data;
    expect(await prisma.task_assignments.count({ where: { task_id: t.task_id, unassigned_at: null } })).toBe(1);
    expect((await get(u.management, t.task_id)).assigned_to).toBe(winner.assigned_to);
  });

  test('claiming can be switched off', async () => {
    const t = await mk(u.management, { task_title: 'Not claimable', team_id: teams.fs.team_id });
    await as(u.admin).put('/api/v1/settings/task.claimEnabled', { value: false });
    expect((await as(u.john).post(`/api/v1/tasks/${t.task_id}/claim`)).status).toBe(403);
    expect((await get(u.john, t.task_id)).permissions.can_claim).toBe(false);
    await as(u.admin).put('/api/v1/settings/task.claimEnabled', { value: true });
    expect((await get(u.john, t.task_id)).permissions.can_claim).toBe(true);
  });

  test('each queue count equals the list behind it', async () => {
    for (const user of [u.john, u.fsLead, u.x3Lead, u.management]) {
      const q = await as(user).get('/api/v1/queues');
      expect(q.status).toBe(200);
      for (const row of q.body.data) {
        const list = await as(user).get(`/api/v1${row.url}`);
        expect([row.key, list.status, list.body.meta.total]).toEqual([row.key, 200, row.count]);
      }
    }
    const keys = (await as(u.john).get('/api/v1/queues')).body.data.map((r) => r.key);
    expect(keys).not.toContain('team_overdue');
  });
});
