'use strict';

const { resetDb, seedOrg, as, clearTokens, prisma } = require('./helpers');

let org;
beforeAll(async () => {
  await resetDb();
  clearTokens();
  org = await seedOrg();
});
afterAll(() => prisma.$disconnect());

const newTask = (over = {}) => ({
  title: 'Invoice sync failing for Coke',
  description: 'Invoices from X3 are not syncing to the portal since Monday',
  clientId: org.client.id,
  projectId: org.project.id,
  priority: 'HIGH',
  dueDate: new Date(Date.now() + 3 * 86400000).toISOString(),
  ...over,
});

describe('Task management', () => {
  let task;

  test('create task generates a unique Task ID and full record', async () => {
    const res = await as(org.users.john).post('/api/v1/tasks', newTask({ assignedToId: org.users.john.id }));
    expect(res.status).toBe(201);
    task = res.body.data;
    expect(task.taskCode).toMatch(/^TN-\d{4}-\d{6}$/);
    expect(task.client.name).toBe('Coke');
    expect(task.createdBy.id).toBe(org.users.john.id);
    expect(task.team.code).toBe('FS');
    expect(task.status).toBe('OPEN');
    expect(task.permissions.canClose).toBe(true);
  });

  test('duplicate main task is blocked unless explicitly confirmed', async () => {
    const dup = await as(org.users.fsLead).post(
      '/api/v1/tasks',
      newTask({ title: 'Coke invoice sync failing', description: 'invoices not syncing to portal' })
    );
    expect(dup.status).toBe(409);
    expect(dup.body.error.code).toBe('DUPLICATE_SUSPECTED');
    expect(dup.body.error.details.candidates[0].taskCode).toBe(task.taskCode);

    const check = await as(org.users.fsLead).post('/api/v1/tasks/check-duplicates', {
      title: 'Coke invoice sync failing',
      clientId: org.client.id,
    });
    expect(check.body.data.length).toBeGreaterThan(0);

    const confirmed = await as(org.users.fsLead).post(
      '/api/v1/tasks',
      newTask({ title: 'Coke invoice sync failing', description: 'separate work item', confirmDuplicate: true })
    );
    expect(confirmed.status).toBe(201);
    const created = await prisma.taskActivity.findFirst({ where: { taskId: confirmed.body.data.id, action: 'CREATED' } });
    expect(created.meta.duplicateConfirmed).toContain(task.taskCode);
  });

  test('duplicate candidates the user cannot see are masked', async () => {
    const res = await as(org.users.outsider).post('/api/v1/tasks/check-duplicates', {
      title: 'Invoice sync failing for Coke',
      clientId: org.client.id,
    });
    expect(res.body.data[0].visible).toBe(false);
    expect(res.body.data[0].title).toBeUndefined();
  });

  test('project must belong to client', async () => {
    const other = await prisma.client.create({ data: { code: 'PEP', name: 'Pepsi' } });
    const res = await as(org.users.john).post('/api/v1/tasks', newTask({ title: 'Unrelated', clientId: other.id }));
    expect(res.status).toBe(400);
  });

  test('row-level visibility: outsider cannot see the task; management can', async () => {
    expect((await as(org.users.outsider).get(`/api/v1/tasks/${task.id}`)).status).toBe(404);
    expect((await as(org.users.management).get(`/api/v1/tasks/${task.id}`)).status).toBe(200);
    const list = await as(org.users.outsider).get('/api/v1/tasks');
    expect(list.body.data.find((t) => t.id === task.id)).toBeUndefined();
  });

  test('progress update moves task to IN_PROGRESS and is in history', async () => {
    const res = await as(org.users.john).post(`/api/v1/tasks/${task.id}/updates`, {
      type: 'PROGRESS',
      message: 'Found mapping issue',
      percentComplete: 30,
      hoursSpent: 2,
    });
    expect(res.status).toBe(201);
    const t = await as(org.users.john).get(`/api/v1/tasks/${task.id}`);
    expect(t.body.data.percentComplete).toBe(30);
    expect(t.body.data.status).toBe('IN_PROGRESS');
    const hist = await as(org.users.john).get(`/api/v1/tasks/${task.id}/history`);
    expect(hist.body.data.map((h) => h.action || h.type)).toEqual(expect.arrayContaining(['CREATED', 'PROGRESS']));
  });

  test('field edits are tracked in activity history', async () => {
    const res = await as(org.users.john).patch(`/api/v1/tasks/${task.id}`, { priority: 'CRITICAL', notes: 'Escalated' });
    expect(res.status).toBe(200);
    const acts = await prisma.taskActivity.findMany({ where: { taskId: task.id, action: 'UPDATED' } });
    expect(acts.map((a) => a.field).sort()).toEqual(['notes', 'priority']);
    expect(acts.find((a) => a.field === 'priority').oldValue).toBe('HIGH');
  });

  test('others cannot edit; filters & overdue work', async () => {
    expect((await as(org.users.paul).patch(`/api/v1/tasks/${task.id}`, { notes: 'x' })).status).toBe(404);
    const overdue = await as(org.users.fsLead).post(
      '/api/v1/tasks',
      newTask({ title: 'Old report export', description: 'monthly export', dueDate: '2020-01-01', confirmDuplicate: true })
    );
    const list = await as(org.users.fsLead).get('/api/v1/tasks?overdue=true');
    expect(list.body.data.map((t) => t.id)).toContain(overdue.body.data.id);
    expect(list.body.data.every((t) => t.isOverdue)).toBe(true);
    const crit = await as(org.users.fsLead).get('/api/v1/tasks?priority=CRITICAL,HIGH&sort=priority&order=desc');
    expect(crit.body.data[0].priority).toBe('CRITICAL');
  });

  test('reassignment keeps one main record, logs assignment history, and notifies assignee + their lead', async () => {
    const res = await as(org.users.fsLead).post(`/api/v1/tasks/${task.id}/assign`, {
      assigneeId: org.users.paul.id,
      role: 'CONTRIBUTOR',
    });
    expect(res.status).toBe(201);
    const n = await prisma.notification.findMany({ where: { entityId: task.id, type: 'TASK_ASSIGNED' } });
    expect(n.map((x) => x.userId)).toEqual(expect.arrayContaining([org.users.paul.id, org.users.x3Lead.id]));
    const a = await as(org.users.john).get(`/api/v1/tasks/${task.id}/assignments`);
    expect(a.body.data).toHaveLength(2);
    expect(await prisma.task.count({ where: { title: task.title } })).toBe(1);
  });

  test('employees cannot assign tasks they did not create', async () => {
    const res = await as(org.users.paul).post(`/api/v1/tasks/${task.id}/assign`, { assigneeId: org.users.paul.id });
    expect(res.status).toBe(403);
  });
});

describe('Cross-team dependency workflow (John → Paul / X3)', () => {
  let task;
  let dep;

  beforeAll(async () => {
    const res = await as(org.users.john).post('/api/v1/tasks', {
      title: 'Coke pricing interface issue',
      description: 'Price list upload to X3 rejects new SKUs',
      clientId: org.client.id,
      assignedToId: org.users.john.id,
    });
    task = res.body.data;
  });

  test('John allocates a dependency to Paul; Paul and the X3 Team Lead are notified', async () => {
    const res = await as(org.users.john).post(`/api/v1/tasks/${task.id}/dependencies`, {
      assigneeId: org.users.paul.id,
      description: 'Enable new SKU range in X3 price list',
      dueDate: new Date(Date.now() + 86400000).toISOString(),
    });
    expect(res.status).toBe(201);
    dep = res.body.data;
    expect(dep.code).toMatch(/^DEP-\d{6}$/);
    expect(dep.status).toBe('ASSIGNED');
    expect(dep.team.code).toBe('X3');

    const notes = await prisma.notification.findMany({ where: { entityId: dep.id, type: 'DEPENDENCY_ASSIGNED' } });
    expect(notes.map((n) => n.userId).sort()).toEqual([org.users.paul.id, org.users.x3Lead.id].sort());
  });

  test("it shows in Paul's assigned list and the X3 lead's team list; John keeps visibility; management sees it", async () => {
    const paul = await as(org.users.paul).get('/api/v1/dependencies?scope=assigned');
    expect(paul.body.data.map((d) => d.id)).toContain(dep.id);
    const lead = await as(org.users.x3Lead).get('/api/v1/dependencies?scope=team');
    expect(lead.body.data.map((d) => d.id)).toContain(dep.id);
    const john = await as(org.users.john).get('/api/v1/dependencies?scope=requested');
    expect(john.body.data.map((d) => d.id)).toContain(dep.id);
    // Paul and X3 lead can open the main task; management sees the consolidated task with deps
    expect((await as(org.users.paul).get(`/api/v1/tasks/${task.id}`)).status).toBe(200);
    expect((await as(org.users.x3Lead).get(`/api/v1/tasks/${task.id}`)).status).toBe(200);
    const mgmt = await as(org.users.management).get(`/api/v1/tasks/${task.id}`);
    expect(mgmt.body.data.dependencies).toHaveLength(1);
    // employees cannot use team scope
    expect((await as(org.users.paul).get('/api/v1/dependencies?scope=team')).status).toBe(403);
  });

  test('only the assignee side can progress; John cannot complete on Paul’s behalf', async () => {
    const res = await as(org.users.john).post(`/api/v1/dependencies/${dep.id}/status`, { status: 'COMPLETED' });
    expect(res.status).toBe(403);
    const ack = await as(org.users.paul).post(`/api/v1/dependencies/${dep.id}/status`, { status: 'ACKNOWLEDGED' });
    expect(ack.status).toBe(200);
    expect(ack.body.data.acknowledgedAt).not.toBeNull();
    const bad = await as(org.users.paul).post(`/api/v1/dependencies/${dep.id}/status`, { status: 'ASSIGNED' });
    expect(bad.status).toBe(409);
  });

  test('blocking a dependency raises a linked blocker on the main task; unblocking resolves it', async () => {
    const noNote = await as(org.users.paul).post(`/api/v1/dependencies/${dep.id}/status`, { status: 'BLOCKED' });
    expect(noNote.status).toBe(422);
    const blk = await as(org.users.paul).post(`/api/v1/dependencies/${dep.id}/status`, {
      status: 'BLOCKED',
      note: 'Waiting for SKU master from client',
    });
    expect(blk.status).toBe(200);
    let t = await prisma.task.findUnique({ where: { id: task.id } });
    expect(t.status).toBe('BLOCKED');
    const bn = await prisma.notification.findMany({ where: { entityId: task.id, type: 'BLOCKER_RAISED' } });
    expect(bn.map((n) => n.userId)).toEqual(expect.arrayContaining([org.users.john.id, org.users.fsLead.id]));

    const resume = await as(org.users.paul).post(`/api/v1/dependencies/${dep.id}/status`, { status: 'IN_PROGRESS' });
    expect(resume.status).toBe(200);
    t = await prisma.task.findUnique({ where: { id: task.id } });
    expect(t.status).toBe('IN_PROGRESS');
    expect(await prisma.blocker.count({ where: { dependencyId: dep.id, status: 'OPEN' } })).toBe(0);
  });

  test('main task cannot be closed while the dependency is open', async () => {
    const res = await as(org.users.john).post(`/api/v1/tasks/${task.id}/status`, { status: 'COMPLETED' });
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('TASK_HAS_OPEN_ITEMS');
  });

  test('Paul completes the dependency → main task stays open and John is asked to verify', async () => {
    const res = await as(org.users.paul).post(`/api/v1/dependencies/${dep.id}/status`, {
      status: 'COMPLETED',
      note: 'SKU range enabled',
    });
    expect(res.status).toBe(200);
    const t = await prisma.task.findUnique({ where: { id: task.id } });
    expect(t.status).not.toBe('COMPLETED');
    const v = await prisma.notification.findFirst({
      where: { userId: org.users.john.id, type: 'TASK_VERIFICATION', entityId: task.id },
    });
    expect(v).not.toBeNull();
  });

  test('only the original owner closes the main task', async () => {
    const lead = await as(org.users.fsLead).post(`/api/v1/tasks/${task.id}/status`, { status: 'COMPLETED' });
    expect(lead.status).toBe(403);
    const paul = await as(org.users.paul).post(`/api/v1/tasks/${task.id}/status`, { status: 'COMPLETED' });
    expect(paul.status).toBe(403);
    const john = await as(org.users.john).post(`/api/v1/tasks/${task.id}/status`, {
      status: 'COMPLETED',
      note: 'Verified prices in production',
    });
    expect(john.status).toBe(200);
    expect(john.body.data.status).toBe('COMPLETED');
    expect(john.body.data.percentComplete).toBe(100);
    expect(john.body.data.completedAt).not.toBeNull();
  });

  test('multiple dependencies across multiple teams', async () => {
    const t2 = (
      await as(org.users.john).post('/api/v1/tasks', {
        title: 'Coke go-live readiness checklist',
        description: 'Cross-team go-live checks',
        clientId: org.client.id,
      })
    ).body.data;
    const a = await as(org.users.john).post(`/api/v1/tasks/${t2.id}/dependencies`, {
      assigneeId: org.users.paul.id,
      description: 'X3 cutover',
    });
    const b = await as(org.users.john).post(`/api/v1/tasks/${t2.id}/dependencies`, {
      assigneeId: org.users.outsider.id,
      description: 'QA regression run',
    });
    expect(a.status).toBe(201);
    expect(b.status).toBe(201);
    const deps = await as(org.users.john).get(`/api/v1/tasks/${t2.id}/dependencies`);
    expect(deps.body.data.map((d) => d.team.code).sort()).toEqual(['QA', 'X3']);
    // QA member can see the task through the dependency
    expect((await as(org.users.outsider).get(`/api/v1/tasks/${t2.id}`)).status).toBe(200);
  });

  test('optional Team Lead acceptance when configured', async () => {
    await prisma.systemSetting.upsert({
      where: { key: 'dependency.requireLeadAcceptance' },
      update: { value: { teamIds: [org.teams.x3.id] } },
      create: { key: 'dependency.requireLeadAcceptance', value: { teamIds: [org.teams.x3.id] } },
    });
    const t3 = (
      await as(org.users.john).post('/api/v1/tasks', { title: 'Coke freight rates', description: 'Update freight table' })
    ).body.data;
    const d = (
      await as(org.users.john).post(`/api/v1/tasks/${t3.id}/dependencies`, {
        assigneeId: org.users.paul.id,
        description: 'Load freight rates in X3',
      })
    ).body.data;
    expect(d.requiresLeadAcceptance).toBe(true);
    const early = await as(org.users.paul).post(`/api/v1/dependencies/${d.id}/status`, { status: 'IN_PROGRESS' });
    expect(early.status).toBe(409);
    expect(early.body.error.code).toBe('LEAD_ACCEPTANCE_REQUIRED');
    expect((await as(org.users.paul).post(`/api/v1/dependencies/${d.id}/accept`)).status).toBe(403);
    expect((await as(org.users.x3Lead).post(`/api/v1/dependencies/${d.id}/accept`)).status).toBe(200);
    expect((await as(org.users.paul).post(`/api/v1/dependencies/${d.id}/status`, { status: 'IN_PROGRESS' })).status).toBe(200);
    await prisma.systemSetting.update({ where: { key: 'dependency.requireLeadAcceptance' }, data: { value: false } });
  });
});

describe('Blockers', () => {
  test('raise and resolve a blocker; task returns to IN_PROGRESS', async () => {
    const t = (
      await as(org.users.john).post('/api/v1/tasks', { title: 'Coke VPN access', description: 'Need VPN to client site' })
    ).body.data;
    const b = await as(org.users.john).post(`/api/v1/tasks/${t.id}/blockers`, {
      title: 'Client has not shared VPN credentials',
      severity: 'CRITICAL',
    });
    expect(b.status).toBe(201);
    expect((await prisma.task.findUnique({ where: { id: t.id } })).status).toBe('BLOCKED');
    const list = await as(org.users.management).get('/api/v1/blockers?status=OPEN&severity=CRITICAL');
    expect(list.body.data.map((x) => x.id)).toContain(b.body.data.id);
    expect((await as(org.users.paul).post(`/api/v1/blockers/${b.body.data.id}/resolve`, { resolution: 'x' })).status).toBe(404);
    const r = await as(org.users.fsLead).post(`/api/v1/blockers/${b.body.data.id}/resolve`, { resolution: 'Credentials received' });
    expect(r.status).toBe(200);
    expect((await prisma.task.findUnique({ where: { id: t.id } })).status).toBe('IN_PROGRESS');
  });
});
