-- TEMA NEXUS – work logs, transfers, comments, reviewer, Scrum Master, reminders, calendar
-- ---------------------------------------------------------------
-- Additive and safe to re-run. It adds columns, tables, indexes, one trigger and one role
-- row. It never drops a table or column and never changes an existing value; the only rows
-- it updates are existing task_updates, whose NEW work_date column is filled in.
--
-- The previous version of the API keeps working after this script, so run it BEFORE
-- deploying the new code. Requires 001 and 007.
--
-- Run once with:  psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f db/008_work_management.sql
-- (or open it in DBeaver against the tema_nexus database and execute as a script, Alt+X)
-- ---------------------------------------------------------------

BEGIN;
SET LOCAL search_path = tema_nexus, public;

-- ── 1. Work logs: task_updates stays the only place hours are stored ───────────
ALTER TABLE tema_nexus.task_updates
    ADD COLUMN IF NOT EXISTS work_date        date         NULL,  -- day the work was done
    ADD COLUMN IF NOT EXISTS entry_type       varchar(20)  NOT NULL DEFAULT 'WorkLog',
    ADD COLUMN IF NOT EXISTS blockers         text         NULL,
    ADD COLUMN IF NOT EXISTS next_action      text         NULL,
    ADD COLUMN IF NOT EXISTS submission_id    uuid         NULL,  -- set when written through POST /submissions
    ADD COLUMN IF NOT EXISTS client_entry_id  uuid         NULL,  -- idempotency key from the client
    ADD COLUMN IF NOT EXISTS updated_at       timestamptz  NULL,  -- last correction
    ADD COLUMN IF NOT EXISTS updated_by       uuid         NULL,
    ADD COLUMN IF NOT EXISTS deleted_at       timestamptz  NULL,  -- voided entries are kept, not removed
    ADD COLUMN IF NOT EXISTS deleted_by       uuid         NULL;

UPDATE tema_nexus.task_updates SET work_date = created_at::date WHERE work_date IS NULL;

-- Writers that don't know the column (import script, older API version) still get a work date
CREATE OR REPLACE FUNCTION tema_nexus.set_task_update_work_date()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
BEGIN
    IF NEW.work_date IS NULL THEN
        NEW.work_date := COALESCE(NEW.created_at, now())::date;
    END IF;
    RETURN NEW;
END;
$function$;

DROP TRIGGER IF EXISTS trg_task_updates_work_date ON tema_nexus.task_updates;
CREATE TRIGGER trg_task_updates_work_date BEFORE INSERT ON tema_nexus.task_updates
    FOR EACH ROW EXECUTE FUNCTION tema_nexus.set_task_update_work_date();

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'task_updates_entry_type_check' AND connamespace = 'tema_nexus'::regnamespace) THEN
        ALTER TABLE tema_nexus.task_updates ADD CONSTRAINT task_updates_entry_type_check CHECK (entry_type IN ('WorkLog', 'System'));
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'task_updates_submission_id_fkey' AND connamespace = 'tema_nexus'::regnamespace) THEN
        ALTER TABLE tema_nexus.task_updates ADD CONSTRAINT task_updates_submission_id_fkey FOREIGN KEY (submission_id)
            REFERENCES tema_nexus.daily_submissions(submission_id) ON DELETE SET NULL;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'task_updates_updated_by_fkey' AND connamespace = 'tema_nexus'::regnamespace) THEN
        ALTER TABLE tema_nexus.task_updates ADD CONSTRAINT task_updates_updated_by_fkey FOREIGN KEY (updated_by)
            REFERENCES tema_nexus.employees(employee_id) ON DELETE SET NULL;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'task_updates_deleted_by_fkey' AND connamespace = 'tema_nexus'::regnamespace) THEN
        ALTER TABLE tema_nexus.task_updates ADD CONSTRAINT task_updates_deleted_by_fkey FOREIGN KEY (deleted_by)
            REFERENCES tema_nexus.employees(employee_id) ON DELETE SET NULL;
    END IF;
END $$;

CREATE UNIQUE INDEX IF NOT EXISTS ux_task_updates_client_entry ON tema_nexus.task_updates (employee_id, client_entry_id);
CREATE INDEX IF NOT EXISTS ix_task_updates_employee_date ON tema_nexus.task_updates (employee_id, work_date);
CREATE INDEX IF NOT EXISTS ix_task_updates_work_date ON tema_nexus.task_updates (work_date);
CREATE INDEX IF NOT EXISTS ix_task_updates_submission ON tema_nexus.task_updates (submission_id);

-- First time the day was submitted; later edits only move submitted_at
ALTER TABLE tema_nexus.daily_submissions
    ADD COLUMN IF NOT EXISTS first_submitted_at timestamptz NULL;

-- ── 2. Team transfers (the task keeps its task_id and task_number) ─────────────
CREATE TABLE IF NOT EXISTS tema_nexus.task_team_transfers (
    transfer_id       uuid         NOT NULL DEFAULT gen_random_uuid(),
    task_id           uuid         NOT NULL,
    from_team_id      uuid         NULL,
    to_team_id        uuid         NULL,
    from_employee_id  uuid         NULL,
    to_employee_id    uuid         NULL,
    reason            text         NOT NULL,
    transferred_by    uuid         NULL,
    transferred_at    timestamptz  NOT NULL DEFAULT now(),
    CONSTRAINT task_team_transfers_pkey PRIMARY KEY (transfer_id),
    CONSTRAINT task_team_transfers_task_id_fkey FOREIGN KEY (task_id) REFERENCES tema_nexus.tasks(task_id) ON DELETE CASCADE,
    CONSTRAINT task_team_transfers_from_team_id_fkey FOREIGN KEY (from_team_id) REFERENCES tema_nexus.teams(team_id) ON DELETE SET NULL,
    CONSTRAINT task_team_transfers_to_team_id_fkey FOREIGN KEY (to_team_id) REFERENCES tema_nexus.teams(team_id) ON DELETE SET NULL,
    CONSTRAINT task_team_transfers_from_employee_id_fkey FOREIGN KEY (from_employee_id) REFERENCES tema_nexus.employees(employee_id) ON DELETE SET NULL,
    CONSTRAINT task_team_transfers_to_employee_id_fkey FOREIGN KEY (to_employee_id) REFERENCES tema_nexus.employees(employee_id) ON DELETE SET NULL,
    CONSTRAINT task_team_transfers_transferred_by_fkey FOREIGN KEY (transferred_by) REFERENCES tema_nexus.employees(employee_id) ON DELETE SET NULL
);
CREATE INDEX IF NOT EXISTS ix_task_transfers_task ON tema_nexus.task_team_transfers (task_id, transferred_at);

-- ── 3. Dependencies: why it was raised, who acknowledged it and when ───────────
ALTER TABLE tema_nexus.task_dependencies
    ADD COLUMN IF NOT EXISTS reason           text         NULL,
    ADD COLUMN IF NOT EXISTS acknowledged_at  timestamptz  NULL,
    ADD COLUMN IF NOT EXISTS acknowledged_by  uuid         NULL;

-- ── 4. Optional reviewer who may verify and close a task besides its creator ───
ALTER TABLE tema_nexus.tasks
    ADD COLUMN IF NOT EXISTS reviewer_id uuid NULL;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'task_dependencies_acknowledged_by_fkey' AND connamespace = 'tema_nexus'::regnamespace) THEN
        ALTER TABLE tema_nexus.task_dependencies ADD CONSTRAINT task_dependencies_acknowledged_by_fkey FOREIGN KEY (acknowledged_by)
            REFERENCES tema_nexus.employees(employee_id) ON DELETE SET NULL;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'tasks_reviewer_id_fkey' AND connamespace = 'tema_nexus'::regnamespace) THEN
        ALTER TABLE tema_nexus.tasks ADD CONSTRAINT tasks_reviewer_id_fkey FOREIGN KEY (reviewer_id)
            REFERENCES tema_nexus.employees(employee_id) ON DELETE SET NULL;
    END IF;
END $$;

CREATE INDEX IF NOT EXISTS ix_tasks_created_by ON tema_nexus.tasks (created_by, status) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS ix_tasks_reviewer ON tema_nexus.tasks (reviewer_id, status) WHERE deleted_at IS NULL AND reviewer_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS ix_tasks_team_unassigned ON tema_nexus.tasks (team_id) WHERE deleted_at IS NULL AND assigned_to IS NULL;
CREATE INDEX IF NOT EXISTS ix_tasks_closed_at ON tema_nexus.tasks (closed_at) WHERE deleted_at IS NULL AND closed_at IS NOT NULL;

-- ── 5. Task comments, replies and mentions ─────────────────────────────────────
CREATE TABLE IF NOT EXISTS tema_nexus.task_comments (
    comment_id         uuid         NOT NULL DEFAULT gen_random_uuid(),
    task_id            uuid         NOT NULL,
    parent_comment_id  uuid         NULL,
    employee_id        uuid         NOT NULL,
    comment_text       text         NOT NULL,
    created_at         timestamptz  NOT NULL DEFAULT now(),
    edited_at          timestamptz  NULL,
    deleted_at         timestamptz  NULL,
    deleted_by         uuid         NULL,
    CONSTRAINT task_comments_pkey PRIMARY KEY (comment_id),
    CONSTRAINT task_comments_task_id_fkey FOREIGN KEY (task_id) REFERENCES tema_nexus.tasks(task_id) ON DELETE CASCADE,
    CONSTRAINT task_comments_parent_comment_id_fkey FOREIGN KEY (parent_comment_id) REFERENCES tema_nexus.task_comments(comment_id) ON DELETE CASCADE,
    CONSTRAINT task_comments_employee_id_fkey FOREIGN KEY (employee_id) REFERENCES tema_nexus.employees(employee_id) ON DELETE RESTRICT,
    CONSTRAINT task_comments_deleted_by_fkey FOREIGN KEY (deleted_by) REFERENCES tema_nexus.employees(employee_id) ON DELETE SET NULL,
    CONSTRAINT task_comments_text_check CHECK (btrim(comment_text) <> '')
);
CREATE INDEX IF NOT EXISTS ix_task_comments_task ON tema_nexus.task_comments (task_id, created_at);
CREATE INDEX IF NOT EXISTS ix_task_comments_parent ON tema_nexus.task_comments (parent_comment_id);

CREATE TABLE IF NOT EXISTS tema_nexus.task_comment_mentions (
    comment_id   uuid NOT NULL,
    employee_id  uuid NOT NULL,
    CONSTRAINT task_comment_mentions_pkey PRIMARY KEY (comment_id, employee_id),
    CONSTRAINT task_comment_mentions_comment_id_fkey FOREIGN KEY (comment_id) REFERENCES tema_nexus.task_comments(comment_id) ON DELETE CASCADE,
    CONSTRAINT task_comment_mentions_employee_id_fkey FOREIGN KEY (employee_id) REFERENCES tema_nexus.employees(employee_id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS ix_task_comment_mentions_employee ON tema_nexus.task_comment_mentions (employee_id);

-- ── 6. Scrum Master role and the teams each Scrum Master may see ───────────────
INSERT INTO tema_nexus.roles (role_name, description, is_system_role) VALUES
  ('Scrum Master', 'Views work, daily reporting, blockers and reports of the teams given to them; sends reminders', true)
ON CONFLICT (role_name) DO NOTHING;

CREATE TABLE IF NOT EXISTS tema_nexus.scrum_master_teams (
    employee_id  uuid         NOT NULL,
    team_id      uuid         NOT NULL,
    assigned_by  uuid         NULL,
    assigned_at  timestamptz  NOT NULL DEFAULT now(),
    CONSTRAINT scrum_master_teams_pkey PRIMARY KEY (employee_id, team_id),
    CONSTRAINT scrum_master_teams_employee_id_fkey FOREIGN KEY (employee_id) REFERENCES tema_nexus.employees(employee_id) ON DELETE CASCADE,
    CONSTRAINT scrum_master_teams_team_id_fkey FOREIGN KEY (team_id) REFERENCES tema_nexus.teams(team_id) ON DELETE CASCADE,
    CONSTRAINT scrum_master_teams_assigned_by_fkey FOREIGN KEY (assigned_by) REFERENCES tema_nexus.employees(employee_id) ON DELETE SET NULL
);
CREATE INDEX IF NOT EXISTS ix_scrum_master_teams_team ON tema_nexus.scrum_master_teams (team_id);

-- ── 7. Reminders: dedupe_key makes the same reminder impossible to send twice ──
CREATE TABLE IF NOT EXISTS tema_nexus.reminder_log (
    reminder_id    uuid          NOT NULL DEFAULT gen_random_uuid(),
    dedupe_key     varchar(300)  NOT NULL,
    reminder_type  varchar(40)   NOT NULL,
    recipient_id   uuid          NOT NULL,
    entity_type    varchar(60)   NULL,
    entity_id      uuid          NULL,
    reminder_date  date          NOT NULL,
    message        text          NULL,
    sent_by        uuid          NULL,   -- NULL = sent by the scheduled job
    sent_at        timestamptz   NOT NULL DEFAULT now(),
    CONSTRAINT reminder_log_pkey PRIMARY KEY (reminder_id),
    CONSTRAINT reminder_log_dedupe_key_key UNIQUE (dedupe_key),
    CONSTRAINT reminder_log_recipient_id_fkey FOREIGN KEY (recipient_id) REFERENCES tema_nexus.employees(employee_id) ON DELETE CASCADE,
    CONSTRAINT reminder_log_sent_by_fkey FOREIGN KEY (sent_by) REFERENCES tema_nexus.employees(employee_id) ON DELETE SET NULL
);
CREATE INDEX IF NOT EXISTS ix_reminder_log_sent ON tema_nexus.reminder_log (sent_at DESC);
CREATE INDEX IF NOT EXISTS ix_reminder_log_recipient ON tema_nexus.reminder_log (recipient_id, sent_at DESC);

-- ── 8. Work calendar: company holidays and approved leave ──────────────────────
--    Weekly days off are a setting (calendar.weeklyOffDays, default Saturday and Sunday).
CREATE TABLE IF NOT EXISTS tema_nexus.work_calendar (
    calendar_id  uuid          NOT NULL DEFAULT gen_random_uuid(),
    entry_type   varchar(20)   NOT NULL,
    employee_id  uuid          NULL,    -- NULL for a company holiday
    date_from    date          NOT NULL,
    date_to      date          NOT NULL,
    title        varchar(200)  NOT NULL,
    created_by   uuid          NULL,
    created_at   timestamptz   NOT NULL DEFAULT now(),
    CONSTRAINT work_calendar_pkey PRIMARY KEY (calendar_id),
    CONSTRAINT work_calendar_employee_id_fkey FOREIGN KEY (employee_id) REFERENCES tema_nexus.employees(employee_id) ON DELETE CASCADE,
    CONSTRAINT work_calendar_created_by_fkey FOREIGN KEY (created_by) REFERENCES tema_nexus.employees(employee_id) ON DELETE SET NULL,
    CONSTRAINT work_calendar_type_check CHECK ((entry_type = 'Holiday' AND employee_id IS NULL) OR (entry_type = 'Leave' AND employee_id IS NOT NULL)),
    CONSTRAINT work_calendar_dates_check CHECK (date_to >= date_from)
);
CREATE INDEX IF NOT EXISTS ix_work_calendar_dates ON tema_nexus.work_calendar (date_from, date_to);
CREATE INDEX IF NOT EXISTS ix_work_calendar_employee ON tema_nexus.work_calendar (employee_id);

COMMIT;
