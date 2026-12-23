-- TEMA NEXUS – reference data for role-based modules (additive, safe to re-run)
--
-- Adds the roles and teams the app expects if they are not there yet.
-- Existing rows are never changed or removed.
--
--   Roles  "SuperAdmin"     -> SUPER_ADMIN (all modules; settings, audit, grants Administrator)
--          "Administrator"  -> ADMIN       (employees, teams, clients, projects)
--          "Management"     -> MANAGEMENT  (org-wide read of clients, employees, tasks, reports)
--          "Team Lead" and "Employee". "Scrum Master" is added by 008.
--   A database that still uses the old names (Administrator = full access) needs 009 as well.
--   Teams  X3, Mobile, Full Stack, QA, Functional (team leads are set later from the Teams screen or PATCH /teams/:id)
--
-- Run once with:  psql "$DATABASE_URL" -f db/002_roles_and_teams.sql
-- (or open it in DBeaver against the tema_nexus database and execute the script)

BEGIN;

INSERT INTO tema_nexus.roles (role_name, description, is_system_role) VALUES
  ('SuperAdmin',    'Full access: application settings, audit trail, grants Administrator', true),
  ('Administrator', 'Adds employees, teams, clients and projects; sees all work', true),
  ('Management',    'Organisation-wide view of clients, employees, projects, tasks and reports', true),
  ('Team Lead',     'Sees and manages the tasks and work status of their own team',              true),
  ('Employee',      'Sees and works on their own tasks',                                         true)
ON CONFLICT (role_name) DO NOTHING;

INSERT INTO tema_nexus.teams (team_name, description) VALUES
  ('X3',         'Sage X3 team'),
  ('Mobile',     'Mobile app team'),
  ('Full Stack', 'Full stack web team'),
  ('QA',         'Software testing and quality analysis team'),
  ('Functional', 'Functional consultants')
ON CONFLICT (team_name) DO NOTHING;

COMMIT;
