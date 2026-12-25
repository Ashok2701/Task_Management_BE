'use strict';

/**
 * Controlled test with many people working at the same time, all from ONE network address.
 * Starts the API as in production (one process, real password hashing) on a test database that it
 * fills with ZZ-TEST data, lets everybody sign in at once and work, and then compares what the
 * people were told with what is in the database. Not part of `npm test`; never uses .env.
 *
 *   TEST_DATABASE_URL=postgresql://…/load_test?schema=tema_nexus node tests/load/concurrent-users.js --users 50 --seconds 120
 *   [--db-delay 2]  milliseconds added to every trip to the database, each way
 *   [--json file]   writes the figures
 * The database must exist with the scripts from db/ applied, and its name must end in _test.
 */
process.env.APP_TIMEZONE = 'Asia/Kolkata';
process.env.NODE_ENV = 'test';
require('../env');
const http = require('http');
const net = require('net');
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const bcrypt = require('bcryptjs');
const { resetDb, prisma } = require('../helpers');
const { businessDate, addDays, asDate } = require('../../src/utils/dates');

const arg = (name, fallback) => { const i = process.argv.indexOf(`--${name}`); return i > -1 ? process.argv[i + 1] : fallback; };
const USERS = Number(arg('users', 50));
const SECONDS = Number(arg('seconds', 120));
const DELAY = Number(arg('db-delay', 0));
const PORT = 4599;
const PASSWORD = 'ZZ-Test-Passw0rd';
const today = businessDate();
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const rnd = (n) => Math.floor(Math.random() * n);
const pick = (a) => a[rnd(a.length)];

// ───────────────────────── data ─────────────────────────

async function seed() {
  await resetDb();
  const role = {};
  for (const role_name of ['SuperAdmin', 'Administrator', 'Management', 'Team Lead', 'Scrum Master', 'Employee']) role[role_name] = (await prisma.roles.create({ data: { role_name } })).role_id;
  const dept = await prisma.departments.create({ data: { department_name: 'ZZ-TEST ERP' } });
  const teams = [];
  for (let i = 0; i < 6; i += 1) teams.push(await prisma.teams.create({ data: { team_name: `ZZ-TEST Team ${i}`, department_id: dept.department_id } }));
  const clients = [];
  for (let i = 0; i < 20; i += 1) clients.push(await prisma.clients.create({ data: { client_code: `ZZC${i}`, client_name: `ZZ-TEST Client ${i}` } }));
  const password_hash = await bcrypt.hash(PASSWORD, 12);
  const people = [];
  const led = new Set();
  for (let i = 0; i < Math.max(USERS, 60); i += 1) {
    // of 25 people: 1 Management, 1 Administrator, 2 Scrum Masters, 3 Team Leads, 18 Employees
    let kind = { 0: 'Management', 1: 'Administrator', 2: 'Scrum Master', 3: 'Scrum Master', 4: 'Team Lead', 5: 'Team Lead', 6: 'Team Lead' }[i % 25] || 'Employee';
    const team = teams[i % 6];
    if (kind === 'Team Lead' && led.has(team.team_id)) kind = 'Employee'; // one lead per team
    if (kind === 'Team Lead') led.add(team.team_id);
    const e = await prisma.employees.create({
      data: {
        employee_code: `ZZ${i}`, employee_name: `ZZ-TEST Person ${i}`, email: `zz-test-${i}@test.local`, team_id: team.team_id, department_id: dept.department_id, created_at: asDate(addDays(today, -120)),
        employee_roles: { create: { role_id: role[kind], is_primary: true } }, employee_credentials: { create: { password_hash } },
      },
    });
    if (kind === 'Scrum Master') await prisma.scrum_master_teams.create({ data: { employee_id: e.employee_id, team_id: team.team_id } });
    if (kind === 'Team Lead') await prisma.teams.update({ where: { team_id: team.team_id }, data: { team_lead_employee_id: e.employee_id } });
    people.push({ id: e.employee_id, email: e.email, kind, team: team.team_id });
  }
  const tasks = Array.from({ length: 5000 }, (_, i) => {
    const p = people[i % people.length];
    const done = Math.floor(i / people.length) % 3 === 0;
    return {
      task_title: `ZZ-TEST task ${i}`, created_by: p.id, assigned_to: p.id, team_id: p.team, client_id: pick(clients).client_id, status: done ? 'Completed' : 'In_Progress', percentage_completed: done ? 100 : 20,
      created_at: new Date(Date.now() - rnd(110) * 86400000), task_date: asDate(addDays(today, -40)), due_date: asDate(addDays(today, rnd(60) - 30)), ...(done ? { closed_at: new Date() } : {}),
    };
  });
  await prisma.tasks.createMany({ data: tasks });
  const ids = await prisma.tasks.findMany({ select: { task_id: true, assigned_to: true, status: true } });
  await prisma.task_updates.createMany({ data: Array.from({ length: 30000 }, () => { const t = pick(ids); return { task_id: t.task_id, employee_id: t.assigned_to, update_text: 'ZZ-TEST', hours_spent: 1, work_date: asDate(addDays(today, -1 - rnd(90))) }; }) });
  await prisma.daily_submissions.createMany({ data: people.flatMap((p) => Array.from({ length: 80 }, (_, n) => ({ employee_id: p.id, submission_date: asDate(addDays(today, -1 - n)), completed_work: 'ZZ-TEST' })).filter(() => rnd(10) > 0)) });
  for (const p of people) p.tasks = ids.filter((t) => t.assigned_to === p.id && t.status !== 'Completed').map((t) => t.task_id);
  await prisma.$executeRawUnsafe('ANALYZE');
  return { people: people.slice(0, USERS), teams };
}

// ───────────────────────── the server, and a slower way to the database ─────────────────────────

function delayedDatabase() {
  const url = new URL(process.env.DATABASE_URL);
  if (!DELAY) return url.toString();
  const target = { host: url.hostname, port: Number(url.port || 5432) };
  const pipe = (a, b) => { a.on('data', (d) => setTimeout(() => b.writable && b.write(d), DELAY)); a.on('close', () => setTimeout(() => b.destroy(), DELAY + 5)); a.on('error', () => b.destroy()); };
  net.createServer((c) => { const s = net.connect(target); c.setNoDelay(true); s.setNoDelay(true); pipe(c, s); pipe(s, c); }).listen(5599, '127.0.0.1');
  url.hostname = '127.0.0.1'; url.port = '5599';
  return url.toString();
}

async function startServer() {
  const child = spawn(process.execPath, [path.join(__dirname, '../../src/server.js')], {
    env: { ...process.env, NODE_ENV: 'production', PORT: String(PORT), DATABASE_URL: delayedDatabase(), BCRYPT_ROUNDS: '12', JOBS_ENABLED: 'false', DOCS_ENABLED: 'false', LOG_LEVEL: 'info' },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  child.errors = '';
  let up;
  const ready = new Promise((r) => { up = r; });
  child.stdout.on('data', (d) => /listening on/.test(d) && up());
  child.stderr.on('data', (d) => { child.errors += d; });
  child.on('exit', (c) => c && console.error(`API stopped with ${c}\n${child.errors.slice(-2000)}`));
  await ready;
  return child;
}

// ───────────────────────── people ─────────────────────────

const agent = new http.Agent({ keepAlive: true, maxSockets: Infinity });
const calls = [];
function send(method, url, { token, body, name } = {}) {
  const started = performance.now();
  return new Promise((resolve) => {
    const data = body && JSON.stringify(body);
    const done = (status, text) => {
      calls.push({ name: name || `${method} ${url.split('?')[0].replace(/[0-9a-f-]{36}/g, '{id}')}`, status, ms: performance.now() - started, at: started, code: status >= 400 ? /"code":"(\w+)"/.exec(text)?.[1] : undefined });
      let json; try { json = JSON.parse(text); } catch { json = {}; }
      resolve({ status, body: json });
    };
    const req = http.request({ agent, host: '127.0.0.1', port: PORT, method, path: `/api/v1${url}`, headers: { ...(token && { authorization: `Bearer ${token}` }), ...(data && { 'content-type': 'application/json', 'content-length': Buffer.byteLength(data) }) } }, (res) => {
      let text = ''; res.setEncoding('utf8'); res.on('data', (d) => { text += d; }); res.on('end', () => done(res.statusCode, text));
    });
    req.on('error', (e) => done(0, `"code":"${e.code}"`));
    req.setTimeout(60000, () => req.destroy(Object.assign(new Error(), { code: 'TIMEOUT' })));
    req.end(data);
  });
}
const signIn = async (p) => {
  const r = await send('POST', '/auth/login', { body: { email: p.email, password: PASSWORD } });
  p.token = r.body.accessToken; p.refresh = r.body.refreshToken;
  return r.status;
};

const told = { tasks: [], hours: 0, entries: 0, submissions: new Set(), comments: 0 };
/** What a person does with one click: the requests of a page together, as a browser sends them. */
const actions = {
  dashboard: (p) => Promise.all(['/dashboards/me', '/queues', '/notifications/unread-count', '/me/modules'].map((u) => send('GET', u, p))),
  list: (p) => send('GET', `/tasks?view=${pick(['assigned', 'team'])}&bucket=open&page=${1 + rnd(3)}&pageSize=25&include_permissions=true`, p),
  open: async (p) => { const id = pick(p.tasks); await Promise.all(['', '/timeline', '/comments'].map((s) => send('GET', `/tasks/${id}${s}`, p))); },
  log: async (p) => {
    const r = await send('POST', `/tasks/${pick(p.tasks)}/updates`, { ...p, body: { update_text: 'ZZ-TEST load', hours_spent: 0.25, client_entry_id: crypto.randomUUID() } });
    if (r.status === 201) { told.entries += 1; told.hours += 0.25; }
  },
  create: async (p) => {
    const r = await send('POST', '/tasks', { ...p, body: { task_title: `ZZ-TEST load ${crypto.randomUUID()}`, team_id: p.team, assigned_to: p.id, confirm_duplicate: true } });
    if (r.status === 201) told.tasks.push(r.body.data.task_number);
  },
  comment: async (p) => { const r = await send('POST', `/tasks/${pick(p.tasks)}/comments`, { ...p, body: { comment_text: 'ZZ-TEST load' } }); if (r.status === 201) told.comments += 1; },
  submit: async (p) => { const r = await send('POST', '/submissions', { ...p, body: { completed_work: `ZZ-TEST load ${rnd(1e6)}` } }); if (r.status === 201) told.submissions.add(p.id); },
  day: (p) => send('GET', '/submissions/day', p),
  renew: async (p) => { const r = await send('POST', '/auth/refresh', { body: { refreshToken: p.refresh } }); if (r.status === 200) { p.token = r.body.accessToken; p.refresh = r.body.refreshToken; } },
  report: (p) => send('GET', `${pick([`/reports/submission-compliance?from=${addDays(today, -30)}&to=${today}`, `/reports/tasks?group_by=assignee&sort=open&order=desc`, `/submissions/status?from=${addDays(today, -7)}&to=${today}`, `/work-logs/summary?from=${addDays(today, -30)}&to=${today}&group_by=client`, '/reports/workload?sort=open_tasks', '/reports/task-ageing?sort=age_days&order=desc'])}&page=1&pageSize=25`, p),
  team: (p) => send('GET', '/dashboards/team', p),
  csv: (p) => send('GET', `/work-logs/summary?from=${addDays(today, -90)}&to=${today}&group_by=task&format=csv`, { ...p, name: 'GET /work-logs/summary (CSV)' }),
};
const MIX = {
  Employee: { dashboard: 3, list: 4, open: 5, log: 3, create: 1, comment: 1, submit: 1, day: 2, renew: 1 },
  other: { dashboard: 2, list: 4, open: 3, log: 1, create: 1, comment: 1, submit: 1, team: 2, report: 5, csv: 1, renew: 1 },
};

async function work(p, until) {
  const bag = Object.entries(p.kind === 'Employee' ? MIX.Employee : MIX.other).flatMap(([k, n]) => Array(n).fill(k));
  await wait(rnd(3000));
  while (performance.now() < until) {
    await actions[pick(bag)](p);
    await wait(2000 + rnd(4000)); // reads the page
  }
}

// ───────────────────────── everybody wants the same thing at once ─────────────────────────

async function contention(people) {
  const out = {};
  const mates = people.filter((p) => p.team === people[7].team && p.kind === 'Employee');
  const lead = people.find((p) => p.kind === 'Management');
  const make = async (extra) => (await send('POST', '/tasks', { ...lead, body: { task_title: `ZZ-TEST shared ${crypto.randomUUID()}`, team_id: mates[0].team, confirm_duplicate: true, ...extra } })).body.data;

  const t = await make({});
  const claims = await Promise.all(mates.map((p) => send('POST', `/tasks/${t.task_id}/claim`, { ...p, name: 'contention' })));
  out.claim = { people: mates.length, won: claims.filter((r) => r.status === 200).length, refused: claims.filter((r) => r.status === 409).length };

  const own = pick(people[7].tasks);
  const body = { update_text: 'ZZ-TEST double click', hours_spent: 1, client_entry_id: crypto.randomUUID() };
  const double = await Promise.all(Array.from({ length: 10 }, () => send('POST', `/tasks/${own}/updates`, { ...people[7], body, name: 'contention' })));
  out.same_entry_sent_10_times = { accepted: double.filter((r) => r.status < 300).length, stored: await prisma.task_updates.count({ where: { client_entry_id: body.client_entry_id } }) };

  const p = people[8];
  await prisma.task_updates.deleteMany({ where: { employee_id: p.id, work_date: asDate(today) } });
  const over = await Promise.all(Array.from({ length: 10 }, () => send('POST', `/tasks/${pick(p.tasks)}/updates`, { ...p, body: { update_text: 'ZZ-TEST 24 h', hours_spent: 5, client_entry_id: crypto.randomUUID() }, name: 'contention' })));
  const sum = await prisma.task_updates.aggregate({ where: { employee_id: p.id, work_date: asDate(today), deleted_at: null }, _sum: { hours_spent: true } });
  out.ten_times_5_hours = { accepted: over.filter((r) => r.status === 201).length, refused: over.filter((r) => r.status === 409).length, hours_stored: Number(sum._sum.hours_spent) };

  const q = people[9];
  await prisma.daily_submissions.deleteMany({ where: { employee_id: q.id, submission_date: asDate(today) } });
  const subs = await Promise.all(Array.from({ length: 10 }, () => send('POST', '/submissions', { ...q, body: { completed_work: 'ZZ-TEST same day' }, name: 'contention' })));
  out.same_day_submitted_10_times = { statuses: [...new Set(subs.map((r) => r.status))], stored: await prisma.daily_submissions.count({ where: { employee_id: q.id, submission_date: asDate(today) } }) };
  return out;
}

// ───────────────────────── run ─────────────────────────

const at = (list, q) => Math.round(list[Math.min(list.length - 1, Math.floor(list.length * q))] ?? 0);
const stats = (rows) => { const ms = rows.map((c) => c.ms).sort((a, b) => a - b); return { calls: rows.length, median: at(ms, 0.5), p95: at(ms, 0.95), max: at(ms, 1) }; };

async function main() {
  if (!/_test$/.test(new URL(process.env.DATABASE_URL).pathname)) throw new Error('Refusing to run: the database name does not end in _test');
  const { people } = await seed();
  const api = await startServer();
  const out = { users: USERS, seconds: SECONDS, database_delay_ms: DELAY };
  try {
    const t0 = performance.now();
    const statuses = await Promise.all(people.map(signIn)); // everybody in the same second
    out.sign_in = { ok: statuses.filter((s) => s === 200).length, refused: statuses.filter((s) => s !== 200).length, all_signed_in_after_ms: Math.round(performance.now() - t0) };
    const signIns = calls.splice(0);
    out.sign_in = { ...out.sign_in, ...stats(signIns) };
    const inside = people.filter((p) => p.token);

    const before = { entries: await prisma.task_updates.count(), comments: await prisma.task_comments.count() };
    const t1 = performance.now();
    await Promise.all(inside.map((p) => work(p, t1 + SECONDS * 1000)));
    const busy = calls.splice(0);
    out.work = { ...stats(busy), per_second: Math.round((busy.length / ((performance.now() - t1) / 1000)) * 10) / 10, per_person: Math.round(busy.length / inside.length) };
    out.errors = Object.fromEntries(Object.entries(Object.groupBy(busy.filter((c) => c.status === 0 || c.status >= 400), (c) => `${c.status} ${c.code}`)).map(([k, v]) => [k, v.length]));
    out.by_call = Object.fromEntries(Object.entries(Object.groupBy(busy, (c) => c.name)).map(([k, v]) => [k, stats(v)]).sort((a, b) => b[1].p95 - a[1].p95));
    const numbers = await prisma.tasks.findMany({ where: { task_title: { startsWith: 'ZZ-TEST load' } }, select: { task_number: true } });
    const hours = await prisma.task_updates.aggregate({ where: { update_text: 'ZZ-TEST load' }, _sum: { hours_spent: true } });
    out.data = {
      tasks: [told.tasks.length, numbers.length, new Set(told.tasks).size],
      work_entries: [told.entries, (await prisma.task_updates.count({ where: { update_text: 'ZZ-TEST load' } }))],
      hours: [told.hours, Number(hours._sum.hours_spent || 0)],
      comments: [told.comments, (await prisma.task_comments.count()) - before.comments],
      submissions: [told.submissions.size, await prisma.daily_submissions.count({ where: { submission_date: asDate(today) } })],
    };
    if (inside.length === USERS) out.contention = await contention(people);
    out.server_memory_mb = Math.round(Number(/VmRSS:\s+(\d+)/.exec(fs.existsSync(`/proc/${api.pid}/status`) ? fs.readFileSync(`/proc/${api.pid}/status`, 'utf8') : '')?.[1] || 0) / 1024);
    out.server_errors = (api.errors.match(/\n/g) || []).length;
    if (out.server_errors) console.error(api.errors.slice(0, 1500));
  } finally {
    api.kill();
    await prisma.$disconnect();
  }
  if (arg('json')) fs.writeFileSync(arg('json'), JSON.stringify(out, null, 1));
  console.log(JSON.stringify(out, null, 1));
  process.exit(0);
}
main().catch((e) => { console.error(e); process.exit(1); });
