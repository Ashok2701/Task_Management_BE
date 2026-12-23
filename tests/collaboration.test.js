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
      task_title: 'Coke dashboard KPIs',
      task_description: 'Build KPI dashboard',
      client_id: org.client.client_id,
      assigned_to: org.users.john.id,
      task_date: '2019-12-20',
      due_date: '2020-01-01',
    })
  ).body.data;
});
afterAll(() => prisma.$disconnect());

describe('Notifications', () => {
  test('unread count, list, mark read, archive, mark all read – scoped to the current employee', async () => {
    await as(org.users.fsLead).post(`/api/v1/tasks/${task.task_id}/assign`, { employee_id: org.users.paul.id, primary: false });
    const count = await as(org.users.paul).get('/api/v1/notifications/unread-count');
    expect(count.body.data.unread).toBeGreaterThan(0);
    const list = await as(org.users.paul).get('/api/v1/notifications?status=Unread');
    expect(list.body.meta.unread).toBe(count.body.data.unread);
    const id = list.body.data[0].notification_id;

    const other = await as(org.users.john).post('/api/v1/notifications/read', { ids: [id] });
    expect(other.body.data.updated).toBe(0);
    const mine = await as(org.users.paul).post('/api/v1/notifications/read', { ids: [id] });
    expect(mine.body.data.updated).toBe(1);
    expect((await as(org.users.paul).post('/api/v1/notifications/archive', { ids: [id] })).body.data.updated).toBe(1);
    await as(org.users.paul).post('/api/v1/notifications/read-all');
    expect((await as(org.users.paul).get('/api/v1/notifications/unread-count')).body.data.unread).toBe(0);
  });

  test('preferences: turning in-app off for an event stops those notifications', async () => {
    const prefs = await as(org.users.paul).get('/api/v1/notifications/preferences');
    expect(prefs.body.data.find((p) => p.event_key === 'task.assigned').in_app_enabled).toBe(true);
    const set = await as(org.users.paul).put('/api/v1/notifications/preferences/task.assigned', { in_app_enabled: false });
    expect(set.status).toBe(200);
    const before = await prisma.notifications.count({ where: { employee_id: org.users.paul.id } });
    const t = (await as(org.users.management).post('/api/v1/tasks', { task_title: 'Paul pref check', task_description: 'n/a', assigned_to: org.users.paul.id })).body.data;
    expect(t.task_id).toBeDefined();
    expect(await prisma.notifications.count({ where: { employee_id: org.users.paul.id } })).toBe(before);
  });

  test('overdue reminders notify assignee and team lead, once per window', async () => {
    const r1 = await runOverdueCheck();
    expect(r1.tasks).toBeGreaterThanOrEqual(1);
    const n = await prisma.notifications.findMany({ where: { related_entity_id: task.task_id, title: { endsWith: 'is overdue' } } });
    expect(n.map((x) => x.employee_id)).toEqual(expect.arrayContaining([org.users.john.id, org.users.fsLead.id]));
    const r2 = await runOverdueCheck();
    expect(r2.tasks).toBe(0);
  });
});

describe('Daily work submissions', () => {
  const today = new Date().toISOString().slice(0, 10);

  test('submit, replace same day, and task updates flow to the main task', async () => {
    const body = {
      completed_work: 'Built KPI tiles',
      work_in_progress: 'Drill-downs',
      plan_for_tomorrow: 'Filters',
      task_updates: [{ task_id: task.task_id, update_text: 'Built KPI tiles', progress_percentage: 40, hours_spent: 5 }],
    };
    const res = await as(org.users.john).post('/api/v1/submissions', body);
    expect(res.status).toBe(201);
    expect(res.body.data.task_updates).toHaveLength(1);
    expect(Number((await prisma.tasks.findUnique({ where: { task_id: task.task_id } })).percentage_completed)).toBe(40);

    const again = await as(org.users.john).post('/api/v1/submissions', { completed_work: 'Updated' });
    expect(again.body.data.submission_id).toBe(res.body.data.submission_id);
    expect(again.body.data.work_in_progress).toBeNull();
    expect(await prisma.daily_submissions.count({ where: { employee_id: org.users.john.id } })).toBe(1);
  });

  test('empty submissions, hours > 24 and future dates are rejected', async () => {
    expect((await as(org.users.john).post('/api/v1/submissions', {})).status).toBe(422);
    const over = await as(org.users.john).post('/api/v1/submissions', {
      completed_work: 'x',
      task_updates: [
        { task_id: task.task_id, update_text: 'a', hours_spent: 20 },
        { task_id: task.task_id, update_text: 'b', hours_spent: 5 },
      ],
    });
    expect(over.status).toBe(422);
    expect((await as(org.users.john).post('/api/v1/submissions', { submission_date: '2099-01-01', completed_work: 'x' })).status).toBe(400);
  });

  test('team lead sees the team and lists missing submissions; other teams cannot', async () => {
    const lead = await as(org.users.fsLead).get('/api/v1/submissions');
    expect(lead.body.data.length).toBe(1);
    const x3 = await as(org.users.x3Lead).get('/api/v1/submissions');
    expect(x3.body.data.length).toBe(0);
    expect((await as(org.users.paul).get(`/api/v1/submissions/${lead.body.data[0].submission_id}`)).status).toBe(404);

    const missing = await as(org.users.x3Lead).get(`/api/v1/submissions/missing?date=${today}`);
    expect(missing.body.data.employees.map((u) => u.employee_id)).toEqual(expect.arrayContaining([org.users.paul.id]));
    expect((await as(org.users.john).get(`/api/v1/submissions/missing?date=${today}`)).status).toBe(403);
  });
});

describe('Meetings, calls and action items', () => {
  let meeting;

  test('create meeting with participants and action items; invitees and owners notified', async () => {
    const res = await as(org.users.fsLead).post('/api/v1/meetings', {
      subject: 'Coke weekly sync',
      client_id: org.client.client_id,
      starts_at: new Date(Date.now() + 3600000).toISOString(),
      meeting_url: 'https://meet.example.com/coke',
      participant_ids: [org.users.john.id, org.users.paul.id],
      action_items: [{ action_description: 'Share revised SKU list with X3', assigned_to: org.users.paul.id }],
    });
    expect(res.status).toBe(201);
    meeting = res.body.data;
    expect(meeting.meeting_participants).toHaveLength(3); // organizer + 2
    const invites = await prisma.notifications.count({ where: { related_entity_id: meeting.meeting_id } });
    expect(invites).toBe(2);
    const ai = await prisma.notifications.count({ where: { related_entity_type: 'meeting_action_item', employee_id: org.users.paul.id } });
    expect(ai).toBe(1);
  });

  test('ends_at before starts_at is rejected', async () => {
    const res = await as(org.users.fsLead).post('/api/v1/meetings', {
      subject: 'Bad times',
      starts_at: '2027-01-01T10:00:00Z',
      ends_at: '2027-01-01T09:00:00Z',
    });
    expect(res.status).toBe(422);
  });

  test('non-participants cannot see the meeting', async () => {
    expect((await as(org.users.outsider).get(`/api/v1/meetings/${meeting.meeting_id}`)).status).toBe(404);
    expect((await as(org.users.management).get(`/api/v1/meetings/${meeting.meeting_id}`)).status).toBe(200);
  });

  test('participants cannot edit; anyone attending records minutes; attendance is self-only for participants', async () => {
    expect((await as(org.users.john).patch(`/api/v1/meetings/${meeting.meeting_id}`, { subject: 'Renamed sync' })).status).toBe(403);
    const m = await as(org.users.john).put(`/api/v1/meetings/${meeting.meeting_id}/minutes`, { minutes_text: 'Agreed SKU cutover' });
    expect(m.body.data.meeting_minutes.minutes_text).toBe('Agreed SKU cutover');
    const bad = await as(org.users.john).post(`/api/v1/meetings/${meeting.meeting_id}/attendance`, {
      attendees: [{ employee_id: org.users.paul.id, attendance_status: 'Absent' }],
    });
    expect(bad.status).toBe(403);
    const ok = await as(org.users.john).post(`/api/v1/meetings/${meeting.meeting_id}/attendance`, {
      attendees: [{ employee_id: org.users.john.id, attendance_status: 'attended' }],
    });
    expect(ok.body.data.meeting_participants.find((p) => p.employee_id === org.users.john.id).attendance_status).toBe('Attended');
  });

  test('action item owner sees it in their list and can complete it', async () => {
    const mine = await as(org.users.paul).get('/api/v1/action-items/mine');
    const item = mine.body.data[0];
    expect(item.action_description).toMatch(/SKU/);
    const done = await as(org.users.paul).patch(`/api/v1/action-items/${item.action_item_id}`, { completed: true });
    expect(done.body.data.completed_at).not.toBeNull();
    expect((await as(org.users.paul).get('/api/v1/action-items/mine')).body.data).toHaveLength(0);
  });

  test('convert an action item into a main task (linked, source Meeting) only once', async () => {
    const add = await as(org.users.john).post(`/api/v1/meetings/${meeting.meeting_id}/action-items`, {
      action_description: 'Prepare Coke UAT test scripts',
      assigned_to: org.users.john.id,
    });
    expect(add.status).toBe(201);
    const conv = await as(org.users.john).post(`/api/v1/action-items/${add.body.data.action_item_id}/convert-to-task`, { priority: 'High' });
    expect(conv.status).toBe(201);
    expect(conv.body.data.source).toBe('Meeting');
    expect(conv.body.data.client.client_id).toBe(org.client.client_id);
    const again = await as(org.users.john).post(`/api/v1/action-items/${add.body.data.action_item_id}/convert-to-task`, {});
    expect(again.status).toBe(409);
  });

  test('log a call and turn it into a task (source Call)', async () => {
    const call = await as(org.users.john).post('/api/v1/calls', {
      subject: 'Coke: printer offline at Pune plant',
      call_direction: 'inbound',
      contact_name: 'Ravi (Coke IT)',
      call_started_at: new Date().toISOString(),
      duration_seconds: 420,
      client_id: org.client.client_id,
      notes: 'Label printer not reachable since morning',
    });
    expect(call.status).toBe(201);
    expect(call.body.data.call_direction).toBe('Inbound');
    expect((await as(org.users.outsider).get(`/api/v1/calls/${call.body.data.call_id}`)).status).toBe(404);
    const t = await as(org.users.john).post(`/api/v1/calls/${call.body.data.call_id}/convert-to-task`, { assigned_to: org.users.john.id });
    expect(t.status).toBe(201);
    expect(t.body.data.source).toBe('Call');
    expect((await prisma.calls.findUnique({ where: { call_id: call.body.data.call_id } })).task_id).toBe(t.body.data.task_id);
  });
});
