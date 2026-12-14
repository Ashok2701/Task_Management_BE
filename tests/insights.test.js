'use strict';

const { resetDb, seedOrg, as, clearTokens, prisma } = require('./helpers');

let org;
let task;
let dep;
const PNG = Buffer.from('89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d4944415478da63f8cfc0f01f0005000201a5b0f5d50000000049454e44ae426082', 'hex');

beforeAll(async () => {
  await resetDb();
  clearTokens();
  org = await seedOrg();
  task = (
    await as(org.users.john).post('/api/v1/tasks', {
      task_title: 'Coke label print issue',
      task_description: 'Labels misaligned',
      client_id: org.client.client_id,
      assigned_to: org.users.john.id,
      task_date: '2019-12-20',
      due_date: '2020-01-01',
    })
  ).body.data;
  dep = (
    await as(org.users.john).post(`/api/v1/tasks/${task.task_id}/dependencies`, {
      allocated_employee_id: org.users.paul.id,
      dependency_description: 'Fix label layout in X3',
      due_date: '2020-01-02',
    })
  ).body.data;
});
afterAll(() => prisma.$disconnect());

describe('Attachments', () => {
  let attId;

  test('upload a valid PNG to a task; random stored name; sha256 audited', async () => {
    const res = await as(org.users.john).with('post', `/api/v1/attachments/task/${task.task_id}`, (r) =>
      r.attach('files', PNG, { filename: 'screen.png', contentType: 'image/png' })
    );
    expect(res.status).toBe(201);
    attId = res.body.data[0].attachment_id;
    expect(res.body.data[0].file_name).toBe('screen.png');
    expect(res.body.data[0].storage_uri).toMatch(/^local:[0-9a-f-]{36}$/);
    expect(res.body.data[0].file_size_bytes).toBe(PNG.length);
    const log = await prisma.audit_logs.findFirst({ where: { action: 'ATTACHMENT_UPLOAD', entity_id: task.task_id } });
    expect(log.new_values.files[0].sha256).toHaveLength(64);
  });

  test('spoofed content (exe bytes labelled as PDF) is rejected and not kept on disk', async () => {
    const fs = require('fs');
    const dir = process.env.UPLOAD_DIR;
    const before = fs.readdirSync(dir).length;
    const res = await as(org.users.john).with('post', `/api/v1/attachments/task/${task.task_id}`, (r) =>
      r.attach('files', Buffer.from('MZ\x90\x00 fake exe'), { filename: 'invoice.pdf', contentType: 'application/pdf' })
    );
    expect(res.status).toBe(415);
    expect(fs.readdirSync(dir).length).toBe(before);
  });

  test('disallowed MIME type is rejected', async () => {
    const res = await as(org.users.john).with('post', `/api/v1/attachments/task/${task.task_id}`, (r) =>
      r.attach('files', Buffer.from('<script>alert(1)</script>'), { filename: 'x.html', contentType: 'text/html' })
    );
    expect(res.status).toBe(415);
  });

  test('outsider cannot upload to, list, or download task files', async () => {
    const up = await as(org.users.outsider).with('post', `/api/v1/attachments/task/${task.task_id}`, (r) =>
      r.attach('files', PNG, { filename: 'a.png', contentType: 'image/png' })
    );
    expect(up.status).toBe(404);
    expect((await as(org.users.outsider).get(`/api/v1/attachments/task/${task.task_id}`)).status).toBe(404);
    expect((await as(org.users.outsider).get(`/api/v1/attachments/${attId}/download`)).status).toBe(404);
  });

  test('dependency assignee can attach via the dependency; it lands on the task', async () => {
    const up = await as(org.users.paul).with('post', `/api/v1/attachments/dependency/${dep.dependency_id}`, (r) =>
      r.attach('files', Buffer.from('layout fixed'), { filename: 'notes.txt', contentType: 'text/plain' })
    );
    expect(up.status).toBe(201);
    const list = await as(org.users.john).get(`/api/v1/attachments/task/${task.task_id}`);
    expect(list.body.data).toHaveLength(2);
  });

  test('download forces attachment with safe headers', async () => {
    const res = await as(org.users.paul).get(`/api/v1/attachments/${attId}/download`);
    expect(res.status).toBe(200);
    expect(res.headers['content-disposition']).toMatch(/^attachment; filename="?screen.png"?/);
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(await prisma.audit_logs.count({ where: { action: 'ATTACHMENT_DOWNLOAD' } })).toBe(1);
  });

  test('only uploader / task owner can delete', async () => {
    expect((await as(org.users.paul).del(`/api/v1/attachments/${attId}`)).status).toBe(403);
    expect((await as(org.users.john).del(`/api/v1/attachments/${attId}`)).status).toBe(204);
    expect((await as(org.users.john).get(`/api/v1/attachments/${attId}/download`)).status).toBe(404);
  });
});

describe('Audit logs', () => {
  test('only super admin can query the audit trail', async () => {
    expect((await as(org.users.john).get('/api/v1/audit-logs')).status).toBe(403);
    expect((await as(org.users.fsLead).get('/api/v1/audit-logs')).status).toBe(403);
    expect((await as(org.users.management).get('/api/v1/audit-logs')).status).toBe(403);
    const res = await as(org.users.admin).get(`/api/v1/audit-logs?entity_type=task&entity_id=${task.task_id}`);
    expect(res.status).toBe(200);
    expect(res.body.data.map((a) => a.action)).toContain('TASK_CREATE');
  });
});

describe('Dashboards & reports', () => {
  test('my dashboard: Paul has an open dependency; John has an overdue task', async () => {
    const paul = await as(org.users.paul).get('/api/v1/dashboards/me');
    expect(paul.status).toBe(200);
    expect(paul.body.data.dependencies.assigned_to_me_open).toBe(1);
    const john = await as(org.users.john).get('/api/v1/dashboards/me');
    expect(john.body.data.tasks.overdue).toBe(1);
    expect(john.body.data.dependencies.requested_by_me_open).toBe(1);
  });

  test('X3 lead team dashboard shows the incoming dependency; employees forbidden', async () => {
    const res = await as(org.users.x3Lead).get('/api/v1/dashboards/team');
    expect(res.status).toBe(200);
    expect(res.body.data.teams.map((t) => t.team_name)).toEqual(['X3']);
    expect(res.body.data.dependencies_received.by_status.Assigned).toBe(1);
    expect(res.body.data.dependencies_received.overdue).toBe(1);
    expect(res.body.data.employees.map((m) => m.employee_id)).toContain(org.users.paul.id);
    expect((await as(org.users.paul).get('/api/v1/dashboards/team')).status).toBe(403);
    expect((await as(org.users.x3Lead).get(`/api/v1/dashboards/team?team_id=${org.teams.fs.team_id}`)).status).toBe(403);
  });

  test('department head sees teams in their department', async () => {
    const res = await as(org.users.deptHead).get('/api/v1/dashboards/team');
    expect(res.status).toBe(200);
    expect(res.body.data.teams.map((t) => t.team_name)).toEqual(['Full Stack']);
  });

  test('management dashboard uses the reporting views', async () => {
    expect((await as(org.users.fsLead).get('/api/v1/dashboards/management')).status).toBe(403);
    const res = await as(org.users.management).get('/api/v1/dashboards/management');
    expect(res.status).toBe(200);
    expect(res.body.data.summary).toMatchObject({ total_tasks: 1, overdue_tasks: 1, open_dependencies: 1 });
    expect(res.body.data.open_dependencies_by_team[0]).toMatchObject({ dependency_team: 'X3', open: 1, overdue: 1 });
    expect(res.body.data.clients_with_open_work[0].client_name).toBe('Coke');
  });

  test('task report grouped by client, JSON and CSV', async () => {
    const json = await as(org.users.management).get('/api/v1/reports/tasks?group_by=client');
    expect(json.status).toBe(200);
    expect(json.body.data.rows[0]).toMatchObject({ label: 'Coke', created: 1, open: 1, overdue: 1 });
    const csv = await as(org.users.management).get('/api/v1/reports/tasks?group_by=team&format=csv');
    expect(csv.headers['content-type']).toMatch(/text\/csv/);
    expect(csv.text.split('\n')[0]).toBe('key,label,created,completed,open,blocked,overdue,completed_on_time,avg_cycle_days');
  });

  test('team lead reports are limited to their own team; org-only reports are forbidden', async () => {
    const res = await as(org.users.x3Lead).get('/api/v1/reports/dependencies');
    expect(res.status).toBe(200);
    expect(res.body.data.rows.map((r) => r.team)).toEqual(['X3']);
    expect((await as(org.users.john).get('/api/v1/reports/tasks')).status).toBe(403);
    expect((await as(org.users.x3Lead).get('/api/v1/reports/client-summary')).status).toBe(403);
    expect((await as(org.users.management).get('/api/v1/reports/project-progress')).status).toBe(200);
  });

  test('submission + daily updates reports', async () => {
    const d = new Date().toISOString().slice(0, 10);
    await as(org.users.paul).post('/api/v1/submissions', { completed_work: 'X3 layout', blockers: 'none' });
    const res = await as(org.users.x3Lead).get(`/api/v1/reports/submissions?from=${d}&to=${d}`);
    expect(res.body.data.rows.find((r) => r.employee_id === org.users.paul.id).days_submitted).toBe(1);
    const upd = await as(org.users.x3Lead).get(`/api/v1/reports/daily-updates?from=${d}&to=${d}`);
    expect(upd.body.data.rows.map((r) => r.employee_name)).toEqual(['Paul']);
    const emp = await as(org.users.x3Lead).get('/api/v1/reports/employee-summary');
    expect(emp.body.data.rows.map((r) => r.employee_name).sort()).toEqual(['Paul', 'X3 Lead']);
    const hist = await as(org.users.management).get('/api/v1/reports/task-history?from=2019-01-01');
    expect(hist.body.data.rows[0].task_number).toBe(task.task_number);
  });
});

describe('Settings', () => {
  test('admin-only, validated, stored in application_settings', async () => {
    expect((await as(org.users.management).put('/api/v1/settings/dependency.requireLeadAcceptance', { value: true })).status).toBe(403);
    expect((await as(org.users.admin).put('/api/v1/settings/dependency.requireLeadAcceptance', { value: 'yes' })).status).toBe(422);
    expect((await as(org.users.admin).put('/api/v1/settings/unknown.key', { value: 1 })).status).toBe(422);
    const ok = await as(org.users.admin).put('/api/v1/settings/dependency.requireLeadAcceptance', { value: false });
    expect(ok.status).toBe(200);
    const list = await as(org.users.admin).get('/api/v1/settings');
    expect(list.body.data.find((s) => s.setting_key === 'intake.taskScoreThreshold')).toMatchObject({ is_default: true, setting_value: 0.35 });
  });
});
