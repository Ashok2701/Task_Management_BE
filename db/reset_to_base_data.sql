-- TEMA NEXUS – clean start before go-live: ERASES ALL DATA and leaves only the basic data
--
-- !! DESTRUCTIVE. After COMMIT the only way back is a database backup. Take one first:
-- !!   pg_dump "<connection>" -Fc -n tema_nexus -f before_reset.dump
-- Not one of the numbered scripts on purpose: it is never part of a normal upgrade.
--
-- Erased: every client, project, milestone, task (with updates, comments, dependencies, history,
--   attachment records, planning, transfers), daily submission, meeting, call, issue, notification,
--   reminder, holiday and leave entry, incoming mail/WhatsApp message, import row and audit entry;
--   every login session; every employee except ONE Super Admin; every department except ERP;
--   every role and team that is not in the lists below.
-- Left afterwards:
--   * roles        SuperAdmin, Administrator, Management, Team Lead, Scrum Master, Employee
--   * department   ERP (reused or created), default for new teams
--   * teams        X3, Full Stack, Mobile, QA and Functional, all in ERP, without a Team Lead until
--                  you choose one
--   * settings     back to their defaults (rows marked secret are kept)
--   * login        the Super Admin named below, with the same password
-- Task and issue numbers start at 1 again. Table structure, triggers and views are not touched.
-- Uploaded files stay on disk (UPLOAD_DIR); empty that folder yourself if there were any.
--
-- How to use it:
--   1. Run 001, 007 and 008 first if they were not run yet.
--   2. Have your own Super Admin login:  npm run admin:create -- --email you@tema-systems.com --name "Your Name"
--   3. Stop the API and the job worker.
--   4. Run this file UNCHANGED: it lists what would be erased, stops with an error, and changes nothing.
--   5. Fill in the two values below and run it again.
--   6. Load employees and tasks, then run 006_fix_dashboard_data.sql: it puts loaded employees in ERP.
--
-- All or nothing: any error rolls the whole script back. Once it has run, it refuses to run again
-- (that would erase live data) unless the confirmation says RESET AGAIN instead of RESET.
--
-- Run with:  psql "<connection>" -v ON_ERROR_STOP=1 -f db/reset_to_base_data.sql
-- (or in DBeaver: open against the right database and execute as a script, Alt+X)

BEGIN;
SET LOCAL search_path = tema_nexus, public;
SET LOCAL lock_timeout = '15s';

-- ▼▼▼ fill in ▼▼▼
SET LOCAL tema_reset.keep_admin_email = '';   -- the Super Admin who keeps their login
SET LOCAL tema_reset.confirm = '';            -- RESET followed by the database name, e.g. RESET tema_nexus
-- ▲▲▲ fill in ▲▲▲

DO $$
DECLARE
    -- erased completely
    wipe text[] := ARRAY[
        'refresh_tokens', 'notification_preferences', 'notifications', 'reminder_log', 'scrum_master_teams', 'work_calendar',
        'task_comment_mentions', 'task_comments', 'task_team_transfers', 'task_planning', 'task_dependencies', 'task_attachments',
        'task_assignments', 'task_updates', 'task_status_history', 'daily_submissions',
        'issue_updates', 'issues', 'meeting_action_items', 'meeting_minutes', 'meeting_participants', 'meetings', 'calls',
        'incoming_emails', 'incoming_whatsapp_messages', 'integration_events', 'excel_task_import_staging',
        'tasks', 'project_milestones', 'projects', 'clients', 'audit_logs'];
    -- basic data, handled one by one below
    base text[] := ARRAY['roles', 'departments', 'teams', 'employees', 'employee_roles', 'employee_credentials', 'application_settings'];
    keep_email text := lower(btrim(current_setting('tema_reset.keep_admin_email')));
    confirm    text := btrim(current_setting('tema_reset.confirm'));
    done_at    timestamptz;
    admin_id   uuid;
    erp        uuid;
    t          text;
    n          bigint;
    counts     jsonb := '{}';
    list       text;
    unknown    text;
BEGIN
    -- tables of a script that was not run yet (007, 008) are skipped
    SELECT array_agg(x ORDER BY o) INTO wipe
      FROM unnest(wipe) WITH ORDINALITY AS u(x, o) WHERE to_regclass('tema_nexus.' || x) IS NOT NULL;

    -- ── What would be erased ──
    FOREACH t IN ARRAY wipe || ARRAY['employees'] LOOP
        EXECUTE format('SELECT count(*) FROM tema_nexus.%I', t) INTO n;
        IF n > 0 THEN counts := counts || jsonb_build_object(t, n); END IF;
    END LOOP;
    SELECT string_agg(key || ' ' || value, ', ' ORDER BY key) INTO list FROM jsonb_each_text(counts);
    SELECT string_agg(tablename, ', ' ORDER BY tablename) INTO unknown
      FROM pg_tables WHERE schemaname = 'tema_nexus' AND tablename <> ALL (wipe || base);
    IF unknown IS NOT NULL THEN
        RAISE NOTICE 'Tables this script does not know and leaves alone: %', unknown;
    END IF;

    -- ── Safety checks ──
    IF confirm = '' THEN
        RAISE EXCEPTION 'PREVIEW ONLY, nothing was changed. Database "%" holds: %', current_database(), COALESCE(list, 'no data')
            USING HINT = 'All of this is erased, except one Super Admin. To do it, fill in the two values at the top of the script.';
    END IF;

    SELECT max(occurred_at) INTO done_at FROM audit_logs WHERE action = 'DATA_RESET';
    IF done_at IS NOT NULL AND confirm <> 'RESET AGAIN ' || current_database() THEN
        RAISE EXCEPTION 'Nothing was changed: this database was already reset on %. Running it again erases everything entered since.', done_at::timestamp(0)
            USING HINT = format('If you really want that, set the confirmation to: RESET AGAIN %s', current_database());
    ELSIF done_at IS NULL AND confirm <> 'RESET ' || current_database() THEN
        RAISE EXCEPTION 'Nothing was changed: the confirmation does not match the database you are connected to, "%".', current_database();
    END IF;

    SELECT e.employee_id INTO admin_id
      FROM employees e
     WHERE lower(e.email) = keep_email AND e.account_status = 'Active' AND e.deleted_at IS NULL
       AND EXISTS (SELECT 1 FROM employee_credentials c WHERE c.employee_id = e.employee_id)
       AND EXISTS (SELECT 1 FROM employee_roles er JOIN roles r USING (role_id)
                    WHERE er.employee_id = e.employee_id
                      AND regexp_replace(lower(r.role_name), '[^a-z]', '', 'g') = CASE
                          -- before 009_roles_and_teams.sql full access was called "Administrator"
                          WHEN EXISTS (SELECT 1 FROM roles s WHERE regexp_replace(lower(s.role_name), '[^a-z]', '', 'g') = 'superadmin')
                          THEN 'superadmin' ELSE 'administrator' END);
    IF admin_id IS NULL THEN
        RAISE EXCEPTION 'Nothing was changed: "%" is not an active Super Admin with a password, so nobody could sign in afterwards.', keep_email
            USING HINT = 'Create one first: npm run admin:create -- --email you@tema-systems.com --name "Your Name"';
    END IF;
    -- the password hash that 004 and 005 give to every test login
    IF EXISTS (SELECT 1 FROM employee_credentials WHERE employee_id = admin_id
                AND password_hash = '$2b$12$vRy6dJ1hPlLEw6VXOVC5luQ.rogXEdnxrNKDmlh.QY5J1ay6qGyRi') THEN
        RAISE WARNING '% still has the test password 1234. Change it before go-live.', keep_email;
    END IF;

    -- ── Erase ──
    -- one TRUNCATE without CASCADE: it fails, instead of spreading, if another table depends on these
    SELECT string_agg(format('tema_nexus.%I', x), ', ') INTO list FROM unnest(wipe) AS x;
    EXECUTE 'TRUNCATE TABLE ' || list || ' RESTART IDENTITY';
    ALTER SEQUENCE IF EXISTS tema_nexus.task_number_seq RESTART;
    ALTER SEQUENCE IF EXISTS tema_nexus.issue_number_seq RESTART;

    UPDATE teams SET team_lead_employee_id = NULL WHERE team_lead_employee_id IS NOT NULL;
    DELETE FROM employees WHERE employee_id <> admin_id;          -- their roles and passwords go with them
    DELETE FROM application_settings WHERE NOT is_secret;

    -- ── Basic data ──
    -- only the admin is left, so the role names can be set up afresh (see 009_roles_and_teams.sql)
    DELETE FROM employee_roles;
    DELETE FROM roles;
    INSERT INTO roles (role_name, description, is_system_role) VALUES
      ('SuperAdmin',    'Full access: application settings, audit trail, grants Administrator', true),
      ('Administrator', 'Adds employees, teams, clients and projects; sees all work', true),
      ('Management',    'Organisation-wide view of clients, employees, projects, tasks and reports', true),
      ('Team Lead',     'Sees and manages the tasks and work status of their own team', true),
      ('Scrum Master',  'Views work, daily reporting, blockers and reports of the teams given to them; sends reminders', true),
      ('Employee',      'Sees and works on their own tasks', true);
    INSERT INTO employee_roles (employee_id, role_id) SELECT admin_id, role_id FROM roles WHERE role_name = 'SuperAdmin';

    SELECT department_id INTO erp FROM departments
     WHERE lower(btrim(department_name)) = 'erp' ORDER BY is_active DESC, created_at LIMIT 1;
    IF erp IS NULL THEN
        INSERT INTO departments (department_name, description)
        VALUES ('ERP', 'All delivery teams') RETURNING department_id INTO erp;
    END IF;
    UPDATE departments SET is_active = true WHERE department_id = erp AND NOT is_active;

    UPDATE employees SET team_id = NULL WHERE employee_id = admin_id;
    DELETE FROM teams WHERE lower(btrim(team_name)) NOT IN ('x3', 'full stack', 'mobile', 'qa', 'functional');
    INSERT INTO teams (team_name, description, department_id)
    SELECT v.name, v.descr, erp
      FROM (VALUES ('X3', 'Sage X3 team'), ('Full Stack', 'Full stack web team'), ('Mobile', 'Mobile app team'),
                   ('QA', 'Software testing and quality analysis team'), ('Functional', 'Functional consultants')) AS v(name, descr)
     WHERE NOT EXISTS (SELECT 1 FROM teams x WHERE lower(btrim(x.team_name)) = lower(v.name));
    UPDATE teams SET department_id = erp WHERE department_id IS DISTINCT FROM erp;
    UPDATE employees SET department_id = erp, team_id = NULL, reporting_manager_id = NULL WHERE employee_id = admin_id;
    DELETE FROM departments WHERE department_id <> erp;

    INSERT INTO application_settings (setting_key, setting_value, description)
    VALUES ('org.defaultDepartmentId', to_jsonb(erp::text), 'Department of a new team when none is chosen')
    ON CONFLICT (setting_key) DO UPDATE SET setting_value = EXCLUDED.setting_value;

    -- the other rows tell 006, 009 and db:check that their work is done
    INSERT INTO audit_logs (action, entity_type, entity_id, old_values, new_values) VALUES
      ('DATA_RESET', 'system', NULL, counts, jsonb_build_object('kept_admin', admin_id, 'department_id', erp)),
      ('DEPARTMENT_MAPPING_ERP', 'department', erp, NULL, jsonb_build_object('source', 'reset_to_base_data.sql')),
      ('ROLES_TEAMS_CLEANUP', 'system', NULL, NULL, jsonb_build_object('source', 'reset_to_base_data.sql'));
END $$;

-- ── Check: what is in the database now ──
SELECT 'role' AS kind, role_name::text AS name, NULL::text AS detail FROM roles
UNION ALL SELECT 'department', department_name, NULL FROM departments
UNION ALL SELECT 'team', t.team_name, d.department_name || CASE WHEN t.is_active THEN '' ELSE ' (inactive)' END
            FROM teams t JOIN departments d USING (department_id)
UNION ALL SELECT 'login', email, employee_name FROM employees
UNION ALL SELECT 'tasks', count(*)::text, NULL FROM tasks
UNION ALL SELECT 'clients', count(*)::text, NULL FROM clients
 ORDER BY 1, 2;

COMMIT;
