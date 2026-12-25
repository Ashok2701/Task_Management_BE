'use strict';

/** Work logs and daily submissions: one set of hours, safe retries, audited corrections, daily status. */
const { randomUUID } = require('crypto');
const { resetDb, seedOrg, as, clearTokens, prisma } = require('./helpers');
const { businessDate, addDays, asDate } = require('../src/utils/dates');

let org;
let u;
let task;
let task2;
const today = businessDate();
const yesterday = addDays(today, -1);
const mk = async (user, body) => (await as(user).post('/api/v1/tasks', { confirm_duplicate: true, ...body })).body.data;
const hoursOn = async (user, day) => {
  const r = await as(user).get(`/api/v1/work-logs/summary?from=${day}&to=${day}&group_by=employee&employee_id=${user.id}`);
  expect(r.status).toBe(200);
  return r.body.data.total_hours;
};

beforeAll(async () => {
  await resetDb();
  clearTokens();
  org = await seedOrg();
  u = org.users;
  task = await mk(u.john, { task_title: 'Invoice export', assigned_to: u.john.id, client_id: org.client.client_id });
  task2 = await mk(u.john, { task_title: 'Route planner', assigned_to: u.john.id });
});
beforeEach(async () => {
  await prisma.task_updates.deleteMany();
  await prisma.daily_submissions.deleteMany();
});
afterAll(() => prisma.$disconnect());

const log = (user, t, body) => as(user).post(`/api/v1/tasks/${t.task_id}/updates`, body);

describe('Work entries', () => {
  test('several entries per task and day, for an earlier work date, with blockers and next action', async () => {
    const a = await log(u.john, task, { update_text: 'Mapping', hours_spent: 2, work_date: yesterday, blockers: 'Waiting for VPN', next_action: 'Test import' });
    const b = await log(u.john, task, { update_text: 'Validation', hours_spent: 1.5, work_date: yesterday });
    expect([a.status, b.status]).toEqual([201, 201]);
    expect(a.body.data.work_date.slice(0, 10)).toBe(yesterday);
    expect(a.body.data.created_at.slice(0, 10)).not.toBe(yesterday);
    expect(a.body.data).toMatchObject({ blockers: 'Waiting for VPN', next_action: 'Test import' });
    expect(await hoursOn(u.john, yesterday)).toBe(3.5);
    expect(await hoursOn(u.john, today)).toBe(0);
  });

  test('a retry with the same client_entry_id returns the first entry, also when sent in parallel', async () => {
    const body = { update_text: 'Same request', hours_spent: 3, client_entry_id: randomUUID() };
    const res = await Promise.all([1, 2, 3, 4].map(() => log(u.john, task, body)));
    expect(res.map((r) => r.status)).toEqual([201, 201, 201, 201]);
    expect(new Set(res.map((r) => r.body.data.task_update_id)).size).toBe(1);
    expect(await hoursOn(u.john, today)).toBe(3);
    const other = await log(u.john, task2, body);
    expect(other.status).toBe(409);
    expect(other.body.error.code).toBe('IDEMPOTENCY_KEY_REUSED');
  });

  test('a day cannot exceed 24 hours, even with parallel requests', async () => {
    await log(u.john, task, { update_text: 'Long day', hours_spent: 14 });
    const res = await Promise.all([1, 2].map((i) => log(u.john, task2, { update_text: `More ${i}`, hours_spent: 8 })));
    expect(res.map((r) => r.status).sort()).toEqual([201, 409]);
    expect(res.find((r) => r.status === 409).body.error.code).toBe('DAILY_HOURS_EXCEEDED');
    expect(await hoursOn(u.john, today)).toBe(22);
  });

  test('future dates are refused, old dates only for the employee themselves', async () => {
    expect((await log(u.john, task, { update_text: 'Tomorrow', work_date: addDays(today, 1) })).status).toBe(400);
    expect((await log(u.john, task, { update_text: 'Long ago', work_date: addDays(today, -40) })).status).toBe(400);
  });

  test('a late entry for an older day does not turn progress back', async () => {
    await log(u.john, task, { update_text: 'Now', progress_percentage: 60 });
    await log(u.john, task, { update_text: 'Forgot this', progress_percentage: 20, work_date: yesterday });
    const t = await as(u.john).get(`/api/v1/tasks/${task.task_id}`);
    expect(Number(t.body.data.percentage_completed)).toBe(60);
  });

  test('corrections keep before and after, tell the author, and are limited to author, lead and management', async () => {
    const e = (await log(u.john, task, { update_text: 'Typo', hours_spent: 8 })).body.data;
    const url = `/api/v1/tasks/${task.task_id}/updates/${e.task_update_id}`;
    expect((await as(u.paul).patch(url, { hours_spent: 1 })).status).toBe(404); // cannot even see the task
    const own = await as(u.john).patch(url, { hours_spent: 6, correction_reason: 'Lunch counted twice' });
    expect(own.status).toBe(200);
    expect(Number(own.body.data.hours_spent)).toBe(6);
    expect((await as(u.fsLead).patch(url, { hours_spent: 5 })).status).toBe(200);
    expect(await hoursOn(u.john, today)).toBe(5);

    const h = await as(u.john).get(`${url}/history`);
    expect(h.body.data.corrections).toHaveLength(2);
    expect(h.body.data.corrections[0]).toMatchObject({ action: 'WORK_LOG_CORRECT', old_values: { hours_spent: 8 }, new_values: { hours_spent: 6, reason: 'Lunch counted twice' } });
    expect(await prisma.notifications.count({ where: { employee_id: u.john.id, title: { contains: 'was corrected' } } })).toBe(1);

    expect((await as(u.john).del(`${url}?reason=Duplicate`)).status).toBe(204);
    expect(await hoursOn(u.john, today)).toBe(0);
    expect(await prisma.task_updates.count({ where: { task_update_id: e.task_update_id } })).toBe(1); // voided, not erased
    expect((await as(u.john).patch(url, { hours_spent: 1 })).status).toBe(409);
  });
});

describe('Daily submission and work entries together', () => {
  const day = (extra = {}) => ({
    submission_date: today,
    completed_work: 'Mapping done',
    task_updates: [
      { task_id: task.task_id, update_text: 'Mapping', hours_spent: 3 },
      { task_id: task2.task_id, update_text: 'Tiles', hours_spent: 2 },
    ],
    ...extra,
  });
  const submit = (body, user = u.john) => as(user).post('/api/v1/submissions', body);

  test('sending the same day again does not double the hours', async () => {
    const first = await submit(day());
    expect(first.status).toBe(201);
    expect(first.body.data.total_hours).toBe(5);
    const again = await Promise.all([submit(day()), submit(day())]);
    expect(again.map((r) => r.status)).toEqual([201, 201]);
    expect(await prisma.task_updates.count()).toBe(2);
    expect(await hoursOn(u.john, today)).toBe(5);
    expect(again[0].body.data.submission_id).toBe(first.body.data.submission_id);
  });

  test('editing changes the same entries; a removed line is voided', async () => {
    const first = (await submit(day())).body.data;
    const edited = await submit(day({ task_updates: [{ task_id: task.task_id, update_text: 'Mapping and tests', hours_spent: 4 }] }));
    expect(edited.body.data.total_hours).toBe(4);
    expect(edited.body.data.task_updates[0].task_update_id).toBe(first.task_updates[0].task_update_id);
    expect(await prisma.task_updates.count({ where: { deleted_at: { not: null } } })).toBe(1);
  });

  test('work already logged from the task page is reused, not added again', async () => {
    const e = (await log(u.john, task, { update_text: 'Mapping', hours_spent: 3, blockers: 'VPN' })).body.data;
    const s = (await submit(day())).body.data;
    expect(s.total_hours).toBe(5);
    expect(s.task_updates[0]).toMatchObject({ task_update_id: e.task_update_id, blockers: 'VPN' });
    // and an entry made from the task page is never voided by the submission
    const s2 = (await submit(day({ task_updates: [], task_updates_mode: 'replace' }))).body.data;
    expect(s2.day_entries.map((x) => x.task_update_id)).toEqual([e.task_update_id]);
  });

  test('without task_updates only the summary changes; append only adds', async () => {
    await submit(day());
    const summary = await submit({ submission_date: today, completed_work: 'Better text' });
    expect(summary.body.data.total_hours).toBe(5);
    expect((await submit(day({ task_updates: [] }))).body.data.total_hours).toBe(5); // a form that always sends [] loses nothing
    const more = await submit(day({ task_updates_mode: 'append', task_updates: [{ task_id: task.task_id, update_text: 'Extra', hours_spent: 1 }] }));
    expect(more.body.data.total_hours).toBe(6);
  });

  test('task_update_id edits one entry and must belong to that day', async () => {
    const s = (await submit(day())).body.data;
    const [a, b] = s.task_updates;
    const r = await submit(day({
      task_updates: [
        { task_id: a.task_id, task_update_id: a.task_update_id, update_text: 'Renamed', hours_spent: 1 },
        { task_id: b.task_id, task_update_id: b.task_update_id, update_text: 'Tiles', hours_spent: 2 },
      ],
    }));
    expect(r.body.data.total_hours).toBe(3);
    const wrong = await submit({ ...day(), submission_date: yesterday, task_updates: [{ task_id: a.task_id, task_update_id: a.task_update_id, update_text: 'x' }] });
    expect(wrong.status).toBe(400);
  });

  test('entries logged elsewhere count towards the 24 hour limit, and nothing is half saved', async () => {
    await log(u.john, task, { update_text: 'Night shift', hours_spent: 20 });
    const r = await submit(day());
    expect(r.status).toBe(409);
    expect(await prisma.daily_submissions.count()).toBe(0);
    expect(await hoursOn(u.john, today)).toBe(20);
  });

  test('day view and list show the total', async () => {
    await submit(day());
    const d = await as(u.john).get(`/api/v1/submissions/day?date=${today}`);
    expect(d.body.data).toMatchObject({ status: 'Submitted', total_hours: 5 });
    expect(d.body.data.entries).toHaveLength(2);
    expect((await as(u.fsLead).get(`/api/v1/submissions/day?date=${today}&employee_id=${u.john.id}`)).status).toBe(200);
    expect((await as(u.john).get(`/api/v1/submissions/day?employee_id=${u.paul.id}`)).status).toBe(404);
    const l = await as(u.fsLead).get(`/api/v1/submissions?from=${today}`);
    expect(l.body.data[0]).toMatchObject({ total_hours: 5, entry_count: 2 });
  });
});

describe('Daily status', () => {
  // the most recent Monday to Friday week that is completely in the past
  const dow = asDate(today).getUTCDay();
  const mon = addDays(today, -((dow + 6) % 7) - 7);
  const [tue, wed, thu, fri, sat] = [1, 2, 3, 4, 5].map((n) => addDays(mon, n));

  test('submitted, late, missing with work logged, leave, holiday and weekend', async () => {
    await prisma.employees.update({ where: { employee_id: u.john.id }, data: { created_at: asDate(addDays(mon, -30)) } });
    await prisma.daily_submissions.create({ data: { employee_id: u.john.id, submission_date: asDate(mon), completed_work: 'x', submitted_at: new Date(`${mon}T15:00:00Z`), first_submitted_at: new Date(`${mon}T15:00:00Z`) } });
    await as(u.john).post('/api/v1/submissions', { submission_date: tue, completed_work: 'Late' });
    await log(u.john, task, { update_text: 'Logged only', hours_spent: 4, work_date: wed });
    const leave = await as(u.fsLead).post('/api/v1/calendar', { entry_type: 'Leave', employee_id: u.john.id, date_from: thu, date_to: thu, title: 'Annual leave' });
    const holiday = await as(u.management).post('/api/v1/calendar', { entry_type: 'Holiday', date_from: fri, date_to: fri, title: 'Company day' });
    expect([leave.status, holiday.status]).toEqual([201, 201]);

    const r = await as(u.fsLead).get(`/api/v1/submissions/status?from=${mon}&to=${sat}&employee_id=${u.john.id}`);
    expect(r.status).toBe(200);
    expect(Object.fromEntries(r.body.data.map((x) => [x.date, x.status]))).toEqual({ [mon]: 'Submitted', [tue]: 'Late', [wed]: 'Missing', [thu]: 'OnLeave', [fri]: 'Holiday', [sat]: 'NonWorkingDay' });
    expect(r.body.meta.counts.Late).toBe(1);

    // editing an on-time submission later does not make it late
    await as(u.john).post('/api/v1/submissions', { submission_date: mon, completed_work: 'Edited' });
    const c = await as(u.fsLead).get(`/api/v1/reports/submission-compliance?from=${mon}&to=${sat}&employee_id=${u.john.id}`);
    expect(c.body.data.rows[0]).toMatchObject({ expected_days: 3, submitted: 1, late: 1, missing: 1, on_leave: 1, holidays: 1, hours_logged: 4, compliance_percent: 66.7 });

    // employees only see themselves
    const own = await as(u.paul).get(`/api/v1/submissions/status?from=${mon}&to=${sat}&employee_id=${u.john.id}`);
    expect(own.body.data).toEqual([]);

    const missing = await as(u.fsLead).get(`/api/v1/submissions/missing?date=${thu}`);
    expect(missing.body.data.employees.map((e) => e.employee_id)).not.toContain(u.john.id);
    expect(missing.body.data.on_leave.map((e) => e.employee_id)).toEqual([u.john.id]);
  });

  test('who may change the calendar', async () => {
    const leave = (user, employee) => as(user).post('/api/v1/calendar', { entry_type: 'Leave', employee_id: employee.id, date_from: addDays(today, 20), date_to: addDays(today, 21), title: 'Leave' });
    expect((await leave(u.john, u.john)).status).toBe(403);
    expect((await leave(u.x3Lead, u.john)).status).toBe(403);
    expect((await leave(u.x3Lead, u.paul)).status).toBe(201);
    expect((await leave(u.x3Lead, u.paul)).status).toBe(409); // overlap
    expect((await as(u.x3Lead).post('/api/v1/calendar', { entry_type: 'Holiday', date_from: today, date_to: today, title: 'Free' })).status).toBe(403);
    const seen = await as(u.john).get(`/api/v1/calendar?from=${addDays(today, 1)}`);
    expect(seen.body.data.filter((x) => x.entry_type === 'Leave')).toEqual([]); // colleagues' leave is private
  });
});
