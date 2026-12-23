-- TEMA NEXUS – final list of roles and teams (confirmed 23 Dec 2026; safe to re-run)
--
--   Roles:  SuperAdmin, Administrator, Management, Team Lead, Scrum Master, Employee
--   Teams:  X3, Full Stack, Mobile, QA, Functional
--
-- THE NAME "Administrator" CHANGES ITS MEANING:
--     before                          after
--     Administrator  (full access)    SuperAdmin
--     Admin          (limited admin)  Administrator
-- Everyone keeps the access they have: people move with their role. The API must be the version
-- that comes with this file. An older version gives everybody with the role "Administrator" full
-- access, so do not give anyone that role until the new version is running.
--
-- What it does, in one transaction:
--   1. Renames the two roles as shown. Project Manager is merged into Management (same access).
--      Department Head is removed; if somebody has it, it stays and is listed at the end.
--   2. Merges the duplicates "X3 Team", "Full Stack Team" and "Mobile Team" (also "QA Team") into X3,
--      Full Stack, Mobile and QA: employees, tasks and everything else that points to them moves along.
--   3. Adds missing roles and teams from the lists above. New teams go to the default department (ERP).
--   Other roles and teams are not touched; they are listed at the end.
--   The situation before the first run is kept in audit_logs (action ROLES_TEAMS_CLEANUP).
--
-- Run with:  psql "<connection>" -v ON_ERROR_STOP=1 -f db/009_roles_and_teams.sql
-- (or in DBeaver: execute as a script, Alt+X)

BEGIN;
SET LOCAL search_path = tema_nexus, public;
SELECT pg_advisory_xact_lock(hashtextextended('tema_nexus.009_roles_and_teams', 0));

-- moves everybody from one role to another and removes the first one
CREATE FUNCTION pg_temp.merge_role(p_from uuid, p_to uuid) RETURNS void LANGUAGE sql AS $$
    UPDATE tema_nexus.employee_roles er SET role_id = p_to
     WHERE er.role_id = p_from
       AND NOT EXISTS (SELECT 1 FROM tema_nexus.employee_roles x WHERE x.employee_id = er.employee_id AND x.role_id = p_to);
    DELETE FROM tema_nexus.employee_roles WHERE role_id = p_from;
    DELETE FROM tema_nexus.roles WHERE role_id = p_from;
$$;
-- role by name, ignoring case, spaces and punctuation, like the API does
CREATE FUNCTION pg_temp.role_named(p_name text) RETURNS uuid LANGUAGE sql AS $$
    SELECT role_id FROM tema_nexus.roles
     WHERE regexp_replace(lower(role_name), '[^a-z]', '', 'g') = p_name ORDER BY created_at, role_id LIMIT 1;
$$;

DO $$
DECLARE
    first_run  boolean := NOT EXISTS (SELECT 1 FROM audit_logs WHERE action = 'ROLES_TEAMS_CLEANUP');
    super_id   uuid := pg_temp.role_named('superadmin');
    admin_id   uuid := pg_temp.role_named('administrator');
    limited_id uuid := pg_temp.role_named('admin');
    other_id   uuid;
    keep_id    uuid;
    dept_id    uuid;
    old_names  boolean;
    supers     bigint;
    before     jsonb;
    pair       record;
    fk         record;
BEGIN
    SELECT jsonb_build_object(
             'roles', (SELECT jsonb_object_agg(role_name, role_id) FROM roles),
             'employee_roles', (SELECT jsonb_agg(jsonb_build_array(employee_id, role_id)) FROM employee_roles),
             'teams', (SELECT jsonb_object_agg(team_name, team_id) FROM teams),
             'employee_teams', (SELECT jsonb_object_agg(employee_id, team_id) FROM employees WHERE team_id IS NOT NULL))
      INTO before;

    -- ── 1. Roles ──
    -- "Administrator" still means full access when this never ran and the new names are not in use yet
    old_names := first_run AND admin_id IS NOT NULL
             AND (super_id IS NULL OR limited_id IS NOT NULL OR NOT EXISTS (SELECT 1 FROM employee_roles WHERE role_id = super_id));
    SELECT count(DISTINCT employee_id) INTO supers FROM employee_roles
     WHERE role_id = super_id OR (old_names AND role_id = admin_id);

    IF old_names THEN
        IF super_id IS NULL THEN
            UPDATE roles SET role_name = 'SuperAdmin' WHERE role_id = admin_id;
            super_id := admin_id;
        ELSE
            PERFORM pg_temp.merge_role(admin_id, super_id);
        END IF;
        admin_id := NULL;
    END IF;
    IF limited_id IS NOT NULL THEN
        IF admin_id IS NULL THEN
            UPDATE roles SET role_name = 'Administrator' WHERE role_id = limited_id;
        ELSE
            PERFORM pg_temp.merge_role(limited_id, admin_id);
        END IF;
    END IF;
    UPDATE roles SET role_name = 'SuperAdmin' WHERE role_id = super_id AND role_name <> 'SuperAdmin';

    INSERT INTO roles (role_name, description, is_system_role) VALUES
      ('SuperAdmin',    'Full access: application settings, audit trail, grants Administrator', true),
      ('Administrator', 'Adds employees, teams, clients and projects; sees all work', true),
      ('Management',    'Organisation-wide view of clients, employees, projects, tasks and reports', true),
      ('Team Lead',     'Sees and manages the tasks and work status of their own team', true),
      ('Scrum Master',  'Views work, daily reporting, blockers and reports of the teams given to them; sends reminders', true),
      ('Employee',      'Sees and works on their own tasks', true)
    ON CONFLICT (role_name) DO UPDATE SET description = EXCLUDED.description;

    other_id := pg_temp.role_named('projectmanager');
    IF other_id IS NOT NULL THEN
        PERFORM pg_temp.merge_role(other_id, pg_temp.role_named('management'));
    END IF;
    DELETE FROM roles r WHERE r.role_id = pg_temp.role_named('departmenthead')
       AND NOT EXISTS (SELECT 1 FROM employee_roles er WHERE er.role_id = r.role_id);

    IF (SELECT count(DISTINCT employee_id) FROM employee_roles WHERE role_id = pg_temp.role_named('superadmin')) <> supers THEN
        RAISE EXCEPTION 'Nothing was changed: the number of people with full access would change. Please report this.';
    END IF;

    -- ── 2. Duplicate teams ──
    FOR pair IN SELECT * FROM (VALUES ('X3 Team', 'X3'), ('Full Stack Team', 'Full Stack'), ('Mobile Team', 'Mobile'), ('QA Team', 'QA')) AS v(dup, keep) LOOP
        SELECT team_id INTO other_id FROM teams WHERE lower(btrim(team_name)) = lower(pair.dup);
        CONTINUE WHEN other_id IS NULL;
        SELECT team_id INTO keep_id FROM teams WHERE lower(btrim(team_name)) = lower(pair.keep);
        IF keep_id IS NULL THEN
            UPDATE teams SET team_name = pair.keep WHERE team_id = other_id;
            CONTINUE;
        END IF;
        UPDATE teams k SET team_lead_employee_id = d.team_lead_employee_id
          FROM teams d WHERE k.team_id = keep_id AND d.team_id = other_id AND k.team_lead_employee_id IS NULL;
        IF to_regclass('tema_nexus.scrum_master_teams') IS NOT NULL THEN
            DELETE FROM scrum_master_teams a WHERE a.team_id = other_id
               AND EXISTS (SELECT 1 FROM scrum_master_teams b WHERE b.employee_id = a.employee_id AND b.team_id = keep_id);
        END IF;
        -- every column that refers to a team
        FOR fk IN SELECT c.conrelid::regclass AS tbl, a.attname AS col
                    FROM pg_constraint c JOIN pg_attribute a ON a.attrelid = c.conrelid AND a.attnum = c.conkey[1]
                   WHERE c.contype = 'f' AND c.confrelid = 'tema_nexus.teams'::regclass LOOP
            EXECUTE format('UPDATE %s SET %I = $1 WHERE %I = $2', fk.tbl, fk.col, fk.col) USING keep_id, other_id;
        END LOOP;
        DELETE FROM teams WHERE team_id = other_id;
    END LOOP;

    -- ── 3. Missing teams ──
    SELECT d.department_id INTO dept_id FROM departments d
     WHERE d.is_active
     ORDER BY (d.department_id::text = (SELECT setting_value #>> '{}' FROM application_settings WHERE setting_key = 'org.defaultDepartmentId')) DESC NULLS LAST,
              (lower(btrim(d.department_name)) = 'erp') DESC
     LIMIT 1;
    INSERT INTO teams (team_name, description, department_id)
    SELECT v.name, v.descr, dept_id
      FROM (VALUES ('X3', 'Sage X3 team'), ('Full Stack', 'Full stack web team'), ('Mobile', 'Mobile app team'),
                   ('QA', 'Software testing and quality analysis team'), ('Functional', 'Functional consultants')) AS v(name, descr)
     WHERE NOT EXISTS (SELECT 1 FROM teams x WHERE lower(btrim(x.team_name)) = lower(v.name));

    IF first_run THEN
        INSERT INTO audit_logs (action, entity_type, old_values, new_values)
        VALUES ('ROLES_TEAMS_CLEANUP', 'system', before, jsonb_build_object('script', '009_roles_and_teams.sql'));
    END IF;
END $$;

DROP FUNCTION pg_temp.merge_role(uuid, uuid);
DROP FUNCTION pg_temp.role_named(text);

-- ── Check ──
SELECT 'role' AS kind, r.role_name::text AS name,
       (SELECT count(*) FROM employee_roles er WHERE er.role_id = r.role_id) AS people,
       CASE WHEN r.role_name NOT IN ('SuperAdmin', 'Administrator', 'Management', 'Team Lead', 'Scrum Master', 'Employee')
            THEN 'not in the list, left as it was' ELSE '' END AS note
  FROM roles r
UNION ALL
SELECT 'team', t.team_name, (SELECT count(*) FROM employees e WHERE e.team_id = t.team_id AND e.deleted_at IS NULL),
       CASE WHEN t.team_name NOT IN ('X3', 'Full Stack', 'Mobile', 'QA', 'Functional')
            THEN 'not in the list, left as it was' ELSE COALESCE((SELECT department_name FROM departments d WHERE d.department_id = t.department_id), 'no department') END
  FROM teams t
UNION ALL
SELECT 'full access', e.email, 1, e.account_status::text
  FROM employees e JOIN employee_roles er USING (employee_id) JOIN roles r USING (role_id)
 WHERE r.role_name = 'SuperAdmin'
 ORDER BY 1, 2;

COMMIT;
