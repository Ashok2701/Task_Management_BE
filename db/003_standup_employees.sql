-- TEMA NEXUS – employees from the old standup sheet (additive, safe to re-run)
--
-- Creates the 34 people who appear as Owner in Daily_Standup_PMO_TEMA_New, so that
-- scripts/import-standup.js can match their rows by name.
--   * employee_name is exactly the sheet spelling (case variants like vinay/Vinay are merged).
--   * Emails are PLACEHOLDERS (<name>@tema.local). Replace them with real emails below before
--     running if you have them, or update them later from the Employees screen.
--   * Team comes from the sheet: X3Developer / X3 Functional -> X3, FullStack / AI Developer ->
--     Full Stack, MobileApp -> Mobile, SoftwareTester / QualityAnalyst / QA Lead -> QA.
--   * Each person gets the "Employee" role. No password is set (give logins later).
--   * Anyone already present (same name, case-insensitive, or same email) is skipped.
--
-- Run once with:  psql "$DATABASE_URL" -f db/003_standup_employees.sql
-- (or open it in DBeaver against the tema_nexus database and execute the script, Alt+X)

BEGIN;

-- QA team (the other teams come from db/002_roles_and_teams.sql)
INSERT INTO tema_nexus.teams (team_name, description)
VALUES ('QA', 'Software testing and quality analysis team')
ON CONFLICT (team_name) DO NOTHING;

CREATE TEMP TABLE standup_people (employee_name text, email text, team_name text) ON COMMIT DROP;
INSERT INTO standup_people (employee_name, email, team_name) VALUES
  ('Naveen', 'naveen@tema.local', 'X3'),
  ('Anusha', 'anusha@tema.local', 'X3'),
  ('Lalitha K', 'lalitha.k@tema.local', 'QA'),
  ('Shalini', 'shalini@tema.local', 'X3'),
  ('Uttham', 'uttham@tema.local', 'Full Stack'),
  ('Priyanka', 'priyanka@tema.local', 'QA'),
  ('Jagadeesh', 'jagadeesh@tema.local', 'X3'),
  ('Deepak', 'deepak@tema.local', 'X3'),
  ('Lalitha M', 'lalitha.m@tema.local', 'X3'),
  ('Vamshi', 'vamshi@tema.local', 'X3'),
  ('Kowshik', 'kowshik@tema.local', 'X3'),
  ('Saikalyan', 'saikalyan@tema.local', 'X3'),
  ('Mohana', 'mohana@tema.local', 'X3'),
  ('Hari', 'hari@tema.local', 'X3'),
  ('Karthik', 'karthik@tema.local', 'Mobile'),
  ('Ramana', 'ramana@tema.local', 'Full Stack'),
  ('Ravi', 'ravi@tema.local', 'Full Stack'),
  ('Manshi', 'manshi@tema.local', 'Full Stack'),
  ('Vinay', 'vinay@tema.local', 'Full Stack'),
  ('Neha', 'neha@tema.local', 'X3'),
  ('Ashok I', 'ashok.i@tema.local', 'Full Stack'),
  ('Rajesh', 'rajesh@tema.local', 'Mobile'),
  ('Thakshith', 'thakshith@tema.local', 'Mobile'),
  ('Pavan', 'pavan@tema.local', 'X3'),
  ('Hemant', 'hemant@tema.local', 'QA'),
  ('Vaibhav', 'vaibhav@tema.local', 'QA'),
  ('Krishna', 'krishna@tema.local', 'QA'),
  ('Sriram', 'sriram@tema.local', 'QA'),
  ('Vasudev', 'vasudev@tema.local', 'X3'),
  ('Kanthak', 'kanthak@tema.local', 'X3'),
  ('Ram charan', 'ram.charan@tema.local', 'X3'),
  ('Padmakar', 'padmakar@tema.local', 'QA'),
  ('Sushmitha', 'sushmitha@tema.local', 'QA'),
  ('Ashok K', 'ashok.k@tema.local', 'X3');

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
