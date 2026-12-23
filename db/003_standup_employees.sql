-- TEMA NEXUS – employees from the old standup sheet (additive, safe to re-run)
--
-- Creates the 34 people who appear as Owner in Daily_Standup_PMO_TEMA_New, so that
-- scripts/import-standup.js can match their rows by name.
--   * employee_name is exactly the sheet spelling (case variants like vinay/Vinay are merged).
--   * CHECK THE EMAILS BELOW BEFORE RUNNING. They are built from the sheet name (name@tema-systems.com,
--     or first.initial@ where two people share a name), not taken from your mail system. A wrong one
--     could belong to somebody else, who would then get that person's emails and login.
--   * Team comes from the sheet: X3Developer -> X3, X3 Functional -> Functional, FullStack / AI Developer ->
--     Full Stack, MobileApp -> Mobile, SoftwareTester / QualityAnalyst / QA Lead -> QA.
--   * Each person gets the "Employee" role. No password is set (give logins later).
--   * Anyone already present (same name, case-insensitive, or same email) is skipped. Only an old
--     @tema.local address from an earlier version of this file is changed to the address below.
--
-- Run once with:  psql "$DATABASE_URL" -f db/003_standup_employees.sql
-- (or open it in DBeaver against the tema_nexus database and execute the script, Alt+X)

BEGIN;

-- QA and Functional teams (the other teams come from db/002_roles_and_teams.sql)
INSERT INTO tema_nexus.teams (team_name, description)
VALUES ('QA', 'Software testing and quality analysis team'), ('Functional', 'Functional consultants')
ON CONFLICT (team_name) DO NOTHING;

CREATE TEMP TABLE standup_people (employee_name text, email text, team_name text) ON COMMIT DROP;
INSERT INTO standup_people (employee_name, email, team_name) VALUES
  ('Naveen', 'naveen@tema-systems.com', 'X3'),
  ('Anusha', 'anusha@tema-systems.com', 'X3'),
  ('Lalitha K', 'lalitha.k@tema-systems.com', 'QA'),
  ('Shalini', 'shalini@tema-systems.com', 'X3'),
  ('Uttham', 'uttham@tema-systems.com', 'Full Stack'),
  ('Priyanka', 'priyanka@tema-systems.com', 'QA'),
  ('Jagadeesh', 'jagadeesh@tema-systems.com', 'X3'),
  ('Deepak', 'deepak@tema-systems.com', 'X3'),
  ('Lalitha M', 'lalitha.m@tema-systems.com', 'X3'),
  ('Vamshi', 'vamshi@tema-systems.com', 'X3'),
  ('Kowshik', 'kowshik@tema-systems.com', 'X3'),
  ('Saikalyan', 'saikalyan@tema-systems.com', 'X3'),
  ('Mohana', 'mohana@tema-systems.com', 'X3'),
  ('Hari', 'hari@tema-systems.com', 'X3'),
  ('Karthik', 'karthik@tema-systems.com', 'Mobile'),
  ('Ramana', 'ramana@tema-systems.com', 'Full Stack'),
  ('Ravi', 'ravi@tema-systems.com', 'Full Stack'),
  ('Manshi', 'manshi@tema-systems.com', 'Full Stack'),
  ('Vinay', 'vinay@tema-systems.com', 'Full Stack'),
  ('Neha', 'neha@tema-systems.com', 'X3'),
  ('Ashok I', 'ashok.i@tema-systems.com', 'Full Stack'),
  ('Rajesh', 'rajesh@tema-systems.com', 'Mobile'),
  ('Thakshith', 'thakshith@tema-systems.com', 'Mobile'),
  ('Pavan', 'pavan@tema-systems.com', 'X3'),
  ('Hemant', 'hemant@tema-systems.com', 'QA'),
  ('Vaibhav', 'vaibhav@tema-systems.com', 'QA'),
  ('Krishna', 'krishna@tema-systems.com', 'QA'),
  ('Sriram', 'sriram@tema-systems.com', 'QA'),
  ('Vasudev', 'vasudev@tema-systems.com', 'Functional'),
  ('Kanthak', 'kanthak@tema-systems.com', 'Functional'),
  ('Ram charan', 'ram.charan@tema-systems.com', 'X3'),
  ('Padmakar', 'padmakar@tema-systems.com', 'QA'),
  ('Sushmitha', 'sushmitha@tema-systems.com', 'QA'),
  ('Ashok K', 'ashok.k@tema-systems.com', 'X3');

-- earlier versions of this file used @tema.local: move those records to the new address
UPDATE tema_nexus.employees e SET email = p.email
  FROM standup_people p
 WHERE lower(e.email) = replace(p.email, '@tema-systems.com', '@tema.local')
   AND NOT EXISTS (SELECT 1 FROM tema_nexus.employees x WHERE lower(x.email) = p.email);

INSERT INTO tema_nexus.employees (employee_name, email, team_id, account_status)
SELECT p.employee_name, p.email, t.team_id, 'Active'
FROM standup_people p
LEFT JOIN tema_nexus.teams t ON t.team_name = p.team_name
WHERE NOT EXISTS (
  SELECT 1 FROM tema_nexus.employees e
  WHERE lower(e.employee_name) = lower(p.employee_name) OR lower(e.email) = lower(p.email)
);

INSERT INTO tema_nexus.employee_roles (employee_id, role_id)
SELECT e.employee_id, r.role_id
FROM standup_people p
JOIN tema_nexus.employees e ON lower(e.employee_name) = lower(p.employee_name)
JOIN tema_nexus.roles r ON lower(r.role_name) = 'employee'
ON CONFLICT (employee_id, role_id) DO NOTHING;

-- Check: should list all 34 with their team
SELECT e.employee_name, e.email, t.team_name
FROM standup_people p
JOIN tema_nexus.employees e ON lower(e.employee_name) = lower(p.employee_name)
LEFT JOIN tema_nexus.teams t ON t.team_id = e.team_id
ORDER BY t.team_name, e.employee_name;

COMMIT;
