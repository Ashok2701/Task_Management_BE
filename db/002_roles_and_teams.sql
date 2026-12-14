-- TEMA NEXUS – reference data for role-based modules (additive, safe to re-run)
--
-- Adds the roles and teams the app expects if they are not there yet.
-- Existing rows are never changed or removed.
--
--   Roles  "Administrator"  -> SUPER_ADMIN (all modules; settings, audit, grants Admin)
--          "Admin"          -> ADMIN       (employees, teams, clients, projects)
--          "Management"     -> MANAGEMENT  (org-wide read of clients, employees, tasks, reports)
--          "Project Manager" already maps to MANAGEMENT; "Team Lead" and "Employee" already exist.
--   Teams  X3, Mobile, Full Stack (team leads are set later from the Teams screen or PATCH /teams/:id)
--
-- Run once with:  psql "$DATABASE_URL" -f db/002_roles_and_teams.sql
-- (or open it in DBeaver against the tema_nexus database and execute the script)

BEGIN;

INSERT INTO tema_nexus.roles (role_name, description, is_system_role) VALUES
  ('Administrator', 'Super Admin: full access, application settings, audit trail, grants Admin', true),
  ('Admin',         'Adds employees, teams, clients and projects; sees all work',               true),
  ('Management',    'Organisation-wide view of clients, employees, projects, tasks and reports', true),
  ('Team Lead',     'Sees and manages the tasks and work status of their own team',              true),
  ('Employee',      'Sees and works on their own tasks',                                         true)
ON CONFLICT (role_name) DO NOTHING;

INSERT INTO tema_nexus.teams (team_name, description) VALUES
  ('X3',         'Sage X3 team'),
  ('Mobile',     'Mobile app team'),
  ('Full Stack', 'Full stack web team')
ON CONFLICT (team_name) DO NOTHING;

COMMIT;
