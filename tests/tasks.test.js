'use strict';

const { resetDb, seedOrg, as, clearTokens, prisma } = require('./helpers');

let org;
beforeAll(async () => {
  await resetDb();
  clearTokens();
  org = await seedOrg();
});
afterAll(() => prisma.$disconnect());

const inDays = (n) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);
const newTask = (over = {}) => ({
  task_title: 'Invoice sync failing for Coke',
  task_description: 'Invoices from X3 are not syncing to the portal since Monday',
  client_id: org.client.client_id,
  project_id: org.project.project_id,
  task_category: 'Bug Fix',
  priority: 'High',
  due_date: inDays(3),
  ...over,
});
const notesFor = (entityId) => prisma.notifications.findMany({ where: { related_entity_id: entityId } });

describe('Task management', () => {
  let task;

  test('create task: DB-generated task number, assignment row, trigger-written history', async () => {
    const res = await as(org.users.john).post('/api/v1/tasks', newTask({ assigned_to: org.users.john.id }));
    expect(res.status).toBe(201);
    task = res.body.data;
    expect(task.task_number).toMatch(/^TSK-\d{7}$/);
    expect(task.task_category).toBe('Bug_Fix'); // label accepted, identifier returned
    expect(task.client.client_name).toBe('Coke');
    expect(task.creator.employee_id).toBe(org.users.john.id);
    expect(task.team.team_name).toBe('Full Stack');
    expect(task.status).toBe('Assigned');
    expect(task.permissions.can_close).toBe(true);
    expect(task.task_assignments).toHaveLength(1);
    const hist = await prisma.task_status_history.findMany({ where: { task_id: task.task_id } });
    expect(hist).toHaveLength(1);
    expect(hist[0]).toMatchObject({ previous_status: null, new_status: 'Assigned', changed_by: org.users.john.id });
  });

  test('due_date before task_date is rejected', async () => {
    const res = await as(org.users.john).post('/api/v1/tasks', newTask({ task_title: 'Bad dates', task_date: inDays(5), due_date: inDays(1) }));
    expect(res.status).toBe(422);
  });

  test('duplicate main task is blocked unless explicitly confirmed', async () => {
    const dup = await as(org.users.fsLead).post(
      '/api/v1/tasks',
      newTask({ task_title: 'Coke invoice sync failing', task_description: 'invoices not syncing to portal' })
    );
    expect(dup.status).toBe(409);
    expect(dup.body.error.code).toBe('DUPLICATE_SUSPECTED');
    expect(dup.body.error.details.candidates[0].task_number).toBe(task.task_number);

    const check = await as(org.users.fsLead).post('/api/v1/tasks/check-duplicates', {
      task_title: 'Coke invoice sync failing',
      client_id: org.client.client_id,
    });
    expect(check.body.data.length).toBeGreaterThan(0);

    const confirmed = await as(org.users.fsLead).post(
      '/api/v1/tasks',
      newTask({ task_title: 'Coke invoice sync failing', task_description: 'separate work item', confirm_duplicate: true })
    );
    expect(confirmed.status).toBe(201);
    const log = await prisma.audit_logs.findFirst({ where: { action: 'TASK_CREATE', entity_id: confirmed.body.data.task_id } });
    expect(log.new_values.duplicate_confirmed_against).toContain(task.task_number);
  });

  test('duplicate candidates the user cannot see are masked', async () => {
    const res = await as(org.users.outsider).post('/api/v1/tasks/check-duplicates', {
      task_title: 'Invoice sync failing for Coke',
      client_id: org.client.client_id,
    });
    expect(res.body.data[0].visible).toBe(false);
    expect(res.body.data[0].task_title).toBeUndefined();
  });

  test('project must belong to client', async () => {
    const other = await prisma.clients.create({ data: { client_code: 'PEP', client_name: 'Pepsi' } });
    const res = await as(org.users.john).post('/api/v1/tasks', newTask({ task_title: 'Unrelated', client_id: other.client_id }));
    expect(res.status).toBe(400);
  });

  test('row-level visibility: outsider cannot see the task; management can', async () => {
    expect((await as(org.users.outsider).get(`/api/v1/tasks/${task.task_id}`)).status).toBe(404);
    expect((await as(org.users.management).get(`/api/v1/tasks/${task.task_id}`)).status).toBe(200);
    const list = await as(org.users.outsider).get('/api/v1/tasks');
    expect(list.body.data.find((t) => t.task_id === task.task_id)).toBeUndefined();
  });

  test('progress update moves task to In Progress; the trigger records who did it', async () => {
    const res = await as(org.users.john).post(`/api/v1/tasks/${task.task_id}/updates`, {
      update_text: 'Found mapping issue',
      progress_percentage: 30,
      hours_spent: 2,
    });
    expect(res.status).toBe(201);
    const t = await as(org.users.john).get(`/api/v1/tasks/${task.task_id}`);
    expect(t.body.data.percentage_completed).toBe(30);
    expect(t.body.data.status).toBe('In_Progress');
    const last = await prisma.task_status_history.findFirst({ where: { task_id: task.task_id }, orderBy: { changed_at: 'desc' } });
    expect(last).toMatchObject({ previous_status: 'Assigned', new_status: 'In_Progress', changed_by: org.users.john.id });
    const hist = await as(org.users.john).get(`/api/v1/tasks/${task.task_id}/history`);
    expect(hist.body.data.map((h) => h.kind)).toEqual(expect.arrayContaining(['STATUS', 'UPDATE', 'AUDIT']));
  });

  test('field edits are audited with before/after', async () => {
    const res = await as(org.users.john).patch(`/api/v1/tasks/${task.task_id}`, { priority: 'critical', dependency_available: false });
    expect(res.status).toBe(200);
    const log = await prisma.audit_logs.findFirst({ where: { action: 'TASK_UPDATE', entity_id: task.task_id } });
    expect(log.old_values).toMatchObject({ priority: 'High', dependency_available: true });
    expect(log.new_values).toMatchObject({ priority: 'Critical', dependency_available: false });
  });

  test('others cannot edit; filters & overdue work', async () => {
    expect((await as(org.users.paul).patch(`/api/v1/tasks/${task.task_id}`, { priority: 'Low' })).status).toBe(404);
    const overdue = await as(org.users.fsLead).post(
      '/api/v1/tasks',
      newTask({ task_title: 'Old report export', task_description: 'monthly export', task_date: '2020-01-01', due_date: '2020-01-02', confirm_duplicate: true })
    );
    expect(overdue.status).toBe(201);
    const list = await as(org.users.fsLead).get('/api/v1/tasks?overdue=true');
    expect(list.body.data.map((t) => t.task_id)).toContain(overdue.body.data.task_id);
    expect(list.body.data.every((t) => t.is_overdue)).toBe(true);
    const crit = await as(org.users.fsLead).get('/api/v1/tasks?priority=Critical,High&status=In%20Progress');
    expect(crit.body.data.map((t) => t.task_id)).toEqual([task.task_id]);
  });

  test('blocking needs a reason and sets is_blocked; leaving Blocked clears it', async () => {
    const noReason = await as(org.users.john).post(`/api/v1/tasks/${task.task_id}/status`, { status: 'Blocked' });
    expect(noReason.status).toBe(400);
    const b = await as(org.users.john).post(`/api/v1/tasks/${task.task_id}/status`, { status: 'Blocked', blocker_reason: 'Waiting for client VPN' });
    expect(b.body.data).toMatchObject({ status: 'Blocked', is_blocked: true, blocker_reason: 'Waiting for client VPN' });
    const r = await as(org.users.john).post(`/api/v1/tasks/${task.task_id}/status`, { status: 'In Progress', note: 'VPN received' });
    expect(r.body.data).toMatchObject({ status: 'In_Progress', is_blocked: false, blocker_reason: null });
    const last = await prisma.task_status_history.findFirst({ where: { task_id: task.task_id }, orderBy: { changed_at: 'desc' } });
    expect(last.change_reason).toBe('VPN received');
  });

  test('reassignment keeps one main record, closes the old assignment, and notifies assignee + their lead', async () => {
    const res = await as(org.users.fsLead).post(`/api/v1/tasks/${task.task_id}/assign`, { employee_id: org.users.paul.id, note: 'X3 side' });
    expect(res.status).toBe(201);
    const n = await prisma.notifications.findMany({ where: { related_entity_id: task.task_id, title: { contains: 'assigned' } } });
    expect(n.map((x) => x.employee_id)).toEqual(expect.arrayContaining([org.users.paul.id, org.users.fsLead.id]));
    const a = await as(org.users.john).get(`/api/v1/tasks/${task.task_id}/assignments`);
    expect(a.body.data).toHaveLength(2);
    expect(a.body.data.find((x) => x.employee_id === org.users.john.id).unassigned_at).not.toBeNull();
    const t = await prisma.tasks.findUnique({ where: { task_id: task.task_id } });
    expect(t.assigned_to).toBe(org.users.paul.id);
    expect(await prisma.tasks.count({ where: { task_title: task.task_title } })).toBe(1);
  });

  test('contributors can be added; employees cannot assign tasks they did not create', async () => {
    const c = await as(org.users.fsLead).post(`/api/v1/tasks/${task.task_id}/assign`, { employee_id: org.users.john.id, primary: false });
    expect(c.status).toBe(201);
    const res = await as(org.users.outsider).post(`/api/v1/tasks/${task.task_id}/assign`, { employee_id: org.users.outsider.id });
    expect(res.status).toBe(404);
    const t2 = (await as(org.users.fsLead).post('/api/v1/tasks', newTask({ task_title: 'Lead-owned report', task_description: 'weekly KPI pack' }))).body.data;
    const paul = await as(org.users.paul).post(`/api/v1/tasks/${t2.task_id}/assign`, { employee_id: org.users.paul.id });
    expect([403, 404]).toContain(paul.status);
  });
});

describe('Cross-team dependency workflow (John → Paul / X3)', () => {
  let task;
  let dep;

  beforeAll(async () => {
    const res = await as(org.users.john).post('/api/v1/tasks', {
      task_title: 'Coke pricing interface issue',
      task_description: 'Price list upload to X3 rejects new SKUs',
      client_id: org.client.client_id,
      assigned_to: org.users.john.id,
    });
    task = res.body.data;
  });

  test('John allocates a dependency to Paul; the DB trigger notifies Paul and the X3 lead exactly once', async () => {
    const res = await as(org.users.john).post(`/api/v1/tasks/${task.task_id}/dependencies`, {
      allocated_employee_id: org.users.paul.id,
      dependency_description: 'Enable new SKU range in X3 price list',
      due_date: inDays(1),
    });
    expect(res.status).toBe(201);
    dep = res.body.data;
    expect(dep.status).toBe('Assigned');
    expect(dep.dependency_team.team_name).toBe('X3');
    expect(dep.requires_lead_acceptance).toBe(false);

    const notes = await notesFor(dep.dependency_id);
    expect(notes.map((n) => n.employee_id).sort()).toEqual([org.users.paul.id, org.users.x3Lead.id].sort());
  });

  test("it shows in Paul's list and the X3 lead's team list; John keeps visibility; management sees it", async () => {
    const paul = await as(org.users.paul).get('/api/v1/dependencies?scope=assigned');
    expect(paul.body.data.map((d) => d.dependency_id)).toContain(dep.dependency_id);
    const lead = await as(org.users.x3Lead).get('/api/v1/dependencies?scope=team');
    expect(lead.body.data.map((d) => d.dependency_id)).toContain(dep.dependency_id);
    const john = await as(org.users.john).get('/api/v1/dependencies?scope=requested');
    expect(john.body.data.map((d) => d.dependency_id)).toContain(dep.dependency_id);
    expect((await as(org.users.paul).get(`/api/v1/tasks/${task.task_id}`)).status).toBe(200);
    expect((await as(org.users.x3Lead).get(`/api/v1/tasks/${task.task_id}`)).status).toBe(200);
    const mgmt = await as(org.users.management).get(`/api/v1/tasks/${task.task_id}`);
    expect(mgmt.body.data.task_dependencies).toHaveLength(1);
    expect((await as(org.users.paul).get('/api/v1/dependencies?scope=team')).status).toBe(403);
  });

  test('only the dependency side can progress; John cannot complete on Paul’s behalf', async () => {
    expect((await as(org.users.john).post(`/api/v1/dependencies/${dep.dependency_id}/status`, { status: 'Completed' })).status).toBe(403);
    const ack = await as(org.users.paul).post(`/api/v1/dependencies/${dep.dependency_id}/status`, { status: 'Acknowledged' });
    expect(ack.status).toBe(200);
    const bad = await as(org.users.paul).post(`/api/v1/dependencies/${dep.dependency_id}/status`, { status: 'Assigned' });
    expect(bad.status).toBe(409);
  });

  test('blocking a dependency flags the main task blocked; resuming clears it', async () => {
    const noNote = await as(org.users.paul).post(`/api/v1/dependencies/${dep.dependency_id}/status`, { status: 'Blocked' });
    expect(noNote.status).toBe(422);
    const blk = await as(org.users.paul).post(`/api/v1/dependencies/${dep.dependency_id}/status`, {
      status: 'Blocked',
      note: 'Waiting for SKU master from client',
    });
    expect(blk.status).toBe(200);
    let t = await prisma.tasks.findUnique({ where: { task_id: task.task_id } });
    expect(t.is_blocked).toBe(true);
    expect(t.blocker_reason).toMatch(/^Dependency blocked: X3/);
    const bn = await notesFor(dep.dependency_id);
    expect(bn.map((n) => n.employee_id)).toEqual(expect.arrayContaining([org.users.john.id, org.users.fsLead.id]));

    expect((await as(org.users.paul).post(`/api/v1/dependencies/${dep.dependency_id}/status`, { status: 'In_Progress' })).status).toBe(200);
    t = await prisma.tasks.findUnique({ where: { task_id: task.task_id } });
    expect(t.is_blocked).toBe(false);
  });

  test('main task cannot be closed while the dependency is open', async () => {
    const res = await as(org.users.john).post(`/api/v1/tasks/${task.task_id}/status`, { status: 'Completed' });
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('TASK_HAS_OPEN_ITEMS');
  });

  test('Paul completes the dependency → main task stays open and John is asked to verify', async () => {
    const res = await as(org.users.paul).post(`/api/v1/dependencies/${dep.dependency_id}/status`, { status: 'Completed', note: 'SKU range enabled' });
    expect(res.status).toBe(200);
    expect(res.body.data.completed_at).not.toBeNull();
    const t = await prisma.tasks.findUnique({ where: { task_id: task.task_id } });
    expect(t.status).not.toBe('Completed');
    const v = await prisma.notifications.findFirst({
      where: { employee_id: org.users.john.id, related_entity_id: task.task_id, title: { contains: 'verify' } },
    });
    expect(v).not.toBeNull();
  });

  test('only the original owner verifies and closes the main task', async () => {
    expect((await as(org.users.fsLead).post(`/api/v1/tasks/${task.task_id}/status`, { status: 'Completed' })).status).toBe(403);
    expect((await as(org.users.paul).post(`/api/v1/tasks/${task.task_id}/status`, { status: 'Completed' })).status).toBe(403);
    const john = await as(org.users.john).post(`/api/v1/tasks/${task.task_id}/status`, { status: 'Completed', note: 'Verified prices in production' });
    expect(john.status).toBe(200);
    expect(john.body.data).toMatchObject({ status: 'Completed', percentage_completed: 100, closed_by: org.users.john.id });
    expect(john.body.data.actual_completion_date).not.toBeNull();
    const reopen = await as(org.users.john).post(`/api/v1/tasks/${task.task_id}/status`, { status: 'Reopened', note: 'Prices wrong for EU' });
    expect(reopen.body.data).toMatchObject({ status: 'Reopened', closed_by: null });
  });

  test('multiple dependencies across multiple teams', async () => {
    const t2 = (
      await as(org.users.john).post('/api/v1/tasks', {
        task_title: 'Coke go-live readiness checklist',
        task_description: 'Cross-team go-live checks',
        client_id: org.client.client_id,
      })
    ).body.data;
    const a = await as(org.users.john).post(`/api/v1/tasks/${t2.task_id}/dependencies`, { allocated_employee_id: org.users.paul.id, dependency_description: 'X3 cutover' });
    const b = await as(org.users.john).post(`/api/v1/tasks/${t2.task_id}/dependencies`, { allocated_employee_id: org.users.outsider.id, dependency_description: 'QA regression run' });
    expect(a.status).toBe(201);
    expect(b.status).toBe(201);
    const deps = await as(org.users.john).get(`/api/v1/tasks/${t2.task_id}/dependencies`);
    expect(deps.body.data.map((d) => d.dependency_team.team_name).sort()).toEqual(['QA', 'X3']);
    expect((await as(org.users.outsider).get(`/api/v1/tasks/${t2.task_id}`)).status).toBe(200);
  });

  test('optional Team Lead acceptance when configured', async () => {
    expect((await as(org.users.admin).put('/api/v1/settings/dependency.requireLeadAcceptance', { value: { teamIds: [org.teams.x3.team_id] } })).status).toBe(200);
    const t3 = (await as(org.users.john).post('/api/v1/tasks', { task_title: 'Coke freight rates', task_description: 'Update freight table' })).body.data;
    const res = await as(org.users.john).post(`/api/v1/tasks/${t3.task_id}/dependencies`, {
      allocated_employee_id: org.users.paul.id,
      dependency_description: 'Load freight rates in X3',
    });
    const d = res.body.data;
    expect(d.requires_lead_acceptance).toBe(true);
    expect(d.awaiting_allocation).toBe(true);
    // with nobody allocated, the trigger notified only the lead
    expect((await notesFor(d.dependency_id)).map((n) => n.employee_id)).toEqual([org.users.x3Lead.id]);
    const early = await as(org.users.paul).post(`/api/v1/dependencies/${d.dependency_id}/status`, { status: 'In_Progress' });
    expect([403, 404, 409]).toContain(early.status);
    expect([403, 404]).toContain((await as(org.users.paul).post(`/api/v1/dependencies/${d.dependency_id}/accept`, {})).status);
    const acc = await as(org.users.x3Lead).post(`/api/v1/dependencies/${d.dependency_id}/accept`, { allocated_employee_id: org.users.paul.id });
    expect(acc.status).toBe(200);
    expect(acc.body.data.allocated_employee.employee_id).toBe(org.users.paul.id);
    expect((await as(org.users.paul).post(`/api/v1/dependencies/${d.dependency_id}/status`, { status: 'In_Progress' })).status).toBe(200);
    await as(org.users.admin).put('/api/v1/settings/dependency.requireLeadAcceptance', { value: false });
  });
});

describe('Issues', () => {
  test('raise an issue that blocks the task; resolving lifts the block', async () => {
    const t = (await as(org.users.john).post('/api/v1/tasks', { task_title: 'Coke VPN access', task_description: 'Need VPN to client site' })).body.data;
    const i = await as(org.users.john).post(`/api/v1/tasks/${t.task_id}/issues`, {
      title: 'Client has not shared VPN credentials',
      priority: 'Critical',
      block_task: true,
    });
    expect(i.status).toBe(201);
    expect(i.body.data.issue_number).toMatch(/^ISS-\d{6}$/);
    expect((await prisma.tasks.findUnique({ where: { task_id: t.task_id } })).is_blocked).toBe(true);
    const list = await as(org.users.management).get('/api/v1/issues?open=true&priority=Critical');
    expect(list.body.data.map((x) => x.issue_id)).toContain(i.body.data.issue_id);
    expect((await as(org.users.paul).post(`/api/v1/issues/${i.body.data.issue_id}/status`, { status: 'Resolved' })).status).toBe(404);
    const r = await as(org.users.fsLead).post(`/api/v1/issues/${i.body.data.issue_id}/status`, { status: 'Resolved', note: 'Credentials received' });
    expect(r.status).toBe(200);
    expect(r.body.data.resolved_at).not.toBeNull();
    expect(r.body.data.issue_updates.map((u) => u.new_status)).toEqual(['Open', 'Resolved']);
    expect((await prisma.tasks.findUnique({ where: { task_id: t.task_id } })).is_blocked).toBe(false);
  });
});
