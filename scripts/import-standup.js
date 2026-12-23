'use strict';

/**
 * Imports the legacy "Daily_Standup_PMO_TEMA_New" Google Sheet into tema_nexus.
 *
 *   node scripts/import-standup.js --file data/standup.csv              (dry run, read-only)
 *   node scripts/import-standup.js --file data/standup.csv --apply      (writes, one transaction)
 *
 * Options
 *   --file <csv>          CSV export of the standup tab (File > Download > .csv). Required.
 *   --apply               Write to the database. Without it nothing is changed (READ ONLY transaction).
 *   --offline             Dry run without a database: only parses and validates the sheet.
 *   --owner-map <csv>     Optional "sheet_name,email" lines for owners whose sheet name does not
 *                         match an employee name (e.g. "Lalitha K,lalitha.k@tema-systems.com").
 *   --owners <csv>        Optional "sheet_name,employee_name,email,team" list (see data/owners.csv).
 *                         Owners listed with an email that is not an employee yet are CREATED as
 *                         employees (Active, "Employee" role, no password) when you --apply.
 *   --client-map <csv>    Optional "sheet_name,client_name" lines to merge spellings of one client
 *                         (e.g. "jw stone,JW STONE").
 *   --project-map <csv>   Optional "sheet_project,project_name" lines that point the free-text project
 *                         column at real projects (e.g. "RoutePlanner,Route Planner").
 *   --create-projects     Create a project (under the row's client) for every project value that does
 *                         not match an existing one. Off by default: the column is free text with
 *                         ~290 spellings, so unmatched values are kept in the task description instead.
 *   --no-create-clients   Do not create missing clients; import those rows without a client instead.
 *   --report <file>       Where to write the report (default data/import-report-<time>.txt).
 *
 * What it does, per sheet row (rows with no Date, Owner and Notes are ignored):
 *   1. keeps the raw row in excel_task_import_staging (one staging row per sheet row, reused on re-runs)
 *   2. creates one task: title = first line of Notes, description = Notes, owner = assignee,
 *      client / project / team / category / status / priority / % / ETA / blocker from the row,
 *      Visible / Constant / Reason into tasks.legacy_* , source = Import
 *   3. builds one daily_submissions row per owner per date from all that owner's rows of the day
 *
 * Re-running is safe: a row is identified by Date + Owner + Client + Project + Notes, and rows
 * already imported are skipped. Rows rejected earlier (e.g. owner not yet an employee) are
 * retried. Daily submissions an employee entered in the app are never overwritten.
 * Owners that are not employees are NOT created; they are reported and their rows rejected.
 */
require('dotenv').config({ quiet: true });
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

// ───────────────────────────── arguments ─────────────────────────────
function arg(name) {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 ? process.argv[i + 1] : undefined;
}
const flag = (name) => process.argv.includes(`--${name}`);

const OPTS = {
  file: arg('file'),
  apply: flag('apply'),
  offline: flag('offline'),
  ownerMap: arg('owner-map'),
  owners: arg('owners'),
  clientMap: arg('client-map'),
  createClients: !flag('no-create-clients'),
  createProjects: flag('create-projects'),
  projectMap: arg('project-map'),
  report: arg('report'),
};

// ───────────────────────────── mappings ─────────────────────────────
// Sheet "Team" value (normalised: lower case, no spaces/punctuation) -> tema_nexus team_name
const TEAM_MAP = {
  x3developer: 'X3',
  x3functional: 'Functional',
  x3funcational: 'Functional',
  x3: 'X3',
  fullstack: 'Full Stack',
  fullstackdeveloper: 'Full Stack',
  aideveloper: 'Full Stack',
  ai: 'Full Stack',
  mobileapp: 'Mobile',
  mobile: 'Mobile',
  mobileappdeveloper: 'Mobile',
  softwaretester: 'QA',
  qualityanalyst: 'QA',
  qa: 'QA',
  qalead: 'QA',
  tester: 'QA',
  testing: 'QA',
};
// Teams the import may create when missing (the others come from db/002_roles_and_teams.sql)
const CREATABLE_TEAMS = { QA: 'Software testing and quality analysis team', Functional: 'Functional consultants' };

// Sheet "Task" value -> task_category enum label
const CATEGORY_MAP = {
  development: 'Development',
  dev: 'Development',
  developmet: 'Development',
  design: 'Development',
  improvements: 'Development',
  improvenets: 'Development',
  improvement: 'Development',
  bugfix: 'Bug Fix',
  bug: 'Bug Fix',
  issue: 'Bug Fix',
  support: 'Support',
  analysis: 'Research',
  research: 'Research',
  poc: 'Research',
  testing: 'Testing',
  test: 'Testing',
  qa: 'Testing',
  performance: 'Testing',
  performnce: 'Testing',
  review: 'Testing',
  deployment: 'Deployment',
  golive: 'Deployment',
  devops: 'Deployment',
  documentation: 'Documentation',
  document: 'Documentation',
  meeting: 'Meeting',
  call: 'Meeting',
  clientcall: 'Meeting',
  interview: 'Meeting',
  training: 'Other',
  functional: 'Other',
  other: 'Other',
};

// Sheet "Status" -> task_status enum label
const STATUS_MAP = {
  completed: 'Completed',
  complete: 'Completed',
  done: 'Completed',
  closed: 'Completed',
  inprogress: 'In Progress',
  wip: 'In Progress',
  ongoing: 'In Progress',
  todo: 'Assigned',
  open: 'Assigned',
  new: 'New',
  pending: 'Assigned',
  onhold: 'On Hold',
  hold: 'On Hold',
  blocked: 'Blocked',
  testing: 'Testing',
  readyfortesting: 'Ready for Testing',
  cancelled: 'Cancelled',
  canceled: 'Cancelled',
  dropped: 'Cancelled',
  reopened: 'Reopened',
};

const PRIORITY_MAP = { low: 'Low', medium: 'Medium', med: 'Medium', normal: 'Medium', high: 'High', critical: 'Critical', urgent: 'Critical' };

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

// ───────────────────────────── helpers ─────────────────────────────
const key = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
const clean = (s) => String(s == null ? '' : s).replace(/\r\n?/g, '\n').trim();
const oneLine = (s) => clean(s).replace(/\s+/g, ' ');
const isNo = (s) => ['', 'no', 'n', 'na', 'nil', 'none', '-', 'false', '0'].includes(key(s) || oneLine(s).toLowerCase());
const isYes = (s) => ['yes', 'y', 'true', '1'].includes(key(s));
const sha = (s) => crypto.createHash('sha1').update(s).digest('hex');
const ymd = (d) => d.toISOString().slice(0, 10);

/** RFC 4180 CSV parser (handles quoted cells with commas, quotes and line breaks). */
function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = '';
  let q = false;
  if (text.charCodeAt(0) === 0xfeff) text = text.slice(1);
  for (let i = 0; i < text.length; i += 1) {
    const c = text[i];
    if (q) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          cell += '"';
          i += 1;
        } else q = false;
      } else cell += c;
    } else if (c === '"') q = true;
    else if (c === ',') {
      row.push(cell);
      cell = '';
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i += 1;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else cell += c;
  }
  if (cell !== '' || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows;
}

function readMap(file, label) {
  const m = new Map();
  if (!file) return m;
  for (const r of parseCsv(fs.readFileSync(file, 'utf8'))) {
    if (r.length < 2 || !clean(r[0])) continue;
    if (/^sheet[_ ]?(name|project)$/i.test(clean(r[0])) || clean(r[0]).startsWith('#')) continue; // header / comment
    m.set(key(r[0]), clean(r[1]));
  }
  console.log(`Loaded ${m.size} ${label} mapping(s) from ${file}`);
  return m;
}

/**
 * Parses sheet dates. The sheet uses M/D/YYYY (e.g. 12/14/2026). Also accepts
 * YYYY-MM-DD, D-Mon-YYYY / D Mon YYYY and Google/Excel serial numbers.
 * Returns a UTC Date at midnight, or null.
 */
function parseDate(raw) {
  const s = oneLine(raw);
  if (!s) return null;
  let y;
  let m;
  let d;
  let r;
  if ((r = s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})$/))) {
    [m, d, y] = [Number(r[1]), Number(r[2]), Number(r[3])];
    if (m > 12 && d <= 12) [m, d] = [d, m]; // clearly D/M/Y
  } else if ((r = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/))) {
    [y, m, d] = [Number(r[1]), Number(r[2]), Number(r[3])];
  } else if ((r = s.match(/^(\d{1,2})[\s-]([A-Za-z]{3,})[\s-,]*(\d{2,4})$/))) {
    d = Number(r[1]);
    m = MONTHS.indexOf(r[2].slice(0, 3).toLowerCase()) + 1;
    y = Number(r[3]);
  } else if (/^\d{5}(\.\d+)?$/.test(s)) {
    const dt = new Date(Date.UTC(1899, 11, 30) + Math.floor(Number(s)) * 86400000);
    return dt;
  } else return null;
  if (y < 100) y += 2000;
  if (!m || m < 1 || m > 12 || d < 1 || d > 31 || y < 2000 || y > 2100) return null;
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCDate() === d ? dt : null; // rejects 2/30 etc.
}

function parsePercent(raw) {
  const s = oneLine(raw).replace(/%+$/, '').trim();
  if (!s) return null;
  let n = Number(s);
  if (!Number.isFinite(n)) return undefined;
  if (n > 0 && n < 1 && !oneLine(raw).endsWith('%')) n *= 100; // 0.4 -> 40
  if (n < 0 || n > 100) return undefined;
  return Math.round(n * 100) / 100;
}

// ───────────────────────────── sheet reading ─────────────────────────────
const COLS = {
  date: ['date'],
  month: ['month'],
  client: ['clientname', 'client'],
  project: ['clientnameproject', 'project', 'clientproject'],
  taskType: ['task', 'tasktype', 'taskcategory'],
  owner: ['owner'],
  team: ['team'],
  dependency: ['dependency', 'dependenc', 'dependencies'],
  blocker: ['blocker', 'blocke', 'blocked', 'blockers'],
  notes: ['notes', 'note', 'taskdescription'],
  eta: ['eta'],
  status: ['status'],
  priority: ['priority'],
  pct: ['done', 'percentdone', 'percentagedone'],
  visible: ['visible'],
  constant: ['constant'],
  reason: ['reason'],
};

function locateColumns(header) {
  const k = header.map(key);
  const idx = {};
  const used = new Set();
  for (const [field, names] of Object.entries(COLS)) {
    for (const n of names) {
      const i = k.findIndex((h, j) => h === n && !used.has(j));
      if (i > -1) {
        idx[field] = i;
        used.add(i);
        break;
      }
    }
  }
  // The sheet has two "Client Name" columns: the first is the client, the second the project.
  if (idx.project === undefined) {
    const second = k.findIndex((h, j) => h === 'clientname' && j !== idx.client);
    if (second > -1) idx.project = second;
  }
  return idx;
}

function readSheet(file) {
  const rows = parseCsv(fs.readFileSync(file, 'utf8'));
  const hi = rows.findIndex((r) => {
    const k = r.map(key);
    return k.includes('date') && k.includes('owner');
  });
  if (hi < 0) throw new Error('Could not find the header row (needs "Date" and "Owner" columns)');
  const idx = locateColumns(rows[hi]);
  const missing = ['date', 'owner', 'notes', 'client'].filter((f) => idx[f] === undefined);
  if (missing.length) throw new Error(`Columns not found in the header: ${missing.join(', ')}`);
  const out = [];
  for (let i = hi + 1; i < rows.length; i += 1) {
    const r = rows[i];
    const get = (f) => (idx[f] === undefined ? '' : clean(r[idx[f]]));
    const rec = { rowNumber: i + 1 };
    for (const f of Object.keys(COLS)) rec[f] = get(f);
    rec.raw = Object.fromEntries(rows[hi].map((h, j) => [h || `col${j + 1}`, r[j] == null ? '' : r[j]]));
    if (!rec.date && !rec.owner && !rec.notes) continue; // empty line
    out.push(rec);
  }
  return { rows: out, headerRow: hi + 1, columns: idx };
}

// ───────────────────────────── validation / mapping ─────────────────────────────
function inspectRow(rec, ctx) {
  const errors = [];
  const warnings = [];
  const date = parseDate(rec.date);
  if (!rec.date) errors.push('missing Date');
  else if (!date) errors.push(`bad Date "${rec.date}"`);
  if (date && rec.month) {
    const mk = rec.month.slice(0, 3).toLowerCase();
    const mi = MONTHS.indexOf(mk);
    if (mi > -1 && mi !== date.getUTCMonth()) warnings.push(`Month "${rec.month}" does not match Date ${ymd(date)}`);
  }
  if (!rec.owner) errors.push('missing Owner');
  if (!rec.notes) errors.push('missing Notes');
  if (!rec.client) warnings.push('missing Client Name (imported without a client)');

  let eta = null;
  if (rec.eta) {
    eta = parseDate(rec.eta);
    if (!eta) warnings.push(`bad ETA "${rec.eta}" (left empty)`);
    else if (date && eta < date) {
      warnings.push(`ETA ${ymd(eta)} is before Date ${ymd(date)} (due date left empty, ETA kept in the description)`);
      rec.staleEta = eta;
      eta = null;
    }
  }

  let status = 'New';
  if (rec.status) {
    status = STATUS_MAP[key(rec.status)];
    if (!status) {
      warnings.push(`unknown Status "${rec.status}" (imported as New)`);
      ctx.unknown.status.set(rec.status, (ctx.unknown.status.get(rec.status) || 0) + 1);
      status = 'New';
    }
  }
  let pct = parsePercent(rec.pct);
  if (pct === undefined) {
    warnings.push(`bad %Done "${rec.pct}" (ignored)`);
    pct = null;
  }
  if (status === 'Completed') pct = 100;
  if (pct == null) pct = 0;
  if (status === 'New' && rec.owner) status = 'Assigned';

  let priority = 'Medium';
  if (rec.priority) {
    priority = PRIORITY_MAP[key(rec.priority)];
    if (!priority) {
      warnings.push(`unknown Priority "${rec.priority}" (imported as Medium)`);
      priority = 'Medium';
    }
  }

  let category = 'Other';
  if (rec.taskType) {
    category = CATEGORY_MAP[key(rec.taskType)];
    if (!category) {
      ctx.unknown.taskType.set(rec.taskType, (ctx.unknown.taskType.get(rec.taskType) || 0) + 1);
      category = 'Other';
    }
  }

  let teamName = null;
  if (rec.team) {
    teamName = TEAM_MAP[key(rec.team)];
    if (!teamName) ctx.unknown.team.set(rec.team, (ctx.unknown.team.get(rec.team) || 0) + 1);
  }

  const blocked = !isNo(rec.blocker);
  let blockerReason = null;
  if (blocked) blockerReason = isYes(rec.blocker) ? `Blocked (standup sheet): ${oneLine(rec.notes).slice(0, 500)}` : rec.blocker;
  const hasDependency = !isNo(rec.dependency);

  const notesLines = clean(rec.notes).split('\n').map((l) => l.trim()).filter(Boolean);
  let title = notesLines[0] || oneLine(rec.notes);
  if (title.length > 300) title = `${title.slice(0, 297)}...`;

  return {
    ...rec,
    errors,
    warnings,
    workDate: date,
    eta,
    status,
    pct,
    priority,
    category,
    teamName,
    blocked,
    blockerReason,
    hasDependency,
    title,
    description: rec.staleEta ? `${clean(rec.notes)}\n\n(Standup sheet ETA: ${ymd(rec.staleEta)})` : clean(rec.notes),
  };
}

// ───────────────────────────── database matching ─────────────────────────────
function nameTokens(s) {
  return oneLine(s).toLowerCase().replace(/[^a-z\s.]/g, ' ').replace(/\./g, ' ').split(/\s+/).filter(Boolean);
}

/** Matches a sheet owner ("Lalitha K", "Ram charan") to an employee. Returns {emp} or {candidates}. */
function readOwners(file) {
  const m = new Map();
  if (!file) return m;
  for (const r of parseCsv(fs.readFileSync(file, 'utf8'))) {
    if (!clean(r[0]) || clean(r[0]).startsWith('#') || /^sheet[_ ]?name$/i.test(clean(r[0]))) continue;
    const email = clean(r[2]).toLowerCase();
    if (!email) continue; // not filled in yet
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new Error(`owners file: "${email}" for ${r[0]} is not an email address`);
    m.set(key(r[0]), { name: clean(r[1]) || clean(r[0]), email, team: clean(r[3]) });
  }
  console.log(`Loaded ${m.size} owner(s) with an email from ${file}`);
  return m;
}

function matchOwner(sheetName, employees, ownerMap, owners) {
  const listed = owners.get(key(sheetName));
  if (listed) {
    const e = employees.find((x) => x.email.toLowerCase() === listed.email);
    return e ? { emp: e, how: 'owners-file' } : { create: listed };
  }
  const mapped = ownerMap.get(key(sheetName));
  if (mapped) {
    const e = employees.find((x) => x.email.toLowerCase() === mapped.toLowerCase() || key(x.employee_name) === key(mapped));
    return e ? { emp: e, how: 'owner-map' } : { candidates: [], note: `owner-map points to "${mapped}", which is not an employee` };
  }
  const exact = employees.filter((e) => key(e.employee_name) === key(sheetName));
  if (exact.length === 1) return { emp: exact[0], how: 'exact' };
  const t = nameTokens(sheetName);
  if (!t.length) return { candidates: [] };
  // every sheet token must match the start of a distinct employee-name token, in order
  const fits = employees.filter((e) => {
    const et = nameTokens(e.employee_name);
    let j = 0;
    for (const tok of t) {
      while (j < et.length && !et[j].startsWith(tok)) j += 1;
      if (j >= et.length) return false;
      j += 1;
    }
    return true;
  });
  if (fits.length === 1) return { emp: fits[0], how: 'prefix' };
  const firstName = employees.filter((e) => nameTokens(e.employee_name)[0] === t[0]);
  return { candidates: (fits.length ? fits : firstName).slice(0, 5).map((e) => `${e.employee_name} <${e.email}>`) };
}

function clientKey(name, clientMap) {
  const mapped = clientMap.get(key(name));
  return { key: key(mapped || name), name: mapped || name };
}

// ───────────────────────────── main ─────────────────────────────
async function main() {
  if (!OPTS.file) throw new Error('Give --file <standup.csv> (File > Download > Comma-separated values in Google Sheets)');
  if (OPTS.apply && OPTS.offline) throw new Error('--apply needs the database; drop --offline');
  const ownerMap = readMap(OPTS.ownerMap, 'owner');
  const clientMap = readMap(OPTS.clientMap, 'client');
  const projectMap = readMap(OPTS.projectMap, 'project');
  const owners = readOwners(OPTS.owners);

  const sheet = readSheet(OPTS.file);
  console.log(`Read ${sheet.rows.length} rows from ${OPTS.file} (header on line ${sheet.headerRow})`);
  const ctx = { unknown: { status: new Map(), taskType: new Map(), team: new Map() } };
  const rows = sheet.rows.map((r) => inspectRow(r, ctx));

  // stable identity per row: Date + Owner + Client + Project + Notes (+ occurrence for exact repeats)
  const seen = new Map();
  for (const r of rows) {
    const base = [r.workDate ? ymd(r.workDate) : r.date, key(r.owner), key(r.client), key(r.project), oneLine(r.notes).toLowerCase()].join('|');
    const n = (seen.get(base) || 0) + 1;
    seen.set(base, n);
    r.rowKey = sha(`${base}|${n}`);
    if (n > 1) r.warnings.push(`same Date/Owner/Client/Notes as an earlier row (repeat #${n})`);
  }

  const report = { employeesNew: [], owners: new Map(), clientsNew: new Map(), projectsNew: new Map(), projectsUnmatched: new Map(), teamsNew: new Set() };
  let db = null;
  let stats = { tasks: 0, skipped: 0, rejected: 0, submissionsNew: 0, submissionsUpdated: 0, submissionsKept: 0, staging: 0 };

  if (!OPTS.offline) {
    const { Client } = require('pg');
    const url = new URL(process.env.DATABASE_URL);
    url.searchParams.delete('schema');
    db = new Client({ connectionString: url.toString() });
    await db.connect();
    await db.query(OPTS.apply ? 'BEGIN' : 'BEGIN READ ONLY');
    await db.query('SET LOCAL search_path = tema_nexus');
  }

  try {
    if (db) {
      const employees = (await db.query("SELECT employee_id, employee_name, email, team_id FROM employees WHERE deleted_at IS NULL")).rows;
      const teams = new Map((await db.query('SELECT team_id, team_name FROM teams')).rows.map((t) => [key(t.team_name), t]));
      const clients = new Map();
      for (const c of (await db.query('SELECT client_id, client_name, client_code FROM clients WHERE deleted_at IS NULL')).rows) {
        clients.set(key(c.client_name), c);
        if (c.client_code && !clients.has(key(c.client_code))) clients.set(key(c.client_code), c);
      }
      const projects = new Map();
      for (const p of (await db.query('SELECT project_id, client_id, project_name FROM projects WHERE deleted_at IS NULL')).rows) {
        projects.set(`${p.client_id}|${key(p.project_name)}`, p);
      }
      const staged = new Map();
      for (const s of (
        await db.query(
          "SELECT staging_id, import_status, imported_task_id, raw_payload->>'row_key' AS row_key FROM excel_task_import_staging WHERE raw_payload ? 'row_key'"
        )
      ).rows) staged.set(s.row_key, s);
      const importerSubs = new Set(
        (await db.query("SELECT DISTINCT raw_payload->>'submission_id' AS id FROM excel_task_import_staging WHERE raw_payload ? 'submission_id'")).rows.map((x) => x.id)
      );

      // owners
      const ownerCache = new Map();
      for (const r of rows) {
        if (!r.owner) continue;
        let m = ownerCache.get(key(r.owner));
        if (!m) {
          m = matchOwner(r.owner, employees, ownerMap, owners);
          ownerCache.set(key(r.owner), m);
        }
        const o = report.owners.get(r.owner) || { rows: 0, match: m };
        o.rows += 1;
        report.owners.set(r.owner, o);
      }

      // teams (create QA if needed)
      const teamId = async (name, r) => {
        if (!name) return r.employee ? r.employee.team_id : null;
        let t = teams.get(key(name));
        if (!t && CREATABLE_TEAMS[name]) {
          report.teamsNew.add(name);
          if (OPTS.apply) {
            t = (await db.query('INSERT INTO teams (team_name, description) VALUES ($1, $2) RETURNING team_id, team_name', [name, CREATABLE_TEAMS[name]])).rows[0];
          } else t = { team_id: null, team_name: name };
          teams.set(key(name), t);
        }
        if (!t) {
          r.warnings.push(`team "${name}" does not exist (using the owner's team)`);
          return r.employee ? r.employee.team_id : null;
        }
        return t.team_id;
      };

      // employees from the owners file (created only with --apply)
      const roleRow = (await db.query("SELECT role_id FROM roles WHERE lower(role_name) = 'employee'")).rows[0];
      const createdByEmail = new Map();
      for (const m of ownerCache.values()) {
        if (!m.create) continue;
        const c = m.create;
        let emp = createdByEmail.get(c.email);
        if (!emp) {
          const tName = TEAM_MAP[key(c.team)] || c.team;
          const tid = tName ? await teamId(tName, {}) : null;
          if (OPTS.apply) {
            emp = (
              await db.query(
                "INSERT INTO employees (employee_name, email, team_id, account_status) VALUES ($1, $2, $3, 'Active') RETURNING employee_id, employee_name, email, team_id",
                [c.name, c.email, tid]
              )
            ).rows[0];
            if (roleRow) await db.query('INSERT INTO employee_roles (employee_id, role_id) VALUES ($1, $2) ON CONFLICT DO NOTHING', [emp.employee_id, roleRow.role_id]);
          } else emp = { employee_id: `new:${c.email}`, employee_name: c.name, email: c.email, team_id: tid };
          createdByEmail.set(c.email, emp);
          report.employeesNew.push(`${c.name} <${c.email}>${tName ? ` team ${tName}` : ''}`);
        }
        m.emp = emp;
        m.how = 'created';
      }
      for (const r of rows) {
        if (!r.owner) continue;
        const m = ownerCache.get(key(r.owner));
        if (m.emp) r.employee = m.emp;
        else r.errors.push(`owner "${r.owner}" is not an employee`);
      }

      // clients / projects
      const clientFor = async (r) => {
        if (!r.client) return null;
        const ck = clientKey(r.client, clientMap);
        let c = clients.get(ck.key);
        if (!c) {
          if (!OPTS.createClients) {
            r.warnings.push(`client "${r.client}" not found (imported without a client)`);
            report.clientsNew.set(ck.name, (report.clientsNew.get(ck.name) || 0) + 1);
            return null;
          }
          if (r.errors.length) return null;
          if (OPTS.apply) {
            c = (await db.query('INSERT INTO clients (client_name, notes) VALUES ($1, $2) RETURNING client_id, client_name', [ck.name, 'Created by standup sheet import'])).rows[0];
          } else c = { client_id: `new:${ck.key}`, client_name: ck.name };
          c.isNew = true;
          clients.set(ck.key, c);
        }
        if (c.isNew) report.clientsNew.set(c.client_name, (report.clientsNew.get(c.client_name) || 0) + 1);
        return c;
      };
      const projectFor = async (r, c) => {
        if (!r.project) return null;
        if (!c) {
          r.projectText = r.project;
          return null;
        }
        const projName = projectMap.get(key(r.project)) || r.project;
        if (key(projName) === key(c.client_name) || key(projName) === key(r.client)) return null; // "Lewis / Lewis"
        const pk = `${c.client_id}|${key(projName)}`;
        let p = projects.get(pk);
        if (!p) {
          if (!OPTS.createProjects) {
            const label = `${c.client_name} / ${r.project}`;
            report.projectsUnmatched.set(label, (report.projectsUnmatched.get(label) || 0) + 1);
            r.projectText = r.project;
            return null;
          }
          if (OPTS.apply) {
            p = (await db.query('INSERT INTO projects (client_id, project_name, description) VALUES ($1, $2, $3) RETURNING project_id', [c.client_id, projName, 'Created by standup sheet import'])).rows[0];
          } else p = { project_id: `new:${pk}` };
          p.isNew = true;
          p.label = `${c.client_name} / ${projName}`;
          projects.set(pk, p);
        }
        if (p.isNew) report.projectsNew.set(p.label, (report.projectsNew.get(p.label) || 0) + 1);
        return p;
      };

      const batchId = crypto.randomUUID ? crypto.randomUUID() : sha(String(Date.now())).replace(/^(.{8})(.{4})(.{3})(.{3})(.{12}).*/, '$1-$2-4$3-a$4-$5');
      for (const r of rows) {
        const prev = staged.get(r.rowKey);
        if (prev && prev.import_status === 'Imported' && prev.imported_task_id) {
          r.already = true;
          r.taskId = prev.imported_task_id;
          r.stagingId = prev.staging_id;
          stats.skipped += 1;
          continue;
        }
        const c = r.errors.length ? null : await clientFor(r);
        const p = await projectFor(r, c);
        const tId = r.errors.length ? null : await teamId(r.teamName, r);

        r.stagingId = prev ? prev.staging_id : null;
        const payload = { row_key: r.rowKey, sheet: r.raw };
        if (OPTS.apply) {
          const status = r.errors.length ? 'Rejected' : 'Validated';
          const vals = [
            batchId, r.rowNumber, r.date, r.month, r.month ? `${r.month} ${r.workDate ? r.workDate.getUTCFullYear() : ''}`.trim() : null,
            r.client, r.project, r.title, r.taskType, r.owner, r.team, r.dependency, r.blocker, r.notes, r.notes, r.eta, r.status,
            r.priority, r.pct, r.visible, r.constant, r.reason, payload, status, [...r.errors, ...r.warnings].join('; ') || null,
          ];
          const cols = `import_batch_id, source_row_number, legacy_date, legacy_month, legacy_month_year, legacy_client_name,
            legacy_client_project, legacy_task, legacy_task_category, legacy_owner, legacy_team, legacy_dependency, legacy_blocked,
            legacy_notes, legacy_task_description, legacy_eta, legacy_status, legacy_priority, legacy_percentage_done,
            legacy_visible, legacy_constant, legacy_reason, raw_payload, import_status, validation_errors`;
          // keep the original sheet values for the legacy_* text columns
          vals[18] = r.raw && sheet.columns.pct !== undefined ? Object.values(r.raw)[sheet.columns.pct] : null;
          vals[17] = r.raw && sheet.columns.priority !== undefined ? Object.values(r.raw)[sheet.columns.priority] : null;
          vals[16] = r.raw && sheet.columns.status !== undefined ? Object.values(r.raw)[sheet.columns.status] : null;
          if (r.stagingId) {
            await db.query(
              `UPDATE excel_task_import_staging SET (${cols}) = (${vals.map((_, i) => `$${i + 1}`).join(', ')}) WHERE staging_id = $${vals.length + 1}`,
              [...vals, r.stagingId]
            );
          } else {
            r.stagingId = (
              await db.query(`INSERT INTO excel_task_import_staging (${cols}) VALUES (${vals.map((_, i) => `$${i + 1}`).join(', ')}) RETURNING staging_id`, vals)
            ).rows[0].staging_id;
          }
          stats.staging += 1;
        }
        if (r.errors.length) {
          stats.rejected += 1;
          continue;
        }
        stats.tasks += 1;
        if (OPTS.apply) {
          const created = new Date(r.workDate.getTime() + 9 * 3600000); // 09:00 UTC on the work date
          const t = (
            await db.query(
              `INSERT INTO tasks (client_id, project_id, task_title, task_description, task_category, created_by, assigned_to,
                 team_id, task_date, due_date, priority, status, percentage_completed, is_blocked, blocker_reason,
                 dependency_available, source, actual_completion_date, closed_at, closed_by, legacy_visible, legacy_constant,
                 legacy_reason, created_at, updated_at)
               VALUES ($1,$2,$3,$4,$5::task_category,$6,$6,$7,$8,$9,$10::task_priority,$11::task_status,$12,$13,$14,$15,
                 'Import',$16,$16,CASE WHEN $16::timestamptz IS NULL THEN NULL ELSE $6::uuid END,$17,$18,$19,$20,$20)
               RETURNING task_id`,
              [
                c ? c.client_id : null, p ? p.project_id : null, r.title,
                r.projectText ? `${r.description}\n\n(Standup sheet project: ${r.projectText})` : r.description, r.category, r.employee.employee_id, tId,
                ymd(r.workDate), r.eta ? ymd(r.eta) : null, r.priority, r.status, r.pct, r.blocked, r.blockerReason,
                !r.hasDependency, r.status === 'Completed' ? created : null, r.visible || null, r.constant || null,
                r.reason || null, created,
              ]
            )
          ).rows[0];
          r.taskId = t.task_id;
          // the status trigger stamps the "Task created" history row with now(); use the sheet date
          await db.query('UPDATE task_status_history SET changed_at = $1 WHERE task_id = $2 AND previous_status IS NULL', [created, t.task_id]);
          // the sheet row is that day's progress report: keep it as the task's update (18:00 on the sheet date)
          await db.query(
            "INSERT INTO task_updates (task_id, employee_id, update_text, progress_percentage, update_source, created_at) VALUES ($1,$2,$3,$4,'Import',$5)",
            [t.task_id, r.employee.employee_id, r.notes, r.status === 'Completed' ? 100 : r.pct, new Date(created.getTime() + 9 * 3600000)]
          );
          await db.query(
            'INSERT INTO task_assignments (task_id, employee_id, team_id, assigned_at, assignment_note) VALUES ($1,$2,$3,$4,$5)',
            [t.task_id, r.employee.employee_id, tId, created, 'Imported from standup sheet']
          );
          await db.query(
            "UPDATE excel_task_import_staging SET import_status = 'Imported', imported_task_id = $1, imported_at = now() WHERE staging_id = $2",
            [t.task_id, r.stagingId]
          );
        }
      }

      // daily submissions: one per owner per date, from every matched row of that day (old and new)
      const days = new Map();
      for (const r of rows) {
        if (!r.employee || !r.workDate) continue;
        const k = `${r.employee.employee_id}|${ymd(r.workDate)}`;
        if (!days.has(k)) days.set(k, []);
        days.get(k).push(r);
      }
      const existingSubs = new Map(
        (await db.query('SELECT submission_id, employee_id, submission_date::text AS d FROM daily_submissions')).rows.map((s) => [`${s.employee_id}|${s.d}`, s.submission_id])
      );
      const fmt = (r) => {
        const bits = [r.client, r.project && key(r.project) !== key(r.client) ? r.project : null].filter(Boolean).join(' / ');
        const pct = r.status !== 'Completed' && r.pct ? ` (${r.pct}%)` : '';
        return `- ${bits ? `[${bits}] ` : ''}${oneLine(r.notes)}${pct}`;
      };
      for (const [k, list] of days) {
        const [empId, d] = k.split('|');
        const done = list.filter((r) => r.status === 'Completed').map(fmt);
        const wip = list.filter((r) => r.status !== 'Completed').map(fmt);
        const blockers = list.filter((r) => r.blocked).map((r) => `- ${r.blockerReason}`);
        const deps = list.filter((r) => r.hasDependency).map((r) => `- ${r.dependency}: ${oneLine(r.notes).slice(0, 200)}`);
        const fields = [done.join('\n') || null, wip.join('\n') || null, blockers.join('\n') || null, deps.join('\n') || null];
        const existing = existingSubs.get(k);
        let subId = existing;
        if (existing && !importerSubs.has(existing)) {
          stats.submissionsKept += 1; // entered in the app: never overwrite
          continue;
        }
        if (existing) stats.submissionsUpdated += 1;
        else stats.submissionsNew += 1;
        if (!OPTS.apply) continue;
        const at = new Date(`${d}T18:00:00Z`);
        if (existing) {
          await db.query(
            'UPDATE daily_submissions SET completed_work=$1, work_in_progress=$2, blockers=$3, dependencies=$4 WHERE submission_id=$5',
            [...fields, existing]
          );
        } else {
          subId = (
            await db.query(
              `INSERT INTO daily_submissions (employee_id, submission_date, completed_work, work_in_progress, blockers, dependencies, submitted_at, updated_at)
               VALUES ($1,$2,$3,$4,$5,$6,$7,$7) RETURNING submission_id`,
              [empId, d, ...fields, at]
            )
          ).rows[0].submission_id;
        }
        const ids = list.map((r) => r.stagingId).filter(Boolean);
        if (ids.length) {
          await db.query(
            "UPDATE excel_task_import_staging SET raw_payload = raw_payload || jsonb_build_object('submission_id', $1::text) WHERE staging_id = ANY($2::uuid[])",
            [subId, ids]
          );
        }
      }
    } else {
      stats.tasks = rows.filter((r) => !r.errors.length).length;
      stats.rejected = rows.length - stats.tasks;
    }

    if (OPTS.apply) await db.query('COMMIT');
    else if (db) await db.query('ROLLBACK');
  } catch (e) {
    if (db) await db.query('ROLLBACK').catch(() => {});
    throw e;
  } finally {
    if (db) await db.end();
  }

  writeReport(rows, report, stats, ctx);
}

function writeReport(rows, report, stats, ctx) {
  const L = [];
  const mode = OPTS.apply ? 'APPLIED' : OPTS.offline ? 'DRY RUN (offline: sheet checks only, no database matching)' : 'DRY RUN (nothing written)';
  L.push(`Standup sheet import – ${mode}`, `File: ${OPTS.file}`, `Run at: ${new Date().toISOString()}`, '');
  L.push(`Sheet rows read:              ${rows.length}`);
  L.push(`Already imported (skipped):   ${stats.skipped}`);
  L.push(`Tasks ${OPTS.apply ? 'created' : 'to create'}:${' '.repeat(OPTS.apply ? 15 : 13)}${stats.tasks}`);
  L.push(`Rows rejected:                ${stats.rejected}`);
  if (!OPTS.offline) {
    L.push(`Daily submissions new:        ${stats.submissionsNew}`);
    L.push(`Daily submissions refreshed:  ${stats.submissionsUpdated}`);
    L.push(`Daily submissions kept as entered in the app: ${stats.submissionsKept}`);
  }
  L.push('');

  if (report.owners.size) {
    const un = [...report.owners].filter(([, o]) => !o.match.emp).sort((a, b) => b[1].rows - a[1].rows);
    L.push(`== Unmatched owners (${un.length}) – add them as employees or list them in --owner-map ==`);
    for (const [name, o] of un) {
      const hint = o.match.note || (o.match.candidates.length ? `maybe: ${o.match.candidates.join(' | ')}` : 'no similar employee');
      L.push(`  ${name.padEnd(24)} ${String(o.rows).padStart(5)} rows   ${hint}`);
    }
    if (report.employeesNew.length) {
      L.push('', `== Employees ${OPTS.apply ? 'created' : 'to create'} from the owners file (${report.employeesNew.length}) ==`);
      for (const e of report.employeesNew) L.push(`  ${e}`);
    }
    const fuzzy = [...report.owners].filter(([, o]) => o.match.emp && o.match.how === 'prefix');
    if (fuzzy.length) {
      L.push('', `== Owners matched by partial name (${fuzzy.length}) – check these ==`);
      for (const [name, o] of fuzzy) L.push(`  ${name.padEnd(24)} -> ${o.match.emp.employee_name} <${o.match.emp.email}>`);
    }
    L.push('');
  }
  if (report.clientsNew.size) {
    L.push(`== Clients not in the database (${report.clientsNew.size}) – ${OPTS.createClients ? (OPTS.apply ? 'created' : 'will be created') : 'rows imported without a client'}; merge spellings with --client-map ==`);
    for (const [n, c] of [...report.clientsNew].sort()) L.push(`  ${n.padEnd(40)} ${String(c).padStart(5)} rows`);
    L.push('');
  }
  if (report.projectsNew.size) {
    L.push(`== Projects not in the database (${report.projectsNew.size}) – ${OPTS.apply ? 'created' : 'will be created'} ==`);
    for (const [n, c] of [...report.projectsNew].sort()) L.push(`  ${n.padEnd(60)} ${String(c).padStart(5)} rows`);
    L.push('');
  }
  if (report.projectsUnmatched.size) {
    const total = [...report.projectsUnmatched.values()].reduce((a, b) => a + b, 0);
    L.push(`== Project values with no matching project (${report.projectsUnmatched.size} values, ${total} rows) – tasks get no project; the value is kept in the description. Use --project-map or --create-projects ==`);
    for (const [n, c] of [...report.projectsUnmatched].sort()) L.push(`  ${n.padEnd(60)} ${String(c).padStart(5)} rows`);
    L.push('');
  }
  if (report.teamsNew.size) L.push(`== Teams ${OPTS.apply ? 'created' : 'to create'}: ${[...report.teamsNew].join(', ')} ==`, '');
  for (const [label, m] of [['Team values with no mapping (owner\'s own team used)', ctx.unknown.team], ['Task type values imported as Other', ctx.unknown.taskType], ['Status values imported as New', ctx.unknown.status]]) {
    if (!m.size) continue;
    L.push(`== ${label} ==`);
    for (const [v, n] of m) L.push(`  ${String(v).padEnd(30)} ${n} rows`);
    L.push('');
  }
  const badDates = rows.filter((r) => r.errors.some((e) => /Date/.test(e)));
  if (badDates.length) {
    L.push(`== Bad or missing dates (${badDates.length}) ==`);
    for (const r of badDates) L.push(`  line ${r.rowNumber}: "${r.date}"  ${r.owner}  ${oneLine(r.notes).slice(0, 60)}`);
    L.push('');
  }
  const rej = rows.filter((r) => r.errors.length && !r.errors.every((e) => /Date|is not an employee/.test(e)));
  if (rej.length) {
    L.push(`== Other rejected rows (${rej.length}) ==`);
    for (const r of rej) L.push(`  line ${r.rowNumber}: ${r.errors.join('; ')}`);
    L.push('');
  }
  const warn = rows.filter((r) => r.warnings.length && !r.already);
  if (warn.length) {
    L.push(`== Warnings (${warn.length} rows; these rows are still imported) ==`);
    for (const r of warn) L.push(`  line ${r.rowNumber}: ${r.warnings.join('; ')}`);
    L.push('');
  }

  const text = L.join('\n');
  const out = OPTS.report || path.join(path.dirname(OPTS.file), `import-report-${new Date().toISOString().replace(/[:.]/g, '-')}.txt`);
  fs.writeFileSync(out, text);
  console.log(text.split('\n').slice(0, 12).join('\n'));
  const un = [...report.owners].filter(([, o]) => !o.match.emp);
  if (un.length) {
    console.log(`\n${un.length} owner name(s) are not employees, so their rows were rejected:`);
    console.log(`  ${un.map(([n, o]) => `${n} (${o.rows})`).join(', ')}`);
    console.log('  Fill in their emails in data\\owners.csv and add --owners data\\owners.csv to create them.');
  }
  console.log(`\nFull report: ${out}`);
  if (!OPTS.apply) console.log('Dry run only – nothing was written. Add --apply to import.');
}

main().catch((e) => {
  console.error(`import-standup failed: ${e.message}`);
  process.exitCode = 1;
});
