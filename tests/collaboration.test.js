'use strict';

const { resetDb, seedOrg, as, clearTokens, prisma } = require('./helpers');
const { runOverdueCheck } = require('../src/jobs/overdue.job');

let org;
let task;
beforeAll(async () => {
  await resetDb();
  clearTokens();
  org = await seedOrg();
  task = (
    await as(org.users.john).post('/api/v1/tasks', {
      title: 'Coke dashboard KPIs',
      description: 'Build KPI dashboard',
      clientId: org.client.id,
      assignedToId: org.users.john.id,
      dueDate: '2020-01-01',
    })
  ).body.data;
});
afterAll(() => prisma.$disconnect());

describe('Notifications', () => {
  test('unread count, list, mark read, mark all read – scoped to the current user', async () => {
    await as(org.users.fsLead).post(`/api/v1/tasks/${task.id}/assign`, { assigneeId: org.users.paul.id, role: 'REVIEWER' });
    const count = await as(org.users.paul).get('/api/v1/notifications/unread-count');
    expect(count.body.data.unread).toBeGreaterThan(0);
    const list = await as(org.users.paul).get('/api/v1/notifications?unreadOnly=true');
    expect(list.body.meta.unread).toBe(count.body.data.unread);
    const id = list.body.data[0].id;

    // someone else cannot mark Paul's notification
    const other = await as(org.users.john).post('/api/v1/notifications/read', { ids: [id] });
    expect(other.body.data.updated).toBe(0);

    const mine = await as(org.users.paul).post('/api/v1/notifications/read', { ids: [id] });
    expect(mine.body.data.updated).toBe(1);
    await as(org.users.paul).post('/api/v1/notifications/read-all');
    expect((await as(org.users.paul).get('/api/v1/notifications/unread-count')).body.data.unread).toBe(0);
  });

  test('overdue reminders notify assignee and team lead, once per window', async () => {
    const r1 = await runOverdueCheck();
    expect(r1.tasks).toBeGreaterThanOrEqual(1);
    const n = await prisma.notification.findMany({ where: { entityId: task.id, type: 'TASK_OVERDUE' } });
    expect(n.map((x) => x.userId)).toEqual(expect.arrayContaining([org.users.john.id, org.users.fsLead.id]));
    const r2 = await runOverdueCheck();
    expect(r2.tasks).toBe(0);
  });

  test('external deliveries are not queued while channels are disabled', async () => {
    expect(await prisma.notificationDelivery.count()).toBe(0);
  });
});

describe('Daily work submissions', () => {
  test('submit, update same day, and progress flows to the main task', async () => {
    const body = {
      workDate: new Date().toISOString().slice(0, 10),
      summary: 'Dashboard work',
      items: [
        { taskId: task.id, description: 'Built KPI tiles', hours: 5, percentComplete: 40 },
        { description: 'Team standup', hours: 0.5 },
      ],
    };
    const res = await as(org.users.john).post('/api/v1/submissions', body);
    expect(res.status).toBe(201);
    expect(Number(res.body.data.totalHours)).toBe(5.5);
    expect((await prisma.task.findUnique({ where: { id: task.id } })).percentComplete).toBe(40);

    const again = await as(org.users.john).post('/api/v1/submissions', { ...body, summary: 'Updated' });
    expect(again.body.data.id).toBe(res.body.data.id);
    expect(await prisma.dailySubmission.count({ where: { userId: org.users.john.id } })).toBe(1);
  });

  test('hours > 24 and future dates are rejected', async () => {
    const over = await as(org.users.john).post('/api/v1/submissions', {
      workDate: '2026-01-05',
      summary: 'x',
      items: [{ description: 'a', hours: 20 }, { description: 'b', hours: 5 }],
    });
    expect(over.status).toBe(422);
    const future = await as(org.users.john).post('/api/v1/submissions', {
      workDate: '2099-01-01',
      summary: 'x',
      items: [{ description: 'a', hours: 1 }],
    });
    expect(future.status).toBe(400);
  });

  test('team lead sees the team, reviews, and lists missing submissions; other teams cannot', async () => {
    const date = new Date().toISOString().slice(0, 10);
    const lead = await as(org.users.fsLead).get('/api/v1/submissions');
    expect(lead.body.data.length).toBe(1);
    const x3 = await as(org.users.x3Lead).get('/api/v1/submissions');
    expect(x3.body.data.length).toBe(0);
    const paul = await as(org.users.paul).get(`/api/v1/submissions/${lead.body.data[0].id}`);
    expect(paul.status).toBe(404);

    const rev = await as(org.users.fsLead).post(`/api/v1/submissions/${lead.body.data[0].id}/review`, {
      status: 'REVIEWED',
      comment: 'Good',
    });
    expect(rev.status).toBe(200);
    const locked = await as(org.users.john).post('/api/v1/submissions', {
      workDate: date,
      summary: 'late change',
      items: [{ description: 'a', hours: 1 }],
    });
    expect(locked.status).toBe(409);

    const missing = await as(org.users.x3Lead).get(`/api/v1/submissions/missing?date=${date}`);
    expect(missing.body.data.map((u) => u.id)).toEqual(expect.arrayContaining([org.users.paul.id]));
    expect((await as(org.users.john).get(`/api/v1/submissions/missing?date=${date}`)).status).toBe(403);
  });
});

describe('Calls, meetings and action items', () => {
  let meeting;

  test('create meeting with participants and action items; invitees and owners notified', async () => {
    const res = await as(org.users.fsLead).post('/api/v1/meetings', {
      title: 'Coke weekly sync',
      type: 'CALL',
      clientId: org.client.id,
      scheduledAt: new Date(Date.now() + 3600000).toISOString(),
      participantIds: [org.users.john.id, org.users.paul.id],
      actionItems: [{ description: 'Share revised SKU list with X3', ownerId: org.users.paul.id }],
    });
    expect(res.status).toBe(201);
    meeting = res.body.data;
    expect(meeting.participants).toHaveLength(2);
    const invites = await prisma.notification.count({ where: { entityId: meeting.id, type: 'MEETING_INVITE' } });
    expect(invites).toBe(2);
    const ai = await prisma.notification.count({
      where: { entityId: meeting.id, type: 'ACTION_ITEM_ASSIGNED', userId: org.users.paul.id },
    });
    expect(ai).toBe(1);
  });

  test('non-participants cannot see the meeting', async () => {
    expect((await as(org.users.outsider).get(`/api/v1/meetings/${meeting.id}`)).status).toBe(404);
    expect((await as(org.users.management).get(`/api/v1/meetings/${meeting.id}`)).status).toBe(200);
  });

  test('participants cannot edit the meeting; organizer records minutes', async () => {
    expect((await as(org.users.john).patch(`/api/v1/meetings/${meeting.id}`, { minutes: 'x' })).status).toBe(403);
    const ok = await as(org.users.fsLead).patch(`/api/v1/meetings/${meeting.id}`, {
      minutes: 'Agreed SKU cutover',
      status: 'COMPLETED',
    });
    expect(ok.status).toBe(200);
  });

  test('action item owner sees it in their list and may only change status', async () => {
    const mine = await as(org.users.paul).get('/api/v1/action-items/mine');
    const item = mine.body.data[0];
    expect(item.description).toMatch(/SKU/);
    expect((await as(org.users.paul).patch(`/api/v1/action-items/${item.id}`, { ownerId: org.users.john.id })).status).toBe(403);
    expect((await as(org.users.paul).patch(`/api/v1/action-items/${item.id}`, { status: 'IN_PROGRESS' })).status).toBe(200);
  });

  test('convert an action item into a main task (linked, source=MEETING) only once', async () => {
    const add = await as(org.users.john).post(`/api/v1/meetings/${meeting.id}/action-items`, {
      description: 'Prepare Coke UAT test scripts',
      ownerId: org.users.john.id,
    });
    expect(add.status).toBe(201);
    const conv = await as(org.users.john).post(`/api/v1/action-items/${add.body.data.id}/convert-to-task`, {
      priority: 'HIGH',
    });
    expect(conv.status).toBe(201);
    expect(conv.body.data.source).toBe('MEETING');
    expect(conv.body.data.client.id).toBe(org.client.id);
    const again = await as(org.users.john).post(`/api/v1/action-items/${add.body.data.id}/convert-to-task`, {});
    expect(again.status).toBe(409);
  });
});
