'use strict';

/**
 * Read-only connectivity check for the tema_nexus database.
 *   node scripts/db-check.js
 * Runs inside a READ ONLY transaction – it cannot modify anything.
 */
require('dotenv').config({ quiet: true });
// Uses the plain pg driver so it works before `prisma generate` has been run.
const { Client } = require('pg');

async function main() {
  const url = new URL(process.env.DATABASE_URL);
  console.log(`Connecting to ${url.hostname}:${url.port}${url.pathname} (schema ${url.searchParams.get('schema')}) ...`);
  const conn = new URL(url);
  conn.searchParams.delete('schema'); // Prisma-only parameter
  const db = new Client({ connectionString: conn.toString() });
  await db.connect();
  const tx = { $queryRawUnsafe: async (sql) => (await db.query(sql)).rows };
  try {
    await db.query('BEGIN READ ONLY');
    const [v] = await tx.$queryRawUnsafe('SELECT version() AS version, current_user AS "user"');
    console.log(`Connected as ${v.user}: ${v.version.split(',')[0]}`);
    const tables = await tx.$queryRawUnsafe(`
      SELECT c.relname AS table, c.reltuples::bigint AS approx_rows
      FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
      WHERE n.nspname = 'tema_nexus' AND c.relkind = 'r' ORDER BY 1`);
    console.log(`\ntema_nexus tables (${tables.length}):`);
    for (const t of tables) console.log(`  ${t.table.padEnd(32)} ~${Math.max(0, Number(t.approx_rows))} rows`);
    const roles = await tx.$queryRawUnsafe('SELECT role_name FROM tema_nexus.roles ORDER BY 1');
    console.log(`\nroles: ${roles.map((r) => r.role_name).join(', ') || '(none)'}`);
    const auth = await tx.$queryRawUnsafe(
      "SELECT count(*)::int AS n FROM information_schema.tables WHERE table_schema='tema_nexus' AND table_name IN ('employee_credentials','refresh_tokens')"
    );
    console.log(`login tables from db/001_app_auth.sql present: ${auth[0].n === 2 ? 'yes' : 'NO – run db/001_app_auth.sql before logging in'}`);
  } finally {
    await db.query('ROLLBACK').catch(() => {});
    await db.end();
  }
}

main()
  .catch((e) => {
    console.error(`\nConnection check failed: ${e.message}`);
    process.exitCode = 1;
  });
