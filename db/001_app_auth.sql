-- TEMA NEXUS – additive objects required by the API
-- ---------------------------------------------------------------
-- Safe to run on the existing tema_nexus schema: it only CREATEs new
-- objects (IF NOT EXISTS) and never alters or drops existing tables.
--
-- Why it is needed: tema_nexus.employees has no password column and there
-- is no session table, so the API cannot authenticate users without these.
--
-- Run once (as the schema owner):
--   psql "<connection>" -v ON_ERROR_STOP=1 -f db/001_app_auth.sql
-- ---------------------------------------------------------------

SET search_path = tema_nexus, public;

-- Login credentials, kept separate from the employee master record
CREATE TABLE IF NOT EXISTS tema_nexus.employee_credentials (
    employee_id          uuid        NOT NULL,
    password_hash        text        NOT NULL,
    password_changed_at  timestamptz NOT NULL DEFAULT now(),
    last_login_at        timestamptz NULL,
    failed_login_count   int4        NOT NULL DEFAULT 0,
    locked_until         timestamptz NULL,
    created_at           timestamptz NOT NULL DEFAULT now(),
    updated_at           timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT employee_credentials_pkey PRIMARY KEY (employee_id),
    CONSTRAINT employee_credentials_employee_id_fkey FOREIGN KEY (employee_id)
        REFERENCES tema_nexus.employees(employee_id) ON DELETE CASCADE
);

DROP TRIGGER IF EXISTS trg_employee_credentials_updated_at ON tema_nexus.employee_credentials;
CREATE TRIGGER trg_employee_credentials_updated_at BEFORE UPDATE ON tema_nexus.employee_credentials
    FOR EACH ROW EXECUTE FUNCTION tema_nexus.set_updated_at();

-- Rotating refresh tokens (only SHA-256 hashes are stored)
CREATE TABLE IF NOT EXISTS tema_nexus.refresh_tokens (
    token_id     uuid         NOT NULL DEFAULT gen_random_uuid(),
    employee_id  uuid         NOT NULL,
    token_hash   varchar(128) NOT NULL,
    expires_at   timestamptz  NOT NULL,
    revoked_at   timestamptz  NULL,
    replaced_by  uuid         NULL,
    created_ip   varchar(64)  NULL,
    created_at   timestamptz  NOT NULL DEFAULT now(),
    CONSTRAINT refresh_tokens_pkey PRIMARY KEY (token_id),
    CONSTRAINT refresh_tokens_token_hash_key UNIQUE (token_hash),
    CONSTRAINT refresh_tokens_employee_id_fkey FOREIGN KEY (employee_id)
        REFERENCES tema_nexus.employees(employee_id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS ix_refresh_tokens_employee ON tema_nexus.refresh_tokens (employee_id);

-- Issue numbers (issues.issue_number is NOT NULL and has no generator yet)
CREATE SEQUENCE IF NOT EXISTS tema_nexus.issue_number_seq START 1;

-- ---------------------------------------------------------------
-- OPTIONAL: role rows the API recognises. Skip this if your roles table
-- already has equivalents (see README "Role mapping").
-- INSERT INTO tema_nexus.roles (role_name, description, is_system_role) VALUES
--   ('Employee', 'Standard employee', true),
--   ('Team Lead', 'Leads a team', true),
--   ('Department Head', 'Heads a department', true),
--   ('Management', 'Organisation-wide visibility', true),
--   ('Admin', 'Admin / PMO', true)
-- ON CONFLICT (role_name) DO NOTHING;
