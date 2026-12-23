'use strict';

/**
 * Builds a throw-away test database from the reference tema_nexus DDL plus the
 * additive API objects – the same structure as production, without migrations.
 */
const fs = require('fs');
const path = require('path');
const { Client } = require('pg');

module.exports = async () => {
  require('./env');
  const url = new URL(process.env.DATABASE_URL);
  const dbName = url.pathname.slice(1);
  if (!/^[a-z0-9_]+_test$/.test(dbName)) throw new Error(`Refusing to recreate non-test database "${dbName}"`);
  url.searchParams.delete('schema');

  const admin = new Client({ connectionString: Object.assign(new URL(url), { pathname: '/postgres' }).toString() });
  await admin.connect();
  await admin.query(`DROP DATABASE IF EXISTS ${dbName} WITH (FORCE)`);
  await admin.query(`CREATE DATABASE ${dbName}`);
  await admin.end();

  const db = new Client({ connectionString: url.toString() });
  await db.connect();
  for (const f of ['db/schema/tema_nexus.sql', 'db/001_app_auth.sql', 'db/007_task_planning.sql', 'db/008_work_management.sql', 'db/010_roles_calendar_corrections.sql', 'db/011_daily_reporting_required.sql']) {
    await db.query(fs.readFileSync(path.join(__dirname, '..', f), 'utf8'));
  }
  await db.end();
};
