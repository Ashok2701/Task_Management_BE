-- TEMA NEXUS – read-only check of the data behind the dashboards
-- Changes nothing. Run in DBeaver (Alt+X) or: psql "$DATABASE_URL" -f db/diagnose_dashboard_data.sql
BEGIN READ ONLY;

-- 1. Teams and their department. A team with no department never appears on a department dashboard.
SELECT tm.team_name, d.department_name, tm.is_active,
       (SELECT count(*) FROM tema_nexus.tasks t WHERE t.team_id = tm.team_id AND t.deleted_at IS NULL) AS tasks,
       (SELECT count(*) FROM tema_nexus.employees e WHERE e.team_id = tm.team_id AND e.deleted_at IS NULL) AS members,
       (SELECT count(*) FROM tema_nexus.employees e WHERE e.team_id = tm.team_id AND e.deleted_at IS NULL
           AND e.department_id IS DISTINCT FROM tm.department_id) AS members_in_other_department
  FROM tema_nexus.teams tm
  LEFT JOIN tema_nexus.departments d ON d.department_id = tm.department_id
 ORDER BY d.department_name NULLS FIRST, tm.team_name;

-- 2. Departments that exist
SELECT department_name, is_active FROM tema_nexus.departments ORDER BY department_name;

-- 3. Completed or cancelled tasks with no closed_at. Completion trends count closures by closed_at,
--    so these never show up there.
SELECT source, status, count(*) AS tasks_without_closed_at
  FROM tema_nexus.tasks
 WHERE deleted_at IS NULL AND status IN ('Completed', 'Cancelled') AND closed_at IS NULL
 GROUP BY source, status;

-- 4. Status history of imported tasks: when was it recorded? (should be the sheet dates, not the import day)
SELECT h.changed_at::date AS history_day, count(*) AS rows
  FROM tema_nexus.task_status_history h
  JOIN tema_nexus.tasks t ON t.task_id = h.task_id
 WHERE t.source = 'Import'
 GROUP BY 1 ORDER BY 1 DESC LIMIT 10;

-- 5. Daily activity over the last 30 days
SELECT d::date AS day,
       (SELECT count(*) FROM tema_nexus.daily_submissions s WHERE s.submission_date = d::date) AS daily_submissions,
       (SELECT count(*) FROM tema_nexus.task_updates u WHERE u.created_at::date = d::date) AS task_updates,
       (SELECT count(*) FROM tema_nexus.tasks t WHERE t.deleted_at IS NULL AND t.created_at::date = d::date) AS tasks_created,
       (SELECT count(*) FROM tema_nexus.tasks t WHERE t.deleted_at IS NULL AND t.status = 'Completed'
           AND COALESCE(t.closed_at, t.actual_completion_date)::date = d::date) AS tasks_completed
  FROM generate_series(CURRENT_DATE - 29, CURRENT_DATE, interval '1 day') d
 ORDER BY 1 DESC;

ROLLBACK;
