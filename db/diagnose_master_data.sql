-- Lists missing or inconsistent master data. READ ONLY: changes nothing.
-- Same checks as GET /api/v1/reports/data-quality. Run it in DBeaver or psql; no rows = nothing to fix.
SELECT 1 AS no, 'teams_without_department' AS check_name, 'Active teams without a department (missing from department dashboards)' AS meaning, x.name AS record, x.id FROM (
    SELECT tm.team_id::text AS id, tm.team_name AS name FROM tema_nexus.teams tm WHERE tm.is_active AND tm.department_id IS NULL
) x
UNION ALL
SELECT 2 AS no, 'teams_without_lead' AS check_name, 'Active teams without a Team Lead (nobody is told about transfers and dependencies)' AS meaning, x.name AS record, x.id FROM (
    SELECT tm.team_id::text AS id, tm.team_name AS name FROM tema_nexus.teams tm WHERE tm.is_active AND tm.team_lead_employee_id IS NULL
) x
UNION ALL
SELECT 3 AS no, 'teams_with_inactive_lead' AS check_name, 'Teams whose Team Lead is inactive' AS meaning, x.name AS record, x.id FROM (
    SELECT tm.team_id::text AS id, tm.team_name || ': ' || e.employee_name AS name FROM tema_nexus.teams tm JOIN tema_nexus.employees e ON e.employee_id = tm.team_lead_employee_id WHERE tm.is_active AND NOT (e.deleted_at IS NULL AND e.account_status = 'Active')
) x
UNION ALL
SELECT 4 AS no, 'employees_without_team' AS check_name, 'Active employees without a team' AS meaning, x.name AS record, x.id FROM (
    SELECT e.employee_id::text AS id, e.employee_name AS name FROM tema_nexus.employees e WHERE e.deleted_at IS NULL AND e.account_status = 'Active' AND e.team_id IS NULL
) x
UNION ALL
SELECT 5 AS no, 'employees_without_role' AS check_name, 'Active employees without a role (treated as Employee)' AS meaning, x.name AS record, x.id FROM (
    SELECT e.employee_id::text AS id, e.employee_name AS name FROM tema_nexus.employees e WHERE e.deleted_at IS NULL AND e.account_status = 'Active' AND NOT EXISTS (SELECT 1 FROM tema_nexus.employee_roles r WHERE r.employee_id = e.employee_id)
) x
UNION ALL
SELECT 6 AS no, 'employees_department_mismatch' AS check_name, 'Employees whose department differs from their team''s department' AS meaning, x.name AS record, x.id FROM (
    SELECT e.employee_id::text AS id, e.employee_name AS name FROM tema_nexus.employees e JOIN tema_nexus.teams tm ON tm.team_id = e.team_id WHERE e.deleted_at IS NULL AND e.account_status = 'Active' AND tm.department_id IS NOT NULL AND e.department_id IS DISTINCT FROM tm.department_id
) x
UNION ALL
SELECT 7 AS no, 'employees_without_manager' AS check_name, 'Active employees without a reporting manager (escalations skip them)' AS meaning, x.name AS record, x.id FROM (
    SELECT e.employee_id::text AS id, e.employee_name AS name FROM tema_nexus.employees e WHERE e.deleted_at IS NULL AND e.account_status = 'Active' AND e.reporting_manager_id IS NULL
) x
UNION ALL
SELECT 8 AS no, 'projects_without_manager' AS check_name, 'Active projects without a project manager' AS meaning, x.name AS record, x.id FROM (
    SELECT p.project_id::text AS id, p.project_name AS name FROM tema_nexus.projects p WHERE p.deleted_at IS NULL AND p.project_status = 'Active' AND p.project_manager_id IS NULL
) x
UNION ALL
SELECT 9 AS no, 'open_tasks_without_team' AS check_name, 'Open tasks without a team' AS meaning, x.name AS record, x.id FROM (
    SELECT t.task_id::text AS id, t.task_number || ' ' || t.task_title AS name FROM tema_nexus.tasks t WHERE t.deleted_at IS NULL AND t.status NOT IN ('Completed', 'Cancelled') AND t.team_id IS NULL
) x
UNION ALL
SELECT 10 AS no, 'open_tasks_without_client' AS check_name, 'Open tasks without a client' AS meaning, x.name AS record, x.id FROM (
    SELECT t.task_id::text AS id, t.task_number || ' ' || t.task_title AS name FROM tema_nexus.tasks t WHERE t.deleted_at IS NULL AND t.status NOT IN ('Completed', 'Cancelled') AND t.client_id IS NULL
) x
UNION ALL
SELECT 11 AS no, 'open_tasks_without_due_date' AS check_name, 'Open tasks without a due date (never counted as overdue)' AS meaning, x.name AS record, x.id FROM (
    SELECT t.task_id::text AS id, t.task_number || ' ' || t.task_title AS name FROM tema_nexus.tasks t WHERE t.deleted_at IS NULL AND t.status NOT IN ('Completed', 'Cancelled') AND t.due_date IS NULL
) x
UNION ALL
SELECT 12 AS no, 'open_tasks_without_estimate' AS check_name, 'Open tasks without estimated or remaining hours' AS meaning, x.name AS record, x.id FROM (
    SELECT t.task_id::text AS id, t.task_number || ' ' || t.task_title AS name FROM tema_nexus.tasks t WHERE t.deleted_at IS NULL AND t.status NOT IN ('Completed', 'Cancelled') AND NOT EXISTS (SELECT 1 FROM tema_nexus.task_planning p WHERE p.task_id = t.task_id AND (p.estimated_hours IS NOT NULL OR p.remaining_hours IS NOT NULL))
) x
UNION ALL
SELECT 13 AS no, 'open_tasks_inactive_assignee' AS check_name, 'Open tasks assigned to an inactive employee' AS meaning, x.name AS record, x.id FROM (
    SELECT t.task_id::text AS id, t.task_number || ' ' || t.task_title AS name FROM tema_nexus.tasks t WHERE t.deleted_at IS NULL AND t.status NOT IN ('Completed', 'Cancelled') AND EXISTS (SELECT 1 FROM tema_nexus.employees e WHERE e.employee_id = t.assigned_to AND NOT (e.deleted_at IS NULL AND e.account_status = 'Active'))
) x
UNION ALL
SELECT 14 AS no, 'completed_tasks_without_date' AS check_name, 'Completed tasks without a completion date' AS meaning, x.name AS record, x.id FROM (
    SELECT t.task_id::text AS id, t.task_number || ' ' || t.task_title AS name FROM tema_nexus.tasks t WHERE t.deleted_at IS NULL AND t.status = 'Completed' AND t.closed_at IS NULL AND t.actual_completion_date IS NULL
) x
ORDER BY no, record;
