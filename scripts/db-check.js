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
  // The API opens its sessions in the business time zone (src/config/prisma.js); try the same here
  const zone = process.env.APP_TIMEZONE || 'UTC';
  conn.searchParams.set('options', [conn.searchParams.get('options'), `-c timezone=${zone}`].filter(Boolean).join(' '));
  const db = new Client({ connectionString: conn.toString() });
  await db.connect();
  const tx = { $queryRawUnsafe: async (sql) => (await db.query(sql)).rows };
  try {
    await db.query('BEGIN READ ONLY');
    const [v] = await tx.$queryRawUnsafe('SELECT version() AS version, current_user AS "user"');
    console.log(`Connected as ${v.user}: ${v.version.split(',')[0]}`);
    const [day] = await tx.$queryRawUnsafe("SELECT current_setting('TimeZone') AS zone, to_char(CURRENT_DATE, 'YYYY-MM-DD') AS today");
    console.log(`Time zone ${day.zone}, today is ${day.today}${process.env.APP_TIMEZONE ? '' : ' – APP_TIMEZONE is not set in .env'}`);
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
    // Which optional scripts from db/ have been run. The API needs 007 to 011.
    const [has] = await tx.$queryRawUnsafe(`
      SELECT to_regclass('tema_nexus.task_planning') IS NOT NULL AS s007,
             to_regclass('tema_nexus.reminder_log') IS NOT NULL
               AND EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'tema_nexus' AND table_name = 'task_updates' AND column_name = 'work_date') AS s008,
             (SELECT count(*)::int FROM tema_nexus.tasks WHERE status = 'Completed' AND closed_at IS NULL AND deleted_at IS NULL) AS undated,
             EXISTS (SELECT 1 FROM tema_nexus.audit_logs WHERE action = 'DEPARTMENT_MAPPING_ERP') AS s006,
             EXISTS (SELECT 1 FROM tema_nexus.roles WHERE role_name = 'SuperAdmin')
               AND NOT EXISTS (SELECT 1 FROM tema_nexus.roles WHERE role_name = 'Admin') AS s009,
             EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'tema_nexus' AND table_name = 'employee_roles' AND column_name = 'is_primary')
               AND EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'work_calendar_type_check' AND pg_get_constraintdef(oid) LIKE '%Exemption%') AS s010,
             EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'tema_nexus' AND table_name = 'employees' AND column_name = 'daily_reporting_required') AS s011,
             (SELECT string_agg(team_name, ', ' ORDER BY team_name) FROM tema_nexus.teams WHERE is_active AND department_id IS NULL) AS no_dept`);
    console.log('\nupgrade scripts:');
    console.log(`  006_fix_dashboard_data.sql   ${!has.s006 ? 'NOT RUN – puts all teams in the ERP department' : has.undated || has.no_dept ? `to do – ${has.undated} completed tasks without a closing date; teams without a department: ${has.no_dept || 'none'}` : 'nothing left to fix'}`);
    console.log(`  007_task_planning.sql        ${has.s007 ? 'done' : 'NOT RUN – required'}`);
    console.log(`  008_work_management.sql      ${has.s008 ? 'done' : 'NOT RUN – required'}`);
    console.log(`  009_roles_and_teams.sql      ${has.s009 ? 'done' : 'NOT RUN – required; until then nobody has Super Admin access'}`);
    console.log(`  010_roles_calendar_corrections.sql  ${has.s010 ? 'done' : 'NOT RUN – required; run it before starting the new version'}`);
    console.log(`  011_daily_reporting_required.sql    ${has.s011 ? 'done' : 'NOT RUN – required; run it before starting the new version'}`);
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
