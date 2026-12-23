-- TEMA NEXUS – task planning (additive, safe to re-run)
-- ---------------------------------------------------------------
-- Adds one new table for the planning details the review asked for. It never alters
-- or drops existing tables.
--
--   estimated_hours          total effort expected for the task
--   remaining_hours          effort still left, as last reported by the assignee
--   expected_completion_date when the assignee now expects to finish (separate from the
--                            committed tasks.due_date)
--   next_action              the next planned activity on the task
--
-- Used by: estimated remaining effort per employee (team dashboard, /reports/workload),
-- expected completion dates and next activities in daily work updates, and task details.
--
-- Run once with:  psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f db/007_task_planning.sql
-- ---------------------------------------------------------------

SET search_path = tema_nexus, public;

CREATE TABLE IF NOT EXISTS tema_nexus.task_planning (
    task_id                  uuid          NOT NULL,
    estimated_hours          numeric(8,2)  NULL,
    remaining_hours          numeric(8,2)  NULL,
    expected_completion_date date          NULL,
    next_action              text          NULL,
    updated_by               uuid          NULL,
    created_at               timestamptz   NOT NULL DEFAULT now(),
    updated_at               timestamptz   NOT NULL DEFAULT now(),
    CONSTRAINT task_planning_pkey PRIMARY KEY (task_id),
    CONSTRAINT task_planning_task_id_fkey FOREIGN KEY (task_id)
        REFERENCES tema_nexus.tasks(task_id) ON DELETE CASCADE,
    CONSTRAINT task_planning_updated_by_fkey FOREIGN KEY (updated_by)
        REFERENCES tema_nexus.employees(employee_id) ON DELETE SET NULL,
    CONSTRAINT task_planning_estimated_hours_check CHECK (estimated_hours IS NULL OR estimated_hours >= 0),
    CONSTRAINT task_planning_remaining_hours_check CHECK (remaining_hours IS NULL OR remaining_hours >= 0)
);

CREATE INDEX IF NOT EXISTS ix_task_planning_expected ON tema_nexus.task_planning (expected_completion_date);

DROP TRIGGER IF EXISTS trg_task_planning_updated_at ON tema_nexus.task_planning;
CREATE TRIGGER trg_task_planning_updated_at BEFORE UPDATE ON tema_nexus.task_planning
    FOR EACH ROW EXECUTE FUNCTION tema_nexus.set_updated_at();
