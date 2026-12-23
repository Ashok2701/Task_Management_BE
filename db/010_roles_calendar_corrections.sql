-- TEMA NEXUS – primary role and reminder exemptions
-- ---------------------------------------------------------------
-- Additive and safe to re-run. Adds one column and one index, and allows one more kind of calendar
-- entry. No existing row is changed or removed.
--
--   1. employee_roles.is_primary   which of an employee's roles is the primary one. False everywhere
--      at first; the API then treats the highest role as primary until somebody changes the roles.
--   2. work_calendar accepts entry_type 'Exemption': no daily submission is expected from this
--      employee on these days, and no reminder is sent.
--
-- The previous version of the API keeps working after this script, so run it BEFORE deploying the
-- new code. Requires 008.
--
-- Run once with:  psql "<connection>" -v ON_ERROR_STOP=1 -f db/010_roles_calendar_corrections.sql
-- (or in DBeaver: execute as a script, Alt+X)
-- ---------------------------------------------------------------

BEGIN;
SET LOCAL search_path = tema_nexus, public;

ALTER TABLE tema_nexus.employee_roles
    ADD COLUMN IF NOT EXISTS is_primary boolean NOT NULL DEFAULT false;
CREATE UNIQUE INDEX IF NOT EXISTS ux_employee_roles_primary ON tema_nexus.employee_roles (employee_id) WHERE is_primary;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'work_calendar_type_check' AND conrelid = 'tema_nexus.work_calendar'::regclass
                      AND pg_get_constraintdef(oid) LIKE '%Exemption%') THEN
        ALTER TABLE tema_nexus.work_calendar DROP CONSTRAINT IF EXISTS work_calendar_type_check;
        ALTER TABLE tema_nexus.work_calendar ADD CONSTRAINT work_calendar_type_check
            CHECK ((entry_type = 'Holiday' AND employee_id IS NULL) OR (entry_type IN ('Leave', 'Exemption') AND employee_id IS NOT NULL));
    END IF;
END $$;

COMMIT;
