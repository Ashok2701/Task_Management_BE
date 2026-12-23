-- TEMA NEXUS – three TEST logins (safe to re-run)
--
--   Email                   Password  Role (tema_nexus.roles)  API role
--   superadmin@tema-systems.com   1234      SuperAdmin               SUPER_ADMIN
--   admin@tema-systems.com        1234      Administrator            ADMIN
--   sirisha@tema-systems.com      1234      Management               MANAGEMENT
--
-- The login screen needs an email address, so the users are admin / superadmin / sirisha @tema-systems.com.
-- The password hash below is bcrypt('1234'), the same format the API uses. Re-running resets the
-- password to 1234 and unlocks the account. For test use only.
-- NEVER run this on the live database: anyone who guesses the address can sign in as Super Admin.
--
-- Needs db/001_app_auth.sql (employee_credentials) to have been run first.
-- Run with:  psql "$DATABASE_URL" -f db/004_test_logins.sql   (or execute as a script in DBeaver, Alt+X)

BEGIN;

INSERT INTO tema_nexus.roles (role_name, description, is_system_role) VALUES
  ('SuperAdmin',    'Full access: application settings, audit trail, grants Administrator', true),
  ('Administrator', 'Adds employees, teams, clients and projects; sees all work', true),
  ('Management',    'Organisation-wide view of clients, employees, projects, tasks and reports', true)
ON CONFLICT (role_name) DO NOTHING;

CREATE TEMP TABLE test_logins (employee_name text, email text, role_name text) ON COMMIT DROP;
INSERT INTO test_logins VALUES
  ('Super Admin (test)', 'superadmin@tema-systems.com', 'SuperAdmin'),
  ('Admin (test)',       'admin@tema-systems.com',      'Administrator'),
  ('Sirisha',            'sirisha@tema-systems.com',    'Management');

-- earlier versions of this file used @tema.local: move those records to the new address
UPDATE tema_nexus.employees e SET email = t.email
  FROM test_logins t
 WHERE lower(e.email) = replace(t.email, '@tema-systems.com', '@tema.local')
   AND NOT EXISTS (SELECT 1 FROM tema_nexus.employees x WHERE lower(x.email) = t.email);

-- employee records (re-activated if they exist but were disabled)
INSERT INTO tema_nexus.employees (employee_name, email, account_status)
SELECT t.employee_name, t.email, 'Active' FROM test_logins t
ON CONFLICT (email) DO UPDATE SET account_status = 'Active', deleted_at = NULL;

-- role
INSERT INTO tema_nexus.employee_roles (employee_id, role_id)
SELECT e.employee_id, r.role_id
FROM test_logins t
JOIN tema_nexus.employees e ON lower(e.email) = t.email
JOIN tema_nexus.roles r ON r.role_name = t.role_name
ON CONFLICT (employee_id, role_id) DO NOTHING;

-- password 1234
INSERT INTO tema_nexus.employee_credentials (employee_id, password_hash, password_changed_at)
SELECT e.employee_id, '$2b$12$vRy6dJ1hPlLEw6VXOVC5luQ.rogXEdnxrNKDmlh.QY5J1ay6qGyRi', now()
FROM test_logins t JOIN tema_nexus.employees e ON lower(e.email) = t.email
ON CONFLICT (employee_id) DO UPDATE
  SET password_hash = EXCLUDED.password_hash, password_changed_at = now(), failed_login_count = 0, locked_until = NULL;

-- check
SELECT e.email, e.employee_name, string_agg(r.role_name, ', ') AS roles, (c.employee_id IS NOT NULL) AS has_password
FROM test_logins t
JOIN tema_nexus.employees e ON lower(e.email) = t.email
LEFT JOIN tema_nexus.employee_roles er ON er.employee_id = e.employee_id
LEFT JOIN tema_nexus.roles r ON r.role_id = er.role_id
LEFT JOIN tema_nexus.employee_credentials c ON c.employee_id = e.employee_id
GROUP BY 1, 2, 4 ORDER BY 1;

COMMIT;
