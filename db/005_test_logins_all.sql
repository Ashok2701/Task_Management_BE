-- TEMA NEXUS – TEST logins for every role (safe to re-run). Password for all: 1234
--
-- 1. Gives the 34 standup-sheet employees (db/003_standup_employees.sql) a login, password 1234.
--    They sign in with the email stored on their employee record (see 003).
--    They keep the Employee role and see their imported tasks.
-- 2. Creates one TEST team lead per team (lead.x3 / lead.mobile / lead.fullstack / lead.qa / lead.functional @tema-systems.com)
--    with the "Team Lead" role, and makes them lead of that team ONLY if the team has no lead yet.
--
-- Run 001, 002, 003 and 004 first. Re-running resets these passwords to 1234 and unlocks the accounts.
-- For testing only. NEVER run this on the live database: every login below has the same known password.
-- Run with:  psql "$DATABASE_URL" -f db/005_test_logins_all.sql   (or DBeaver: execute script, Alt+X)

BEGIN;

INSERT INTO tema_nexus.roles (role_name, description, is_system_role) VALUES
  ('Team Lead', 'Sees and manages the tasks and work status of their own team', true),
  ('Employee',  'Sees and works on their own tasks', true)
ON CONFLICT (role_name) DO NOTHING;

INSERT INTO tema_nexus.teams (team_name, description)
VALUES ('QA', 'Software testing and quality analysis team'), ('Functional', 'Functional consultants')
ON CONFLICT (team_name) DO NOTHING;

-- ── test team leads ──
CREATE TEMP TABLE test_leads (employee_name text, email text, team_name text) ON COMMIT DROP;
INSERT INTO test_leads VALUES
  ('X3 Lead (test)',         'lead.x3@tema-systems.com',        'X3'),
  ('Mobile Lead (test)',     'lead.mobile@tema-systems.com',    'Mobile'),
  ('Full Stack Lead (test)', 'lead.fullstack@tema-systems.com', 'Full Stack'),
  ('QA Lead (test)',         'lead.qa@tema-systems.com',        'QA'),
  ('Functional Lead (test)', 'lead.functional@tema-systems.com', 'Functional');

-- earlier versions of this file used @tema.local: move those records to the new address
UPDATE tema_nexus.employees e SET email = l.email
  FROM test_leads l
 WHERE lower(e.email) = replace(l.email, '@tema-systems.com', '@tema.local')
   AND NOT EXISTS (SELECT 1 FROM tema_nexus.employees x WHERE lower(x.email) = l.email);

INSERT INTO tema_nexus.employees (employee_name, email, team_id, account_status)
SELECT l.employee_name, l.email, t.team_id, 'Active'
FROM test_leads l JOIN tema_nexus.teams t ON t.team_name = l.team_name
ON CONFLICT (email) DO UPDATE SET account_status = 'Active', deleted_at = NULL, team_id = EXCLUDED.team_id;

INSERT INTO tema_nexus.employee_roles (employee_id, role_id)
SELECT e.employee_id, r.role_id
FROM test_leads l
JOIN tema_nexus.employees e ON lower(e.email) = l.email
JOIN tema_nexus.roles r ON r.role_name = 'Team Lead'
ON CONFLICT (employee_id, role_id) DO NOTHING;

UPDATE tema_nexus.teams t SET team_lead_employee_id = e.employee_id
FROM test_leads l JOIN tema_nexus.employees e ON lower(e.email) = l.email
WHERE t.team_name = l.team_name AND t.team_lead_employee_id IS NULL;

-- ── everyone who gets password 1234 ──
CREATE TEMP TABLE test_people (employee_id uuid PRIMARY KEY) ON COMMIT DROP;

INSERT INTO test_people
SELECT e.employee_id FROM tema_nexus.employees e JOIN test_leads l ON lower(e.email) = l.email
ON CONFLICT DO NOTHING;

INSERT INTO test_people
SELECT e.employee_id
FROM tema_nexus.employees e
JOIN (VALUES
  ('Naveen'),
  ('Anusha'),
  ('Lalitha K'),
  ('Shalini'),
  ('Uttham'),
  ('Priyanka'),
  ('Jagadeesh'),
  ('Deepak'),
  ('Lalitha M'),
  ('Vamshi'),
  ('Kowshik'),
  ('Saikalyan'),
  ('Mohana'),
  ('Hari'),
  ('Karthik'),
  ('Ramana'),
  ('Ravi'),
  ('Manshi'),
  ('Vinay'),
  ('Neha'),
  ('Ashok I'),
  ('Rajesh'),
  ('Thakshith'),
  ('Pavan'),
  ('Hemant'),
  ('Vaibhav'),
  ('Krishna'),
  ('Sriram'),
  ('Vasudev'),
  ('Kanthak'),
  ('Ram charan'),
  ('Padmakar'),
  ('Sushmitha'),
  ('Ashok K')
) AS s(employee_name) ON lower(e.employee_name) = lower(s.employee_name)
WHERE e.deleted_at IS NULL
ON CONFLICT DO NOTHING;

INSERT INTO tema_nexus.employee_credentials (employee_id, password_hash, password_changed_at)
SELECT employee_id, '$2b$12$vRy6dJ1hPlLEw6VXOVC5luQ.rogXEdnxrNKDmlh.QY5J1ay6qGyRi', now() FROM test_people
ON CONFLICT (employee_id) DO UPDATE
  SET password_hash = EXCLUDED.password_hash, password_changed_at = now(), failed_login_count = 0, locked_until = NULL;

-- ── check: the login list ──
SELECT e.email, e.employee_name, t.team_name AS team, string_agg(DISTINCT r.role_name, ', ') AS roles,
       (t.team_lead_employee_id = e.employee_id) AS leads_team
FROM test_people p
JOIN tema_nexus.employees e ON e.employee_id = p.employee_id
LEFT JOIN tema_nexus.teams t ON t.team_id = e.team_id
LEFT JOIN tema_nexus.employee_roles er ON er.employee_id = e.employee_id
LEFT JOIN tema_nexus.roles r ON r.role_id = er.role_id
GROUP BY e.email, e.employee_name, t.team_name, t.team_lead_employee_id, e.employee_id
ORDER BY t.team_name, leads_team DESC, e.employee_name;

COMMIT;
