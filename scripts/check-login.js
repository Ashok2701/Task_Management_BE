'use strict';

/**
 * Explains why a login works or fails, straight from the database (read-only).
 *
 *   node scripts/check-login.js --email naveen@tema-systems.com --password 1234
 *   node scripts/check-login.js --all --password 1234      (every employee that has a login record)
 *
 * Runs inside a READ ONLY transaction – it cannot change anything.
 */
require('dotenv').config({ quiet: true });
const bcrypt = require('bcryptjs');
const { Client } = require('pg');
const { effectiveRole } = require('../src/config/roles');

function arg(name) {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 ? process.argv[i + 1] : undefined;
}

async function main() {
  const password = arg('password') || '1234';
  const email = (arg('email') || '').trim().toLowerCase();
  const all = process.argv.includes('--all');
  if (!email && !all) throw new Error('Give --email someone@tema-systems.com (or --all)');

  const url = new URL(process.env.DATABASE_URL);
  console.log(`Database: ${url.hostname}:${url.port}${url.pathname}`);
  url.searchParams.delete('schema');
  const db = new Client({ connectionString: url.toString() });
  await db.connect();
  try {
    await db.query('BEGIN READ ONLY');
    await db.query('SET LOCAL search_path = tema_nexus');
    const counts = (
      await db.query(`SELECT (SELECT count(*) FROM employees)::int AS employees,
                             (SELECT count(*) FROM employee_credentials)::int AS logins,
                             (SELECT count(*) FROM employees WHERE email NOT ILIKE '%@tema-systems.com')::int AS other_domain`)
    ).rows[0];
    console.log(`employees: ${counts.employees}, with a password: ${counts.logins}, emails outside @tema-systems.com: ${counts.other_domain}\n`);

    const rows = (
      await db.query(
        `SELECT e.employee_id, e.employee_name, e.email, e.account_status, e.deleted_at,
                c.password_hash, c.failed_login_count, c.locked_until,
                coalesce(array_agg(r.role_name) FILTER (WHERE r.role_name IS NOT NULL), '{}') AS roles,
                EXISTS (SELECT 1 FROM teams t WHERE t.team_lead_employee_id = e.employee_id AND t.is_active) AS leads
         FROM employees e
         LEFT JOIN employee_credentials c ON c.employee_id = e.employee_id
         LEFT JOIN employee_roles er ON er.employee_id = e.employee_id
         LEFT JOIN roles r ON r.role_id = er.role_id
         WHERE ${all ? 'c.employee_id IS NOT NULL' : 'lower(e.email) = $1 OR lower(e.employee_name) = $2'}
         GROUP BY e.employee_id, c.employee_id
         ORDER BY e.email`,
        all ? [] : [email, email.split('@')[0].replace(/\./g, ' ')]
      )
    ).rows;
    if (!rows.length) {
      console.log(`NO employee has the email "${email}". Run db/003_standup_employees.sql, or check the email in the employees table.`);
      return;
    }
    let ok = 0;
    for (const e of rows) {
      const problems = [];
      if (!all && e.email.toLowerCase() !== email) problems.push(`email in the database is "${e.email}", not "${email}"`);
      if (e.email !== e.email.toLowerCase()) problems.push(`email has capital letters ("${e.email}"); the API looks it up in lower case`);
      if (e.account_status !== 'Active') problems.push(`account_status is ${e.account_status}`);
      if (e.deleted_at) problems.push('employee is deleted (deleted_at set)');
      if (!e.password_hash) problems.push('no row in employee_credentials – run db/005_test_logins_all.sql AFTER 003');
      else if (!bcrypt.compareSync(password, e.password_hash)) problems.push(`password is not "${password}"`);
      if (e.locked_until && new Date(e.locked_until) > new Date()) problems.push(`locked until ${new Date(e.locked_until).toISOString()} after ${e.failed_login_count} failed tries – re-run 005 to unlock`);
      const role = effectiveRole(e.roles, { leadsATeam: e.leads });
      if (!e.roles.length) problems.push('has no role (logs in as EMPLOYEE by default)');
      if (problems.length) console.log(`FAIL  ${e.email}  (${e.employee_name})\n      - ${problems.join('\n      - ')}`);
      else {
        ok += 1;
        console.log(`OK    ${e.email}  role ${role}`);
      }
    }
    console.log(`\n${ok} of ${rows.length} can log in with "${password}" according to the database.`);
    if (ok === rows.length) console.log('If the app still refuses them, the problem is in the frontend or the API it calls (check the browser Network tab for the /auth/login response).');
  } finally {
    await db.query('ROLLBACK').catch(() => {});
    await db.end();
  }
}

main().catch((e) => {
  console.error(`check-login failed: ${e.message}`);
  process.exitCode = 1;
});
