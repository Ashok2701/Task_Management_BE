'use strict';

/**
 * Reporting corrections before final UAT: daily reporting per employee, filters, sorting, paging,
 * CSV and the records behind each count. Runs in the business time zone of the live server, with
 * tasks created and closed around midnight, so that days are not mixed up with UTC days.
 */
process.env.APP_TIMEZONE = 'Asia/Kolkata';
const { prisma, resetDb, seedOrg, as, clearTokens } = require('./helpers');
const { businessDate, asDate, addDays, dayStart } = require('../src/utils/dates');
const { SORT_COLUMNS } = require('../src/modules/reports/reports.validation');
const { runDailyUpdateReminder } = require('../src/jobs/reminder.job');

const today = businessDate();
const from = addDays(today, -20);
const to = addDays(today, -1);
let u, teams, depts, scrum, people, clients, projects;

/** Small repeatable random numbers. */
let seed = 7;
const rnd = (n) => { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor((seed / 2147483648) * n); };
const pick = (list) => list[rnd(list.length)];
const at = (day, minutes) => new Date(dayStart(day).getTime() + minutes * 60000);

const get = async (user, url, status = 200) => {
  const r = await as(user).get(`/api/v1${url}`);
  if (r.status !== status) throw new Error(`${url}: ${r.status} ${JSON.stringify(r.body)}`);
  return r.body;
};

beforeAll(async () => {
  await resetDb();
  const org = await seedOrg();
  ({ users: u, teams, depts } = org);
  const role = await prisma.roles.create({ data: { role_name: 'Scrum Master' } });
  scrum = u.outsider;
  await prisma.employee_roles.create({ data: { employee_id: scrum.id, role_id: role.role_id } });
  await prisma.scrum_master_teams.create({ data: { employee_id: scrum.id, team_id: teams.fs.team_id } });
  await prisma.employees.updateMany({ data: { created_at: at(addDays(today, -60), 600) } });
  await prisma.application_settings.create({ data: { setting_key: 'calendar.weeklyOffDays', setting_value: [0] } });

  clients = [org.client, await prisma.clients.create({ data: { client_code: 'ZZ', client_name: 'ZZ-TEST Client' } })];
  projects = [org.project, await prisma.projects.create({ data: { project_code: 'ZZ-P', project_name: 'ZZ-TEST Project', client_id: clients[1].client_id, project_status: 'Planned' } })];
  people = [u.john, u.paul, u.fsLead, u.x3Lead, u.outsider];
  const statuses = ['Draft', 'New', 'Assigned', 'In_Progress', 'On_Hold', 'Blocked', 'Ready_for_Testing', 'Testing', 'Reopened', 'Completed', 'Completed', 'Cancelled'];
  const tasks = [];
  for (let i = 0; i < 160; i += 1) {
    const day = addDays(today, -rnd(45));
    const status = pick(statuses);
    const c = pick([null, clients[0], clients[1]]);
    const p = c && rnd(3) ? projects.find((x) => x.client_id === c.client_id) : null;
    // half of the times lie between 00:00 and 05:30 in India, which is still the day before in UTC
    const created = at(day, rnd(2) ? rnd(330) : 330 + rnd(1000));
    const closed = status === 'Completed' ? new Date(Math.min(Date.now(), at(addDays(day, rnd(10)), rnd(1440)).getTime())) : null;
    tasks.push(await prisma.tasks.create({
      data: {
        task_title: `ZZ-TEST ${i}${i % 9 ? '' : ', "quoted"'}`, created_by: pick(people).id, assigned_to: pick([null, ...people])?.id ?? null, team_id: pick([null, teams.fs, teams.fs, teams.x3, teams.qa])?.team_id ?? null,
        client_id: c?.client_id ?? null, project_id: p?.project_id ?? null, status, priority: pick(['Low', 'Medium', 'High', 'Critical']), percentage_completed: status === 'Completed' ? 100 : rnd(100), ...(status === 'Blocked' || rnd(6) === 0 ? { is_blocked: true, blocker_reason: 'ZZ-TEST' } : {}),
        created_at: created, task_date: asDate(day), due_date: rnd(4) ? asDate(addDays(day, 1 + rnd(40))) : null, closed_at: i % 5 ? closed : null, actual_completion_date: closed,
        deleted_at: rnd(12) === 0 ? new Date() : null,
        ...(rnd(2) ? { planning: { create: { estimated_hours: rnd(4) ? 1 + rnd(30) : null, remaining_hours: rnd(3) ? null : rnd(10) } } } : {}),
      },
    }));
  }
  // the database writes the history at the moment of the insert
  await prisma.$executeRaw`UPDATE tema_nexus.task_status_history h SET changed_at = t.created_at FROM tema_nexus.tasks t WHERE t.task_id = h.task_id`;
  await prisma.task_updates.createMany({
    data: Array.from({ length: 260 }, () => ({
      task_id: pick(tasks).task_id, employee_id: pick(people).id, update_text: pick(['Did, "things"', '=SUM(A1)', 'Line one\nLine two']), hours_spent: pick([null, 0.5, 1, 2.25]),
      work_date: asDate(addDays(today, -rnd(25))), deleted_at: rnd(10) ? null : new Date(),
    })),
  });
  for (let i = 0; i < 60; i += 1) {
    const receiving = pick([teams.fs, teams.x3, teams.qa]);
    const created = at(addDays(today, -rnd(30)), rnd(2) ? rnd(330) : rnd(1400));
    await prisma.task_dependencies.create({
      data: {
        main_task_id: pick(tasks).task_id, dependency_team_id: receiving.team_id, allocated_employee_id: rnd(2) ? pick(people.filter((x) => x.team_id === receiving.team_id)).id : null,
        dependency_description: `ZZ-TEST dependency ${i}`, status: pick(['Assigned', 'Acknowledged', 'In_Progress', 'Blocked', 'Completed', 'Cancelled']), assigned_by: u.john.id,
        created_at: created < new Date() ? created : new Date(), assigned_at: created, due_date: asDate(addDays(today, rnd(30) - 15)),
      },
    });
  }
  for (const e of people) {
    for (let n = 1; n <= 20; n += 1) {
      if (!rnd(3)) continue;
      const day = addDays(today, -n);
      const sent = at(rnd(4) ? day : addDays(day, 1), 60 + rnd(1000));
      await prisma.daily_submissions.create({ data: { employee_id: e.id, submission_date: asDate(day), completed_work: 'ZZ-TEST', submitted_at: sent, first_submitted_at: sent } });
    }
  }
  clearTokens();
});
afterAll(() => prisma.$disconnect());

/** Every report with the parameters it needs. */
const span = `from=${from}&to=${to}`;
const REPORTS = {
  'task-report': `/reports/tasks?${span}`,
  'dependency-report': `/reports/dependencies?${span}`,
  'submission-report': `/reports/submissions?${span}`,
  'daily-updates': `/reports/daily-updates?${span}`,
  'employee-summary': `/reports/employee-summary?${span}`,
  'task-history': `/reports/task-history?${span}`,
  'activity-trends': `/reports/trends?${span}`,
  workload: '/reports/workload?priority=Low,High,Critical,Medium',
  'task-ageing': '/reports/task-ageing?min_age_days=0',
  blockers: `/reports/blockers?${span}`,
  'submission-compliance': `/reports/submission-compliance?${span}`,
  effort: `/reports/effort?${span}`,
  'data-quality': '/reports/data-quality?',
  'data-quality-records': '/reports/data-quality/open_tasks_without_client?',
  'client-summary': `/reports/client-summary?${span}`,
  'project-progress': `/reports/project-progress?${span}`,
};
const ORG_ONLY = ['data-quality', 'data-quality-records', 'client-summary', 'project-progress'];
const all = (url) => `${url}&page=1&pageSize=100`;

// ───────────────────────── 5. drill-down ─────────────────────────

/** Follows every link of an object and compares the number with what the list returns. */
async function followLinks(user, o, name) {
  let followed = 0;
  for (const [field, url] of Object.entries(o.drilldown || {})) {
    if (!url) {
      expect(o[field]).toBe(0);
      continue;
    }
    const body = await get(user, `${url}${url.includes('?') ? '&' : '?'}page=1&pageSize=1`);
    const shown = field === 'hours' || field.startsWith('hours_logged') ? body.meta.total_hours : body.meta.total;
    const counted = o.counts?.[field] ?? o[field];
    if (shown !== counted) throw new Error(`${name} ${field}: the report says ${counted}, ${url} lists ${shown}`);
    followed += 1;
  }
  return followed;
}

describe('Records behind the counts', () => {
  const variants = {
    'task-report': [...['team', 'client', 'project', 'assignee', 'status', 'priority', 'category', 'source'].map((g) => `&group_by=${g}`), '&group_by=assignee&status=New,Blocked&priority=High,Low'],
    'dependency-report': ['', '&status=Blocked,Assigned', '&priority=High'],
    effort: [...['client', 'project', 'team', 'assignee'].map((g) => `&group_by=${g}`), '&group_by=project&bucket=open&priority=High'],
  };
  const users = () => ({ management: u.management, 'Team Lead': u.fsLead, 'Scrum Master': scrum });

  test.each(['management', 'Team Lead', 'Scrum Master'])('%s: every count equals the list it opens', async (who) => {
    const user = users()[who];
    let followed = 0;
    for (const [name, url] of Object.entries(REPORTS)) {
      if (who !== 'management' && ORG_ONLY.includes(name)) continue;
      const extras = [...(variants[name] || ['']), `&department_id=${depts.eng.department_id}`].filter((x) => !(x.includes('department') && name.startsWith('data-quality')));
      for (const extra of extras) {
        const { data } = await get(user, `${url}${extra}`);
        const parts = [...data.rows, data.totals, ...(data.buckets || []), data.counts && { ...data.counts, drilldown: data.drilldown }].filter(Boolean);
        for (const part of parts) {
          // a Team Lead's people may also have tasks of teams the lead cannot open
          if (who !== 'management' && ['workload', 'employee-summary'].includes(name)) continue;
          followed += await followLinks(user, part, `${who} ${name}${extra}`);
        }
      }
    }
    expect(followed).toBeGreaterThan(300);
  }, 180000);

  test('unassigned, no project and no client have a list', async () => {
    for (const [group, label, flag] of [['assignee', 'Unassigned', 'unassigned'], ['project', 'No project', 'no_project'], ['client', 'No client', 'no_client'], ['team', 'Unassigned', 'no_team']]) {
      const { data } = await get(u.management, `${REPORTS['task-report']}&group_by=${group}`);
      const row = data.rows.find((r) => r.key === null);
      expect(row).toMatchObject({ label });
      expect(row.open).toBeGreaterThan(0);
      const list = await get(u.management, `/tasks?${flag}=true&bucket=open&created_to=${to}&pageSize=100`);
      expect(list.meta.total).toBe(row.open);
      const column = { unassigned: 'assigned_to', no_project: 'project_id', no_client: 'client_id', no_team: 'team_id' }[flag];
      expect(list.data.every((t) => t[column] === null)).toBe(true);
    }
  });

  test('dashboards: dependency counts, and the hours summary', async () => {
    for (const user of [u.management, u.fsLead, scrum]) {
      const { data } = await get(user, '/dashboards/team');
      const d = data.dependencies_received;
      await followLinks(user, { ...d, open: Object.values(d.by_status).reduce((a, b) => a + b, 0) }, 'team dashboard');
    }
    const { data } = await get(u.management, '/dashboards/management');
    for (const r of data.open_dependencies_by_team) await followLinks(u.management, r, 'management dashboard');
    await followLinks(u.management, data.summary, 'management summary');
    for (const group of ['employee', 'team', 'client', 'project', 'task', 'date']) {
      const s = await get(u.management, all(`/work-logs/summary?${span}&group_by=${group}`));
      for (const r of s.data.rows) await followLinks(u.management, r, `hours by ${group}`);
    }
  }, 60000);

  test('data quality: all records of a check, not only the first 50', async () => {
    const { data } = await get(u.management, '/reports/data-quality');
    const row = data.rows.find((r) => r.key === 'open_tasks_without_estimate');
    const full = await get(u.management, all('/reports/data-quality/open_tasks_without_estimate?sort=name&order=desc'));
    expect(full.meta.total).toBe(row.count);
    expect(full.data.rows).toHaveLength(row.count);
    await get(u.management, '/reports/data-quality/nothing', 404);
    await get(u.fsLead, '/reports/data-quality/open_tasks_without_estimate', 403);
  });
});

// ───────────────────────── 3. sorting and paging, 4. CSV ─────────────────────────

const RANK = { Low: 0, Medium: 1, High: 2, Critical: 3 };
const collate = (a, b) => (typeof a === 'string' ? a.localeCompare(b) : (a > b) - (a < b));
function expectSorted(rows, column, order) {
  const values = rows.map((r) => (column === 'priority' ? RANK[r[column]] : r[column]));
  const filled = values.filter((v) => v !== null);
  expect(values.slice(0, filled.length)).toEqual(filled); // empty values last
  const wanted = [...filled].sort((a, b) => (order === 'desc' ? -1 : 1) * collate(a, b));
  expect(filled).toEqual(wanted);
}
/** Minimal CSV reader: quoted fields, doubled quotes, line breaks inside quotes. */
function readCsv(text) {
  const rows = [[]];
  let field = '';
  let quoted = false;
  for (let i = 0; i < text.length; i += 1) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { field += '"'; i += 1; } else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ',' || c === '\n') {
      rows[rows.length - 1].push(field);
      field = '';
      if (c === '\n') rows.push([]);
    } else field += c;
  }
  rows[rows.length - 1].push(field);
  const [header, ...body] = rows;
  return body.map((r) => Object.fromEntries(header.map((h, i) => [h, r[i]])));
}

describe('Sorting, paging and CSV', () => {
  test.each(Object.keys(REPORTS))('%s sorts by every column over all rows', async (name) => {
    for (const column of SORT_COLUMNS[name]) {
      for (const order of ['asc', 'desc']) {
        const { data } = await get(u.management, `${REPORTS[name]}&sort=${column}&order=${order}`);
        if (data.rows.length) expect(data.rows[0]).toHaveProperty(column);
        expectSorted(data.rows, column, order);
      }
    }
    await get(u.management, `${REPORTS[name]}&sort=password`, 422);
  }, 60000);

  test.each(Object.keys(REPORTS))('%s: the pages and the CSV file hold the same rows in the same order', async (name) => {
    const column = SORT_COLUMNS[name][SORT_COLUMNS[name].length - 1];
    const url = `${REPORTS[name]}&sort=${column}&order=desc`;
    const whole = (await get(u.management, url)).data;
    const paged = [];
    let page = 1;
    let meta;
    do {
      const body = await get(u.management, `${url}&page=${page}&pageSize=7`);
      meta = body.meta;
      paged.push(...body.data.rows);
      expect(body.data.totals).toEqual(whole.totals); // totals are those of the whole report on every page
      page += 1;
    } while (page <= meta.totalPages);
    expect(meta.total).toBe(whole.rows.length);
    expect(paged).toEqual(whole.rows);
    const csv = await as(u.management).get(`/api/v1${url}&format=csv&page=2&pageSize=7`);
    expect(csv.headers['content-type']).toMatch(/text\/csv/);
    const rows = readCsv(csv.text);
    expect(rows).toHaveLength(whole.rows.length);
    expect(rows.length).toBeGreaterThan(0);
    expect(rows[0]).not.toHaveProperty('drilldown');
  }, 60000);

  test('tasks, dependencies and work entries: every sort gives each record once over all pages', async () => {
    const lists = {
      '/tasks?bucket=all': ['created_at', 'updated_at', 'due_date', 'task_date', 'priority', 'task_number', 'closed_at', 'task_title', 'status', 'percentage_completed', 'assignee', 'team', 'client', 'project'],
      '/dependencies?scope=all': ['due_date', 'created_at', 'status', 'team', 'employee', 'task_number', 'completed_at'],
      '/work-logs?view=all': ['work_date', 'hours_spent', 'created_at', 'employee', 'task_number', 'client', 'project'],
    };
    for (const [url, columns] of Object.entries(lists)) {
      for (const column of columns) {
        const seen = new Set();
        let meta;
        let page = 1;
        do {
          const body = await get(u.management, `${url}&sort=${column}&order=asc&page=${page}&pageSize=50`);
          meta = body.meta;
          body.data.forEach((r) => seen.add(r.task_update_id || r.dependency_id || r.task_id));
          page += 1;
        } while (page <= meta.totalPages);
        expect([url, column, seen.size]).toEqual([url, column, meta.total]);
      }
    }
  }, 60000);

  test('Hours Logged: the CSV file has the rows of the report, with the same filters and people', async () => {
    for (const user of [u.management, u.fsLead, scrum, u.john]) {
      for (const filter of ['', `&client_id=${clients[0].client_id}`, `&team_id=${teams.fs.team_id}&priority=High,Low`, `&department_id=${depts.erp.department_id}`]) {
        const url = `/work-logs/summary?${span}&group_by=employee${filter}&sort=hours&order=desc`;
        const json = await get(user, all(url));
        const rows = readCsv((await as(user).get(`/api/v1${url}&format=csv`)).text);
        expect(rows.filter((r) => r.label).map((r) => [r.label, Number(r.hours)])).toEqual(json.data.rows.map((r) => [r.label, r.hours]));
        expect(rows.reduce((n, r) => n + Number(r.hours || 0), 0)).toBeCloseTo(json.data.total_hours, 2);

        const entries = await get(user, all(`/work-logs?${span}${filter}`));
        const file = readCsv((await as(user).get(`/api/v1/work-logs?${span}${filter}&format=csv`)).text);
        expect(file.filter((r) => r.work_date)).toHaveLength(entries.meta.total);
        expect(file.reduce((n, r) => n + Number(r.hours_spent || 0), 0)).toBeCloseTo(entries.meta.total_hours, 2);
        expect(file.some((r) => r.update_text?.startsWith('='))).toBe(false); // no formulas in a spreadsheet
      }
    }
  });

  test('Day-by-day Status: the CSV file has the rows of all pages, with the same filters and people', async () => {
    for (const user of [u.management, u.fsLead, scrum, u.john]) {
      for (const filter of ['', '&status=Missing', `&team_id=${teams.fs.team_id}`, `&department_id=${depts.erp.department_id}`, `&client_id=${clients[1].client_id}`]) {
        const url = `/submissions/status?${span}${filter}&sort=employee_name&order=asc`;
        const json = await get(user, all(url));
        const rows = readCsv((await as(user).get(`/api/v1${url}&format=csv`)).text).filter((r) => r.date);
        expect(rows).toHaveLength(json.meta.total);
        expect(rows.slice(0, 100).map((r) => [r.date, r.employee_name, r.status])).toEqual(json.data.map((r) => [r.date, r.employee_name, r.status]));
      }
    }
    const none = await as(u.john).get(`/api/v1/submissions/status?${span}&team_id=${teams.x3.team_id}&format=csv`);
    expect(none.text).toBe('date,employee_name,team_name,status,submitted_at,hours_logged,entry_count,tasks_worked');
  });

  test('negative numbers stay numbers in CSV, text formulas do not', () => {
    const { toCsv } = require('../src/utils/csv');
    expect(toCsv([{ a: -3.5, b: '-3', c: '=1+1' }])).toBe("a,b,c\n-3.5,'-3,'=1+1");
  });
});

// ───────────────────────── 2. filters and scope ─────────────────────────

describe('Filters and scope', () => {
  const TASK_REPORTS = ['task-report', 'task-ageing', 'effort', 'client-summary', 'project-progress', 'employee-summary', 'workload'];
  const countOf = (name, data) => {
    const field = { 'task-report': 'open', effort: 'tasks', workload: 'open_tasks' }[name] || 'total_tasks';
    return name === 'task-ageing' ? data.rows.length : data.rows.reduce((n, r) => n + r[field], 0);
  };

  test('team, department, employee, client, project, status and priority narrow every task report', async () => {
    const live = await prisma.tasks.findMany({ where: { deleted_at: null }, include: { task_updates: { where: { deleted_at: null } }, team: true } });
    const isOpen = (t) => !['Completed', 'Cancelled'].includes(t.status);
    const base = {
      'task-report': isOpen, 'task-ageing': isOpen, effort: () => true, 'client-summary': (t) => t.client_id, 'project-progress': (t) => t.project_id,
      'employee-summary': (t) => t.assigned_to, workload: (t) => t.assigned_to && isOpen(t) && t.status !== 'Draft',
    };
    const filters = [
      [`client_id=${clients[0].client_id}`, (t) => t.client_id === clients[0].client_id],
      [`project_id=${projects[1].project_id}`, (t) => t.project_id === projects[1].project_id],
      [`employee_id=${u.john.id}`, (t) => t.assigned_to === u.john.id],
      ['priority=High,Critical', (t) => ['High', 'Critical'].includes(t.priority)],
      ['status=In Progress,Ready_for_Testing', (t) => ['In_Progress', 'Ready_for_Testing'].includes(t.status)],
      [`team_id=${teams.fs.team_id}`, (t) => t.team_id === teams.fs.team_id],
      [`department_id=${depts.erp.department_id}`, (t) => t.team?.department_id === depts.erp.department_id],
    ];
    for (const name of TASK_REPORTS) {
      const path = REPORTS[name].split('?')[0];
      for (const [param, matches] of filters) {
        if (['employee-summary', 'workload'].includes(name) && /team_id|department_id/.test(param)) continue; // there it is the employee's team
        if (name === 'workload' && param.startsWith('status')) continue;
        // these three open with the last 30 days, or need no period
        const { data } = await get(u.management, `${path}?${param}`);
        expect([name, param, countOf(name, data)]).toEqual([name, param, live.filter(base[name]).filter(matches).length]);
      }
    }
  }, 60000);

  test('the period: creation day in the business time zone, or the days worked for effort', async () => {
    const inside = (d) => businessDate(d) >= from && businessDate(d) <= to;
    const live = await prisma.tasks.findMany({ where: { deleted_at: null }, include: { task_updates: { where: { deleted_at: null } } } });
    const sum = async (name) => (await get(u.management, REPORTS[name])).data.totals;
    expect((await sum('task-report')).created).toBe(live.filter((t) => inside(t.created_at)).length);
    expect((await sum('task-report')).completed).toBe(live.filter((t) => t.status === 'Completed' && inside(t.closed_at || t.actual_completion_date) && businessDate(t.created_at) <= to).length);
    expect((await sum('client-summary')).total_tasks).toBe(live.filter((t) => t.client_id && inside(t.created_at)).length);
    expect((await sum('employee-summary')).total_tasks).toBe(live.filter((t) => t.assigned_to && inside(t.created_at)).length);
    expect((await sum('activity-trends')).tasks_created).toBe(live.filter((t) => inside(t.created_at)).length);
    const worked = live.filter((t) => t.task_updates.some((x) => inside(x.work_date)));
    const effort = await sum('effort');
    expect(effort.tasks).toBe(worked.length);
    const hours = (list) => list.reduce((n, x) => n + Number(x.hours_spent || 0), 0);
    expect(effort.actual_hours).toBeCloseTo(worked.reduce((n, t) => n + hours(t.task_updates), 0), 2);
    expect(effort.hours_in_period).toBeCloseTo(worked.reduce((n, t) => n + hours(t.task_updates.filter((x) => inside(x.work_date))), 0), 2);
    expect((await sum('activity-trends')).hours_logged).toBeCloseTo(effort.hours_in_period, 2);
    expect((await get(u.management, all(`/work-logs/summary?${span}`))).data.total_hours).toBeCloseTo(effort.hours_in_period, 2);
    await get(u.management, `/reports/tasks?from=${to}&to=${from}`, 422);
  });

  test('a Team Lead and a Scrum Master get only their teams, whatever they ask for', async () => {
    for (const user of [u.fsLead, scrum]) {
      for (const [name, url] of Object.entries(REPORTS)) {
        if (ORG_ONLY.includes(name)) {
          await get(user, url, 403);
          continue;
        }
        await get(user, `${url}&team_id=${teams.x3.team_id}`, 403);
        const { data } = await get(user, `${url}&department_id=${depts.erp.department_id}`);
        const found = name === 'activity-trends' ? data.rows.filter((r) => r.tasks_created || r.hours_logged || r.daily_submissions) : data.rows;
        expect([name, found]).toEqual([name, []]);
      }
      const ageing = (await get(user, '/reports/task-ageing')).data.rows;
      expect(ageing.length).toBeGreaterThan(0);
      expect(ageing.every((r) => r.team_name === 'Full Stack')).toBe(true);
      const compliance = (await get(user, REPORTS['submission-compliance'])).data.rows;
      expect(compliance.map((r) => r.employee_name).sort()).toEqual(['FS Lead', 'John']);
      expect((await get(user, `${REPORTS['daily-updates']}&employee_id=${u.paul.id}`)).data.rows).toEqual([]);
    }
    for (const url of Object.values(REPORTS)) await get(u.john, url, 403);
    // an employee's own lists stay their own
    const mine = await get(u.john, all(`/work-logs?${span}&department_id=${depts.eng.department_id}`));
    expect(new Set(mine.data.map((x) => x.employee_id))).toEqual(new Set([u.john.id]));
  }, 60000);
});

// ───────────────────────── 6. estimated versus actual ─────────────────────────

test('estimated, actual and remaining hours of known tasks', async () => {
  const project = await prisma.projects.create({ data: { project_code: 'ZZ-E', project_name: 'ZZ-TEST Effort', client_id: clients[0].client_id } });
  const mk = (title, planning, hours, extra = {}) => prisma.tasks.create({
    data: {
      task_title: title, created_by: u.john.id, assigned_to: u.john.id, team_id: teams.fs.team_id, client_id: clients[0].client_id, project_id: project.project_id, status: 'In_Progress', ...extra,
      ...(planning ? { planning: { create: planning } } : {}),
      task_updates: { create: hours.map(([n, h]) => ({ employee_id: u.john.id, update_text: 'ZZ-TEST', hours_spent: h, work_date: asDate(addDays(today, -n)) })) },
    },
  });
  await mk('Over', { estimated_hours: 10, remaining_hours: 4 }, [[3, 5], [2, 4]]); // 9 + 4 − 10 = +3
  await mk('Under', { estimated_hours: 8 }, [[40, 1], [2, 2]], { percentage_completed: 75 }); // remaining 2: 3 + 2 − 8 = −3
  await mk('Done', { estimated_hours: 6, remaining_hours: 5 }, [[2, 7]], { status: 'Completed', percentage_completed: 100, closed_at: new Date() }); // nothing remains: +1
  await mk('No estimate', null, [[2, 1.5]]);
  await mk('Untouched', { estimated_hours: 3 }, []);
  const effort = async (extra) => (await get(u.fsLead, `/reports/effort?project_id=${project.project_id}${extra}`)).data;
  const whole = { tasks: 5, tasks_without_estimate: 1, estimated_hours: 27, actual_hours: 20.5, hours_in_period: 20.5, remaining_hours: 9, forecast_variance_hours: 1 };
  expect((await effort('&group_by=project')).rows).toEqual([expect.objectContaining({ label: 'ZZ-TEST Effort', ...whole })]);
  for (const group of ['task', 'client', 'team', 'assignee']) expect((await effort(`&group_by=${group}`)).totals).toEqual(whole);
  const by = Object.fromEntries((await effort('&group_by=task')).rows.map((r) => [r.label.replace(/^\S+ /, ''), r.forecast_variance_hours]));
  expect(by).toEqual({ Over: 3, Under: -3, Done: 1, 'No estimate': 0, Untouched: 0 });
  // tasks worked on since three days ago: estimate and actual stay whole, the period is separate
  expect((await effort(`&from=${addDays(today, -3)}&to=${today}`)).totals).toMatchObject({ tasks: 4, estimated_hours: 24, actual_hours: 20.5, hours_in_period: 19.5 });
  await prisma.tasks.updateMany({ where: { project_id: project.project_id }, data: { deleted_at: new Date() } });
});

// ───────────────────────── 1. daily work reporting required ─────────────────────────

describe('Daily Work Reporting Required', () => {
  // the latest working day in the past (Sunday is off in this file)
  const day = asDate(to).getUTCDay() === 0 ? addDays(to, -1) : to;
  const url = (e) => `/api/v1/employees/${e.id}`;
  const set = (actor, e, value) => as(actor).patch(url(e), { daily_reporting_required: value });
  const names = (rows) => rows.map((r) => r.employee_name).sort();
  beforeAll(() => prisma.daily_submissions.deleteMany({ where: { submission_date: asDate(day) } }));

  /** Everything that names or counts people who should have reported. */
  async function expectAsked(expected) {
    const missing = (await get(u.management, `/submissions/missing?date=${day}`)).data;
    expect(names(missing.employees)).toEqual(expected);
    const oneDay = `from=${day}&to=${day}`;
    expect(names((await get(u.management, `/reports/submission-compliance?${oneDay}`)).data.rows)).toEqual(expected);
    expect(names((await get(u.management, `/reports/submissions?${oneDay}`)).data.rows.filter((r) => r.days_missing))).toEqual(expected);
    expect(names((await get(u.management, all(`/submissions/status?${oneDay}&status=Missing`))).data)).toEqual(expected);
    const preview = (await as(u.admin).post('/api/v1/reminders', { type: 'daily_update', date: day, dry_run: true })).body.data;
    expect(names(preview.sent.map((s) => s.employee))).toEqual(expected.filter((n) => n !== 'Admin'));
    return { missing, preview };
  }
  const usual = ['Dept Head', 'FS Lead', 'John', 'Olga', 'Paul', 'X3 Lead'];

  test('by role: required for Employee, Scrum Master and Team Lead; optional for Management, Administrator and SuperAdmin', async () => {
    const { missing, preview } = await expectAsked(usual);
    expect(names(missing.not_required)).toEqual(['Admin', 'Manager', 'Ops Admin']);
    expect(preview.skipped.filter((s) => s.reason === 'NOT_REQUIRED').map((s) => s.employee.employee_name).sort()).toEqual(['Manager', 'Ops Admin']);
    const read = async (e) => { const { data } = await get(u.opsAdmin, `/employees/${e.id}`); return [data.daily_reporting_required, data.daily_reporting]; };
    expect(await read(u.john)).toEqual([true, { setting: null, role_default: true, source: 'role' }]);
    expect(await read(u.management)).toEqual([false, { setting: null, role_default: false, source: 'role' }]);
    expect((await get(u.management, `/submissions/day?date=${day}`)).data.status).toBe('NotRequired');
    expect((await get(u.management, '/dashboards/me')).data.daily_submission_status_today).toMatch(/NotRequired/);
  });

  test('an Administrator sets it per employee; it applies everywhere and is audited', async () => {
    const on = await set(u.opsAdmin, u.management, true);
    expect(on.body.data).toMatchObject({ daily_reporting_required: true, daily_reporting: { setting: true, role_default: false, source: 'employee' } });
    expect((await set(u.opsAdmin, u.john, false)).status).toBe(200);
    await expectAsked([...usual.filter((n) => n !== 'John'), 'Manager'].sort());

    const team = (await get(u.fsLead, '/dashboards/team')).data;
    expect(team.daily_submissions_today).toMatchObject(asDate(today).getUTCDay() === 0 ? { missing: 0, not_required: 1 } : { expected: 1, not_required: 1 });
    expect(names(team.missing_daily_submission_today)).not.toContain('John');
    const log = await prisma.audit_logs.findFirst({ where: { action: 'EMPLOYEE_UPDATE', entity_id: u.john.id }, orderBy: { occurred_at: 'desc' } });
    expect([log.old_values.daily_reporting_required, log.new_values.daily_reporting_required]).toEqual([null, false]);

    // null goes back to the rule of the role
    await set(u.opsAdmin, u.management, null);
    expect((await set(u.admin, u.john, null)).body.data.daily_reporting).toMatchObject({ setting: null, source: 'role' });
    await expectAsked(usual);
  });

  test('only Administrators and Super Admins may set it', async () => {
    for (const actor of [u.management, u.fsLead, scrum, u.john]) expect((await set(actor, u.paul, false)).status).toBe(403);
    expect((await set(u.john, u.john, false)).status).toBe(403);
    expect((await set(u.opsAdmin, u.admin, true)).status).toBe(403); // an Administrator cannot change a Super Admin
    const create = (actor, n) => as(actor).post('/api/v1/employees', { employee_name: `ZZ-TEST New ${n}`, email: `new${n}@test.local`, daily_reporting_required: false });
    expect((await create(u.management, 1)).status).toBe(403);
    const made = await create(u.opsAdmin, 2);
    expect(made.body.data).toMatchObject({ daily_reporting_required: false });
    await prisma.employees.delete({ where: { employee_id: made.body.data.employee_id } });
    expect((await as(u.management).patch(url(u.paul), { employee_name: 'Paul' })).status).toBe(200); // other fields as before
    expect((await get(u.opsAdmin, '/me/modules')).data.modules.find((m) => m.key === 'employees').actions).toContain('manage_daily_reporting');
    expect((await get(u.management, '/me/modules')).data.modules.find((m) => m.key === 'employees').actions).not.toContain('manage_daily_reporting');
  });

  test('several roles: the highest one decides', async () => {
    const lead = await prisma.roles.findFirst({ where: { role_name: 'Team Lead' } });
    const row = await prisma.employee_roles.create({ data: { employee_id: u.management.id, role_id: lead.role_id } });
    await expectAsked(usual);
    await prisma.employee_roles.delete({ where: { employee_role_id: row.employee_role_id } }).catch(() => prisma.employee_roles.deleteMany({ where: { employee_id: u.management.id, role_id: lead.role_id } }));
  });

  test('inactive accounts are left out', async () => {
    await prisma.employees.update({ where: { employee_id: u.paul.id }, data: { account_status: 'Inactive' } });
    await expectAsked(usual.filter((n) => n !== 'Paul'));
    await prisma.employees.update({ where: { employee_id: u.paul.id }, data: { account_status: 'Active' } });
  });

  test('a report sent without having to does not change the compliance figures', async () => {
    const before = (await get(u.management, `/reports/submission-compliance?from=${day}&to=${day}`)).data.totals;
    await prisma.daily_submissions.create({ data: { employee_id: u.management.id, submission_date: asDate(day), completed_work: 'Voluntary' } });
    expect((await get(u.management, `/reports/submission-compliance?from=${day}&to=${day}`)).data.totals).toEqual(before);
    const status = (await get(u.management, all(`/submissions/status?from=${day}&to=${day}`))).data;
    expect(status.find((r) => r.employee_name === 'Manager')).toMatchObject({ status: expect.stringMatching(/Submitted|Late/), daily_reporting_required: false });
  });

  test('the automatic reminder leaves them out too, and is off by default', async () => {
    expect(await runDailyUpdateReminder(at(today, 1430))).toEqual({ sent: 0 });
    await prisma.application_settings.create({ data: { setting_key: 'reminders.dailyUpdate', setting_value: { enabled: true, time: '18:00' } } });
    await prisma.application_settings.update({ where: { setting_key: 'calendar.weeklyOffDays' }, data: { setting_value: [] } });
    await prisma.daily_submissions.deleteMany({ where: { submission_date: asDate(today) } });
    await set(u.opsAdmin, u.john, false);
    await runDailyUpdateReminder(at(today, 1430));
    const reminded = await prisma.reminder_log.findMany({ where: { reminder_type: 'daily_update' }, select: { recipient_id: true } });
    expect(reminded.map((r) => r.recipient_id).sort()).toEqual([u.fsLead.id, u.x3Lead.id, u.paul.id, u.outsider.id].sort());
  });
});
