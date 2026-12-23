-- TEMA NEXUS – fixes the data behind the department dashboard and the activity trends
-- (safe to re-run; never deletes anything)
--
-- Why:
--  1. db/002_roles_and_teams.sql and db/003_standup_employees.sql created the X3, Mobile,
--     Full Stack and QA teams WITHOUT a department. Department dashboards and Department Head
--     access only look at teams whose department_id is that department, so the dashboard
--     showed 0 Full Stack tasks while the Full Stack team itself showed ~490.
--  2. The standup import marked finished rows as Completed but only filled
--     actual_completion_date, not closed_at / closed_by. Completion trends and reports count
--     closures by closed_at, so the whole sheet history looked like "no completions".
--  3. The import wrote no task updates, so "latest update", update/hours trends and the
--     daily standup views had nothing for the whole sheet period.
--
-- Departments (confirmed 23 Dec 2026): every team belongs to one department, ERP.
--  * An existing ERP department is reused whatever its upper/lower case; otherwise it is created.
--  * The FIRST run moves every team, also one that is in another department, to ERP.
--    Team members get the same department as their team.
--  * ERP becomes the default department for new teams (setting org.defaultDepartmentId).
--  * LATER runs only fill in teams without a department, so a department an administrator
--    chooses afterwards is never overwritten.
--  * Only department_id changes. Team ids, team membership, Team Leads, tasks and history stay.
--    No department is deleted; one that ends up without teams is listed in the check at the end.
--  * The previous department of every changed team and employee is kept in audit_logs
--    (action DEPARTMENT_MAPPING_ERP), so the change can be undone.
--
-- All or nothing: any error rolls the whole script back.
--
-- Run with:  psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f db/006_fix_dashboard_data.sql
-- (or open in DBeaver against the tema_nexus database and execute as a script, Alt+X)

BEGIN;
SET LOCAL search_path = tema_nexus, public;
-- one run at a time
SELECT pg_advisory_xact_lock(hashtextextended('tema_nexus.006_fix_dashboard_data', 0));

-- ── 1. All teams belong to the ERP department ────────────────────────────────────
DO $$
DECLARE
    erp        uuid;
    first_run  boolean := NOT EXISTS (SELECT 1 FROM audit_logs WHERE action = 'DEPARTMENT_MAPPING_ERP');
    old_teams  jsonb;
    old_people jsonb;
BEGIN
    SELECT department_id INTO erp FROM departments
     WHERE lower(btrim(department_name)) = 'erp'
     ORDER BY (department_name = 'ERP') DESC, created_at LIMIT 1;
    IF erp IS NULL THEN
        INSERT INTO departments (department_name) VALUES ('ERP') RETURNING department_id INTO erp;
    ELSIF first_run THEN
        UPDATE departments SET is_active = true WHERE department_id = erp AND NOT is_active;
    END IF;

    SELECT jsonb_object_agg(team_id, department_id) INTO old_teams FROM teams
     WHERE department_id IS NULL OR (first_run AND department_id <> erp);
    UPDATE teams SET department_id = erp
     WHERE department_id IS NULL OR (first_run AND department_id <> erp);

    -- members follow their team; people without a team are not touched
    SELECT jsonb_object_agg(e.employee_id, e.department_id) INTO old_people
      FROM employees e JOIN teams tm ON tm.team_id = e.team_id
     WHERE e.department_id IS NULL OR (first_run AND e.department_id <> tm.department_id);
    UPDATE employees e SET department_id = tm.department_id
      FROM teams tm
     WHERE tm.team_id = e.team_id
       AND (e.department_id IS NULL OR (first_run AND e.department_id <> tm.department_id));

    INSERT INTO application_settings (setting_key, setting_value, description)
    VALUES ('org.defaultDepartmentId', to_jsonb(erp::text), 'Department of a new team when none is chosen')
    ON CONFLICT (setting_key) DO NOTHING;

    IF first_run OR old_teams IS NOT NULL OR old_people IS NOT NULL THEN
        INSERT INTO audit_logs (action, entity_type, entity_id, old_values, new_values)
        VALUES ('DEPARTMENT_MAPPING_ERP', 'department', erp,
                jsonb_build_object('teams', COALESCE(old_teams, '{}'), 'employees', COALESCE(old_people, '{}')),
                jsonb_build_object('department_id', erp, 'script', '006_fix_dashboard_data.sql'));
    END IF;
END $$;

-- ── 2. Imported tasks: fill in missing closure dates ─────────────────────────────
-- Triggers are paused for this transaction only, so these corrections don't stamp
-- updated_at = today on 2,400 tasks. Only empty dates are filled. Needs the postgres (superuser) login.
SET LOCAL session_replication_role = replica;

UPDATE tasks
   SET closed_at = COALESCE(actual_completion_date, created_at),
       closed_by = COALESCE(closed_by, assigned_to, created_by)
 WHERE status IN ('Completed', 'Cancelled')
   AND closed_at IS NULL
   AND deleted_at IS NULL;

SET LOCAL session_replication_role = origin;

-- ── 3. Each imported sheet row becomes the task's progress update on its sheet date ──────
-- The sheet row *was* that person's daily update, but the import only created the task, so
-- "latest update", hours/updates trends and the client standup had nothing to show.
-- Only imported tasks with no updates at all get one.
INSERT INTO task_updates (task_id, employee_id, update_text, progress_percentage, update_source, created_at)
SELECT t.task_id,
       COALESCE(t.assigned_to, t.created_by),
       COALESCE(NULLIF(btrim(s.legacy_notes), ''), t.task_title),
       t.percentage_completed,
       'Import',
       t.created_at + interval '9 hours'          -- 18:00 on the sheet date, like the daily submission
  FROM tasks t
  LEFT JOIN LATERAL (SELECT st.legacy_notes FROM excel_task_import_staging st
                      WHERE st.imported_task_id = t.task_id ORDER BY st.imported_at DESC NULLS LAST LIMIT 1) s ON TRUE
 WHERE t.source = 'Import'
   AND t.deleted_at IS NULL
   AND NOT EXISTS (SELECT 1 FROM task_updates u WHERE u.task_id = t.task_id);

-- ── Check ──────────────────────────────────────────────────────────────────────
SELECT tm.team_name, d.department_name,
       (SELECT count(*) FROM tasks t WHERE t.team_id = tm.team_id AND t.deleted_at IS NULL) AS tasks
  FROM teams tm LEFT JOIN departments d ON d.department_id = tm.department_id
 ORDER BY d.department_name NULLS FIRST, tm.team_name;

-- active departments left without teams (deactivate them on the Departments screen if not needed)
SELECT d.department_name AS department_without_teams,
       (SELECT count(*) FROM employees e WHERE e.department_id = d.department_id AND e.deleted_at IS NULL) AS employees
  FROM departments d
 WHERE d.is_active AND NOT EXISTS (SELECT 1 FROM teams tm WHERE tm.department_id = d.department_id);

SELECT count(*) AS closed_tasks_still_without_closed_at
  FROM tasks WHERE status IN ('Completed', 'Cancelled') AND closed_at IS NULL AND deleted_at IS NULL;

COMMIT;
