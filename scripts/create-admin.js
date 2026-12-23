'use strict';

/**
 * Creates (or re-enables) the first SuperAdmin login on tema_nexus.
 *
 *   node scripts/create-admin.js --email admin@tema-systems.com --name "Admin User" [--code EMP001]
 *
 * You are prompted for the password (or set ADMIN_PASSWORD). It:
 *   - finds the employee by email, or creates one (account_status Active)
 *   - gives them the existing SuperAdmin role (it never creates role rows)
 *   - stores a bcrypt hash in employee_credentials (from db/001_app_auth.sql)
 * Everything runs in one transaction; nothing is changed if a step fails.
 */
require('dotenv').config({ quiet: true });
const readline = require('readline');
const bcrypt = require('bcryptjs');
const { Client } = require('pg');
const { mapRoleName } = require('../src/config/roles');

function arg(name) {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 ? process.argv[i + 1] : undefined;
}

function ask(question) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  return new Promise((resolve) => rl.question(question, (a) => { rl.close(); resolve(a); }));
}

async function main() {
  const email = (arg('email') || '').trim().toLowerCase();
  const name = (arg('name') || '').trim();
  const code = arg('code');
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new Error('Give --email you@tema-systems.com');
  const password = process.env.ADMIN_PASSWORD || (await ask('Password for the admin login (min 10 chars, letters + digits): '));
  if (password.length < 10 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    throw new Error('Password must be at least 10 characters with letters and digits');
  }

  const url = new URL(process.env.DATABASE_URL);
  url.searchParams.delete('schema');
  const db = new Client({ connectionString: url.toString() });
  await db.connect();
  try {
    await db.query('BEGIN');
    await db.query('SET LOCAL search_path = tema_nexus');

    const creds = await db.query("SELECT to_regclass('tema_nexus.employee_credentials') AS t");
    if (!creds.rows[0].t) throw new Error('employee_credentials is missing – run db/001_app_auth.sql first');

    const roles = await db.query('SELECT role_id, role_name FROM roles');
    const adminRole = roles.rows.find((r) => mapRoleName(r.role_name) === 'SUPER_ADMIN');
    if (!adminRole) throw new Error(`No SuperAdmin role in tema_nexus.roles – run db/009_roles_and_teams.sql first (found: ${roles.rows.map((r) => r.role_name).join(', ') || 'none'})`);

    let emp = (await db.query('SELECT employee_id, employee_name, account_status, deleted_at FROM employees WHERE lower(email) = $1', [email])).rows[0];
    if (!emp) {
      if (!name) throw new Error('Employee not found – also give --name "Full Name" to create it');
      emp = (
        await db.query(
          "INSERT INTO employees (employee_code, employee_name, email, account_status) VALUES ($1, $2, $3, 'Active') RETURNING employee_id, employee_name",
          [code || null, name, email]
        )
      ).rows[0];
      console.log(`Created employee ${emp.employee_name}`);
    } else if (emp.deleted_at || emp.account_status !== 'Active') {
      await db.query("UPDATE employees SET account_status = 'Active', deleted_at = NULL WHERE employee_id = $1", [emp.employee_id]);
      console.log(`Re-activated employee ${emp.employee_name}`);
    }

    await db.query(
      'INSERT INTO employee_roles (employee_id, role_id) SELECT $1, $2 WHERE NOT EXISTS (SELECT 1 FROM employee_roles WHERE employee_id = $1 AND role_id = $2)',
      [emp.employee_id, adminRole.role_id]
    );
    const hash = await bcrypt.hash(password, Number(process.env.BCRYPT_ROUNDS || 12));
    await db.query(
      `INSERT INTO employee_credentials (employee_id, password_hash, password_changed_at)
       VALUES ($1, $2, now())
       ON CONFLICT (employee_id) DO UPDATE
         SET password_hash = EXCLUDED.password_hash, password_changed_at = now(), failed_login_count = 0, locked_until = NULL`,
      [emp.employee_id, hash]
    );
    await db.query('COMMIT');
    console.log(`Done: ${email} can now log in with role "${adminRole.role_name}" (API role SUPER_ADMIN).`);
  } catch (e) {
    await db.query('ROLLBACK').catch(() => {});
    throw e;
  } finally {
    await db.end();
  }
}

main().catch((e) => {
  console.error(`create-admin failed: ${e.message}`);
  process.exitCode = 1;
});
