-- TEMA NEXUS – "Daily Work Reporting Required" per employee
-- ---------------------------------------------------------------
-- Additive and safe to re-run. Adds one empty column. No existing row is changed or removed.
--
--   employees.daily_reporting_required
--     NULL   (everybody at first) the role decides: required for Employee, Scrum Master, Team Lead
--            and Department Head; optional for Management, Administrator and SuperAdmin
--     true   this person must submit the daily work report, whatever the role
--     false  this person does not have to
--
-- Earlier versions of the API ignore the column and keep working, so run this BEFORE deploying the
-- new code. The new code also needs 010; `npm run db:check` shows what is missing.
--
-- Run once with:  psql "<connection>" -v ON_ERROR_STOP=1 -f db/011_daily_reporting_required.sql
-- (or in DBeaver: execute as a script, Alt+X)
-- ---------------------------------------------------------------

BEGIN;

ALTER TABLE tema_nexus.employees
    ADD COLUMN IF NOT EXISTS daily_reporting_required boolean;

COMMENT ON COLUMN tema_nexus.employees.daily_reporting_required IS
    'Must submit the daily work report. NULL = by role: optional for Management, Administrator and SuperAdmin, required for everybody else.';

COMMIT;
