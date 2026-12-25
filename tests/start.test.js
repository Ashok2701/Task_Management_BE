'use strict';

/** Starting the server the way hosts do: from another folder (iisnode starts it in src/) and on a pipe or socket. */
const fs = require('fs');
const http = require('http');
const os = require('os');
const path = require('path');
const { spawn } = require('child_process');

const { prisma, resetDb, seedOrg, PASSWORD } = require('./helpers');

const ROOT = path.join(__dirname, '..');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'nexus-start-'));
const app = path.join(dir, 'backend');
const children = [];

function start(env, cwd = path.join(app, 'src')) {
  const { DATABASE_URL, JWT_ACCESS_SECRET, JWT_REFRESH_SECRET, DOTENV_PATH, PORT, UPLOAD_DIR, TRUST_PROXY, ...clean } = process.env;
  const child = spawn(process.execPath, [path.join(app, 'src/server.js')], { cwd, env: { ...clean, NODE_ENV: 'production', TEST_RATE_LIMIT: 'true', ...env } });
  children.push(child);
  child.text = '';
  for (const s of [child.stdout, child.stderr]) s.on('data', (d) => { child.text += d; });
  child.done = new Promise((resolve) => child.on('exit', resolve));
  child.ready = new Promise((resolve) => {
    const t = setInterval(() => /listening on/.test(child.text) && (clearInterval(t), resolve()), 50);
    child.done.then(() => { clearInterval(t); resolve(); });
  });
  return child;
}
const call = (socketPath, url, { method = 'GET', body, headers } = {}) =>
  new Promise((resolve, reject) => {
    const req = http.request({ socketPath, path: url, method, headers: { 'content-type': 'application/json', ...headers } }, (res) => {
      let text = '';
      res.on('data', (d) => { text += d; });
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, text }));
    });
    req.on('error', reject);
    req.end(body && JSON.stringify(body));
  });

beforeAll(() => {
  // a copy of the backend with its own .env, as on a server
  fs.mkdirSync(app);
  fs.cpSync(path.join(ROOT, 'src'), path.join(app, 'src'), { recursive: true });
  fs.copyFileSync(path.join(ROOT, 'package.json'), path.join(app, 'package.json'));
  fs.symlinkSync(path.join(ROOT, 'node_modules'), path.join(app, 'node_modules'), 'junction');
  fs.writeFileSync(
    path.join(app, '.env'),
    [`DATABASE_URL="${process.env.DATABASE_URL}"`, `JWT_ACCESS_SECRET=${'a'.repeat(40)}`, `JWT_REFRESH_SECRET=${'b'.repeat(40)}`, 'PORT=4000', 'JOBS_ENABLED=false', 'AUTH_RATE_LIMIT_MAX=2', 'REFRESH_RATE_LIMIT_MAX=3', 'RATE_LIMIT_MAX=4', 'USER_RATE_LIMIT_MAX=6'].join('\n')
  );
});
afterAll(async () => {
  await prisma.$disconnect();
  for (const c of children) c.kill('SIGKILL');
  await Promise.all(children.map((c) => c.done));
  fs.rmSync(dir, { recursive: true, force: true });
});

test('starts from src/ on a pipe, finds .env, and limits logins per caller', async () => {
  const pipe = process.platform === 'win32' ? '\\\\.\\pipe\\nexus-start-test' : path.join(dir, 'api.sock');
  const server = start({ PORT: pipe });
  await server.ready;
  expect(server.text).toContain('listening on');
  expect((await call(pipe, '/health')).status).toBe(200);

  const login = (from) => call(pipe, '/api/v1/auth/login', { method: 'POST', body: { email: 'nobody@test.local', password: 'x' }, headers: { 'x-forwarded-for': from } });
  expect((await login('10.0.0.1')).status).toBe(401);
  expect((await login('10.0.0.1')).status).toBe(401);
  expect((await login('10.0.0.1')).status).toBe(429);
  expect((await login('10.0.0.2')).status).toBe(401);
  // an address the caller invents is ignored: the web server adds the real one at the end
  expect((await login('10.9.9.9, 10.0.0.1')).status).toBe(429);
  expect(server.text).not.toMatch(/ERR_ERL/);
}, 30000);

test('sign-in, session renewal and other calls have separate limits', async () => {
  const pipe = process.platform === 'win32' ? '\\\\.\\pipe\\nexus-limit-test' : path.join(dir, 'limit.sock');
  await start({ PORT: pipe }).ready;
  const from = (ip) => ({ 'x-forwarded-for': ip });
  const post = (url, body, ip) => call(pipe, `/api/v1/auth/${url}`, { method: 'POST', body, headers: from(ip) });
  const login = (ip) => post('login', { email: 'nobody@test.local', password: 'x' }, ip);
  const refresh = (ip) => post('refresh', { refreshToken: 'x'.repeat(40) }, ip);
  const other = (ip) => call(pipe, '/api/v1/auth/me', { headers: from(ip) });
  const statuses = async (fn, ip, n) => {
    const out = [];
    for (let i = 0; i < n; i++) out.push((await fn(ip)).status);
    return out;
  };

  expect(await statuses(login, '10.1.0.1', 3)).toEqual([401, 401, 429]);
  expect(await statuses(refresh, '10.1.0.1', 4)).toEqual([401, 401, 401, 429]); // not used up by the sign-ins
  expect(await statuses(other, '10.1.0.1', 5)).toEqual([401, 401, 401, 401, 429]); // nor by either of them
  expect(await statuses(other, '10.1.0.2', 5)).toEqual([401, 401, 401, 401, 429]);
  expect((await refresh('10.1.0.2')).status).toBe(401); // and the other way round
  expect((await login('10.1.0.2')).status).toBe(401);

  const limited = await refresh('10.1.0.1');
  expect(JSON.parse(limited.text).error).toMatchObject({ code: 'RATE_LIMITED', requestId: expect.any(String) });
  expect(Number(limited.headers['retry-after'])).toBeGreaterThan(0);

  // successful sign-ins do not count, so an office behind one address can sign in at the same time
  await resetDb();
  const { users } = await seedOrg();
  const good = (ip) => post('login', { email: users.john.email, password: PASSWORD }, ip);
  expect(await statuses(good, '10.1.0.3', 5)).toEqual([200, 200, 200, 200, 200]);
}, 30000);

test('one office address: every employee has a limit of their own', async () => {
  const pipe = process.platform === 'win32' ? '\\\\.\\pipe\\nexus-office-test' : path.join(dir, 'office.sock');
  const jwt = require('jsonwebtoken');
  await resetDb();
  const { users } = await seedOrg();
  await start({ PORT: pipe }).ready;
  const office = { 'x-forwarded-for': '10.2.0.1' };
  const login = (email, password) => call(pipe, '/api/v1/auth/login', { method: 'POST', body: { email, password }, headers: office });
  const token = async (u) => JSON.parse((await login(u.email, PASSWORD)).text).accessToken;
  const me = (t) => call(pipe, '/api/v1/auth/me', { headers: { ...office, ...(t && { authorization: `Bearer ${t}` }) } });
  const statuses = (list) => list.map((r) => r.status);
  const times = (n, fn) => Promise.all(Array.from({ length: n }, fn));
  const [john, paul] = [await token(users.john), await token(users.paul)];

  // one person uses up their own limit; a colleague at the same address goes on
  expect(statuses(await times(8, () => me(john))).sort()).toEqual([200, 200, 200, 200, 200, 200, 429, 429]);
  const colleague = await me(paul);
  expect([colleague.status, colleague.headers['ratelimit-policy']]).toEqual([200, '6;w=900']);
  // signing in again, or coming from another address, does not reset it
  expect((await me(await token(users.john))).status).toBe(429);
  expect((await call(pipe, '/api/v1/auth/me', { headers: { authorization: `Bearer ${john}`, 'x-forwarded-for': '10.2.0.9' } })).status).toBe(429);
  // an expired session of ours counts for the person, a forged one for the address
  const claims = { algorithm: 'HS256', subject: users.fsLead.id, issuer: 'tema-nexus', audience: 'tema-nexus-web', expiresIn: -60 };
  const expired = jwt.sign({ typ: 'access' }, 'a'.repeat(40), claims);
  const forged = jwt.sign({ typ: 'access' }, 'z'.repeat(40), claims);
  expect(statuses(await times(7, () => me(expired))).sort()).toEqual([401, 401, 401, 401, 401, 401, 429]);
  expect(statuses(await times(5, () => me(forged))).sort()).toEqual([401, 401, 401, 401, 429]);
  expect((await me()).status).toBe(429); // the same address without a sign-in
  expect((await me(paul)).status).toBe(200);

  // wrong passwords of one person stop only that account
  expect(statuses([await login('nobody@test.local', 'x'), await login('nobody@test.local', 'x'), await login(' NOBODY@test.local', 'x')])).toEqual([401, 401, 429]);
  expect(statuses(await Promise.all([users.john, users.paul, users.fsLead, users.x3Lead, users.outsider].map((u) => login(u.email, PASSWORD))))).toEqual([200, 200, 200, 200, 200]);
}, 30000);

test('trying many accounts from one address is stopped', async () => {
  const pipe = process.platform === 'win32' ? '\\\\.\\pipe\\nexus-spray-test' : path.join(dir, 'spray.sock');
  await start({ PORT: pipe, AUTH_ADDRESS_RATE_LIMIT_MAX: '5' }).ready;
  const guess = async (n, ip) => (await call(pipe, '/api/v1/auth/login', { method: 'POST', body: { email: `nobody${n}@test.local`, password: 'x' }, headers: { 'x-forwarded-for': ip } })).status;
  const out = [];
  for (let n = 0; n < 7; n += 1) out.push(await guess(n, '10.3.0.1'));
  expect(out).toEqual([401, 401, 401, 401, 401, 429, 429]);
  expect(await guess(9, '10.3.0.2')).toBe(401);
}, 30000);

test('passwords are checked beside the main thread, also when a thread fails', async () => {
  const passwords = require('../src/utils/password');
  const hash = await passwords.hash('Right-1', 10);
  let ticks = 0;
  const timer = setInterval(() => { ticks += 1; }, 5);
  const checks = await Promise.all(Array.from({ length: 12 }, (_, i) => passwords.compare(i % 2 ? 'Right-1' : 'Wrong-1', hash)));
  clearInterval(timer);
  expect(checks).toEqual(Array.from({ length: 12 }, (_, i) => i % 2 === 1));
  expect(ticks).toBeGreaterThan(5); // the main thread went on meanwhile
  const running = Array.from({ length: 8 }, () => passwords.compare('Right-1', hash));
  await Promise.all(passwords._threads.map((t) => t.worker.terminate()));
  expect(await Promise.all(running)).toEqual(Array(8).fill(true));
  expect(await passwords.compare('Right-1', hash)).toBe(true);
  await expect(passwords.compare('x', null)).rejects.toThrow();
});

test('web.config lets the error responses of the API through IIS', () => {
  const xml = fs.readFileSync(path.join(ROOT, 'deploy/web.config'), 'utf8').replace(/<!--[\s\S]*?-->/g, '');
  expect(xml).toMatch(/<httpErrors existingResponse="PassThrough" \/>/);
});

test('a wrong PORT and missing settings are explained, with the .env that was looked for', async () => {
  const bad = start({ PORT: 'abc' });
  await bad.done;
  expect(bad.text).toMatch(/PORT: must be a port number/);
  const missing = start({ DOTENV_PATH: path.join(dir, 'missing.env') });
  await missing.done;
  expect(missing.text).toMatch(/DATABASE_URL/);
  expect(missing.text).toMatch(/missing\.env \(NOT FOUND\)/);
}, 30000);

test('a relative UPLOAD_DIR and TRUST_PROXY=1 work from any folder', () => {
  const read = (env) =>
    JSON.parse(
      require('child_process').execFileSync(process.execPath, ['-e', `const c=require(${JSON.stringify(path.join(app, 'src/config'))});console.log(JSON.stringify([c.upload.dir,c.trustProxy,c.port]))`], {
        cwd: os.tmpdir(),
        env: { PATH: process.env.PATH, SystemRoot: process.env.SystemRoot, ...env },
      })
    );
  expect(read({ UPLOAD_DIR: './uploads', TRUST_PROXY: '1' })).toEqual([path.join(app, 'uploads'), 1, 4000]);
  expect(read({ TRUST_PROXY: 'false', PORT: '\\\\.\\pipe\\2f1c' })).toEqual([path.join(app, 'uploads'), 1, '\\\\.\\pipe\\2f1c']);
  expect(read({ TRUST_PROXY: 'false' })[1]).toBe(false);
  expect(read({ TRUST_PROXY: '10.0.0.0/8' })[1]).toBe('10.0.0.0/8');
});
