-- =====================================================================
-- Reference copy of the production tema_nexus DDL (DBeaver export, 2026-12-09)
-- Re-ordered only so it applies cleanly to an EMPTY database (functions first,
-- vw_task_dashboard before vw_management_dashboard_summary).
-- Used by the automated tests and for local development databases.
-- DO NOT run this against the shared/production database.
-- =====================================================================
CREATE EXTENSION IF NOT EXISTS pgcrypto;
-- DROP SCHEMA tema_nexus;

CREATE SCHEMA tema_nexus;
SET search_path = tema_nexus, public;
-- DROP FUNCTION tema_nexus.notify_dependency_assignment();

CREATE OR REPLACE FUNCTION tema_nexus.notify_dependency_assignment()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
DECLARE
    v_team_lead UUID;
    v_task_number TEXT;
BEGIN
    SELECT team_lead_employee_id INTO v_team_lead
      FROM teams WHERE team_id = NEW.dependency_team_id;
    SELECT task_number INTO v_task_number
      FROM tasks WHERE task_id = NEW.main_task_id;

    IF NEW.allocated_employee_id IS NOT NULL THEN
        INSERT INTO notifications(employee_id, title, message, related_entity_type, related_entity_id)
        VALUES (NEW.allocated_employee_id, 'New task dependency assigned',
                'You have been assigned a dependency for task ' || COALESCE(v_task_number, NEW.main_task_id::TEXT),
                'task_dependency', NEW.dependency_id);
    END IF;

    IF v_team_lead IS NOT NULL AND v_team_lead IS DISTINCT FROM NEW.allocated_employee_id THEN
        INSERT INTO notifications(employee_id, title, message, related_entity_type, related_entity_id)
        VALUES (v_team_lead, 'Team dependency assigned',
                'A dependency for task ' || COALESCE(v_task_number, NEW.main_task_id::TEXT) || ' was assigned to your team.',
                'task_dependency', NEW.dependency_id);
    END IF;

    RETURN NEW;
END;
$function$
;

-- DROP FUNCTION tema_nexus.record_initial_task_status();

CREATE OR REPLACE FUNCTION tema_nexus.record_initial_task_status()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
BEGIN
    INSERT INTO task_status_history(task_id, previous_status, new_status, changed_by, change_reason)
    VALUES (NEW.task_id, NULL, NEW.status, NEW.created_by, 'Task created');
    RETURN NEW;
END;
$function$
;

-- DROP FUNCTION tema_nexus.record_task_status_change();

CREATE OR REPLACE FUNCTION tema_nexus.record_task_status_change()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
BEGIN
    IF OLD.status IS DISTINCT FROM NEW.status THEN
        INSERT INTO task_status_history(task_id, previous_status, new_status, changed_by, change_reason)
        VALUES (NEW.task_id, OLD.status, NEW.status,
                COALESCE(
                  NULLIF(current_setting('tema_nexus.actor_employee_id', TRUE), '')::UUID,
                  NEW.closed_by, NEW.assigned_by, NEW.created_by
                ),
                'Status changed through task record update');
    END IF;
    RETURN NEW;
END;
$function$
;

-- DROP FUNCTION tema_nexus.set_updated_at();

CREATE OR REPLACE FUNCTION tema_nexus.set_updated_at()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
BEGIN
    NEW.updated_at := NOW();
    RETURN NEW;
END;
$function$
;




-- DROP TYPE tema_nexus.account_status;

CREATE TYPE tema_nexus.account_status AS ENUM (
	'Active',
	'Inactive',
	'Suspended');

-- DROP TYPE tema_nexus.dependency_status;

CREATE TYPE tema_nexus.dependency_status AS ENUM (
	'Assigned',
	'Acknowledged',
	'In Progress',
	'Blocked',
	'Completed',
	'Cancelled');

-- DROP TYPE tema_nexus.issue_status;

CREATE TYPE tema_nexus.issue_status AS ENUM (
	'Open',
	'In Progress',
	'Blocked',
	'Resolved',
	'Closed',
	'Cancelled');

-- DROP TYPE tema_nexus.notification_status;

CREATE TYPE tema_nexus.notification_status AS ENUM (
	'Unread',
	'Read',
	'Archived');

-- DROP TYPE tema_nexus.processing_status;

CREATE TYPE tema_nexus.processing_status AS ENUM (
	'Received',
	'Pending Review',
	'Draft Created',
	'Awaiting Confirmation',
	'Confirmed',
	'Linked',
	'Ignored',
	'Failed',
	'Duplicate');

-- DROP TYPE tema_nexus.task_category;

CREATE TYPE tema_nexus.task_category AS ENUM (
	'Development',
	'Bug Fix',
	'Support',
	'Research',
	'Testing',
	'Deployment',
	'Documentation',
	'Meeting',
	'Other');

-- DROP TYPE tema_nexus.task_priority;

CREATE TYPE tema_nexus.task_priority AS ENUM (
	'Low',
	'Medium',
	'High',
	'Critical');

-- DROP TYPE tema_nexus.task_status;

CREATE TYPE tema_nexus.task_status AS ENUM (
	'Draft',
	'New',
	'Assigned',
	'In Progress',
	'On Hold',
	'Blocked',
	'Ready for Testing',
	'Testing',
	'Reopened',
	'Completed',
	'Cancelled');

-- DROP TYPE tema_nexus.work_source;

CREATE TYPE tema_nexus.work_source AS ENUM (
	'Manual',
	'Email',
	'WhatsApp',
	'Call',
	'Meeting',
	'Import');

-- DROP SEQUENCE tema_nexus.task_number_seq;

CREATE SEQUENCE tema_nexus.task_number_seq
	INCREMENT BY 1
	MINVALUE 1
	MAXVALUE 9223372036854775807
	START 1
	CACHE 1
	NO CYCLE;-- tema_nexus.clients definition

-- Drop table

-- DROP TABLE tema_nexus.clients;

CREATE TABLE tema_nexus.clients (
	client_id uuid DEFAULT gen_random_uuid() NOT NULL,
	client_code varchar(50) NULL,
	client_name varchar(200) NOT NULL,
	primary_contact_name varchar(200) NULL,
	email varchar(320) NULL,
	phone varchar(40) NULL,
	address text NULL,
	notes text NULL,
	is_active bool DEFAULT true NOT NULL,
	created_at timestamptz DEFAULT now() NOT NULL,
	updated_at timestamptz DEFAULT now() NOT NULL,
	deleted_at timestamptz NULL,
	CONSTRAINT clients_client_code_key UNIQUE (client_code),
	CONSTRAINT clients_pkey PRIMARY KEY (client_id)
);

-- Table Triggers

create trigger trg_clients_updated_at before
update
    on
    tema_nexus.clients for each row execute function tema_nexus.set_updated_at();


-- tema_nexus.departments definition

-- Drop table

-- DROP TABLE tema_nexus.departments;

CREATE TABLE tema_nexus.departments (
	department_id uuid DEFAULT gen_random_uuid() NOT NULL,
	department_name varchar(150) NOT NULL,
	description text NULL,
	is_active bool DEFAULT true NOT NULL,
	created_at timestamptz DEFAULT now() NOT NULL,
	updated_at timestamptz DEFAULT now() NOT NULL,
	CONSTRAINT departments_department_name_key UNIQUE (department_name),
	CONSTRAINT departments_pkey PRIMARY KEY (department_id)
);

-- Table Triggers

create trigger trg_departments_updated_at before
update
    on
    tema_nexus.departments for each row execute function tema_nexus.set_updated_at();


-- tema_nexus.integration_events definition

-- Drop table

-- DROP TABLE tema_nexus.integration_events;

CREATE TABLE tema_nexus.integration_events (
	integration_event_id uuid DEFAULT gen_random_uuid() NOT NULL,
	source_type tema_nexus.work_source NOT NULL,
	external_event_id varchar(500) NULL,
	event_type varchar(120) NOT NULL,
	payload jsonb NOT NULL,
	processing_status tema_nexus.processing_status DEFAULT 'Received'::tema_nexus.processing_status NOT NULL,
	error_message text NULL,
	received_at timestamptz DEFAULT now() NOT NULL,
	processed_at timestamptz NULL,
	created_at timestamptz DEFAULT now() NOT NULL,
	CONSTRAINT integration_events_pkey PRIMARY KEY (integration_event_id),
	CONSTRAINT integration_events_source_type_external_event_id_key UNIQUE (source_type, external_event_id)
);
CREATE INDEX ix_integration_events_status_date ON tema_nexus.integration_events USING btree (processing_status, received_at DESC);


-- tema_nexus.roles definition

-- Drop table

-- DROP TABLE tema_nexus.roles;

CREATE TABLE tema_nexus.roles (
	role_id uuid DEFAULT gen_random_uuid() NOT NULL,
	role_name varchar(100) NOT NULL,
	description text NULL,
	is_system_role bool DEFAULT false NOT NULL,
	created_at timestamptz DEFAULT now() NOT NULL,
	CONSTRAINT roles_pkey PRIMARY KEY (role_id),
	CONSTRAINT roles_role_name_key UNIQUE (role_name)
);


-- tema_nexus.application_settings definition

-- Drop table

-- DROP TABLE tema_nexus.application_settings;

CREATE TABLE tema_nexus.application_settings (
	setting_id uuid DEFAULT gen_random_uuid() NOT NULL,
	setting_key varchar(150) NOT NULL,
	setting_value jsonb NOT NULL,
	description text NULL,
	is_secret bool DEFAULT false NOT NULL,
	updated_by uuid NULL,
	created_at timestamptz DEFAULT now() NOT NULL,
	updated_at timestamptz DEFAULT now() NOT NULL,
	CONSTRAINT application_settings_pkey PRIMARY KEY (setting_id),
	CONSTRAINT application_settings_setting_key_key UNIQUE (setting_key)
);

-- Table Triggers

create trigger trg_application_settings_updated_at before
update
    on
    tema_nexus.application_settings for each row execute function tema_nexus.set_updated_at();


-- tema_nexus.audit_logs definition

-- Drop table

-- DROP TABLE tema_nexus.audit_logs;

CREATE TABLE tema_nexus.audit_logs (
	audit_log_id uuid DEFAULT gen_random_uuid() NOT NULL,
	actor_employee_id uuid NULL,
	"action" varchar(100) NOT NULL,
	entity_type varchar(100) NOT NULL,
	entity_id uuid NULL,
	old_values jsonb NULL,
	new_values jsonb NULL,
	ip_address inet NULL,
	user_agent text NULL,
	occurred_at timestamptz DEFAULT now() NOT NULL,
	CONSTRAINT audit_logs_pkey PRIMARY KEY (audit_log_id)
);
CREATE INDEX ix_audit_entity_time ON tema_nexus.audit_logs USING btree (entity_type, entity_id, occurred_at DESC);


-- tema_nexus.calls definition

-- Drop table

-- DROP TABLE tema_nexus.calls;

CREATE TABLE tema_nexus.calls (
	call_id uuid DEFAULT gen_random_uuid() NOT NULL,
	client_id uuid NULL,
	project_id uuid NULL,
	task_id uuid NULL,
	subject varchar(300) NOT NULL,
	call_direction varchar(20) NULL,
	contact_name varchar(200) NULL,
	call_started_at timestamptz NULL,
	duration_seconds int4 NULL,
	notes text NULL,
	created_by uuid NULL,
	created_at timestamptz DEFAULT now() NOT NULL,
	CONSTRAINT calls_call_direction_check CHECK (((call_direction)::text = ANY ((ARRAY['Inbound'::character varying, 'Outbound'::character varying])::text[]))),
	CONSTRAINT calls_duration_seconds_check CHECK (((duration_seconds IS NULL) OR (duration_seconds >= 0))),
	CONSTRAINT calls_pkey PRIMARY KEY (call_id)
);


-- tema_nexus.daily_submissions definition

-- Drop table

-- DROP TABLE tema_nexus.daily_submissions;

CREATE TABLE tema_nexus.daily_submissions (
	submission_id uuid DEFAULT gen_random_uuid() NOT NULL,
	employee_id uuid NOT NULL,
	submission_date date DEFAULT CURRENT_DATE NOT NULL,
	completed_work text NULL,
	work_in_progress text NULL,
	new_tasks text NULL,
	blockers text NULL,
	dependencies text NULL,
	plan_for_tomorrow text NULL,
	submitted_at timestamptz DEFAULT now() NOT NULL,
	updated_at timestamptz DEFAULT now() NOT NULL,
	CONSTRAINT daily_submissions_employee_id_submission_date_key UNIQUE (employee_id, submission_date),
	CONSTRAINT daily_submissions_pkey PRIMARY KEY (submission_id)
);
CREATE INDEX ix_daily_submissions_date ON tema_nexus.daily_submissions USING btree (submission_date, employee_id);

-- Table Triggers

create trigger trg_daily_submissions_updated_at before
update
    on
    tema_nexus.daily_submissions for each row execute function tema_nexus.set_updated_at();


-- tema_nexus.employee_roles definition

-- Drop table

-- DROP TABLE tema_nexus.employee_roles;

CREATE TABLE tema_nexus.employee_roles (
	employee_role_id uuid DEFAULT gen_random_uuid() NOT NULL,
	employee_id uuid NOT NULL,
	role_id uuid NOT NULL,
	assigned_by uuid NULL,
	assigned_at timestamptz DEFAULT now() NOT NULL,
	CONSTRAINT employee_roles_employee_id_role_id_key UNIQUE (employee_id, role_id),
	CONSTRAINT employee_roles_pkey PRIMARY KEY (employee_role_id)
);


-- tema_nexus.employees definition

-- Drop table

-- DROP TABLE tema_nexus.employees;

CREATE TABLE tema_nexus.employees (
	employee_id uuid DEFAULT gen_random_uuid() NOT NULL,
	employee_code varchar(40) NULL,
	employee_name varchar(200) NOT NULL,
	email varchar(320) NOT NULL,
	department_id uuid NULL,
	team_id uuid NULL,
	reporting_manager_id uuid NULL,
	account_status tema_nexus.account_status DEFAULT 'Active'::tema_nexus.account_status NOT NULL,
	created_at timestamptz DEFAULT now() NOT NULL,
	updated_at timestamptz DEFAULT now() NOT NULL,
	deleted_at timestamptz NULL,
	CONSTRAINT employees_email_key UNIQUE (email),
	CONSTRAINT employees_employee_code_key UNIQUE (employee_code),
	CONSTRAINT employees_pkey PRIMARY KEY (employee_id)
);
CREATE INDEX ix_employees_manager ON tema_nexus.employees USING btree (reporting_manager_id);
CREATE INDEX ix_employees_team_status ON tema_nexus.employees USING btree (team_id, account_status) WHERE (deleted_at IS NULL);

-- Table Triggers

create trigger trg_employees_updated_at before
update
    on
    tema_nexus.employees for each row execute function tema_nexus.set_updated_at();


-- tema_nexus.excel_task_import_staging definition

-- Drop table

-- DROP TABLE tema_nexus.excel_task_import_staging;

CREATE TABLE tema_nexus.excel_task_import_staging (
	staging_id uuid DEFAULT gen_random_uuid() NOT NULL,
	import_batch_id uuid DEFAULT gen_random_uuid() NOT NULL,
	source_row_number int4 NULL,
	legacy_date text NULL,
	legacy_month text NULL,
	legacy_month_year text NULL,
	legacy_client_name text NULL,
	legacy_client_project text NULL,
	legacy_task text NULL,
	legacy_task_category text NULL,
	legacy_owner text NULL,
	legacy_team text NULL,
	legacy_dependency text NULL,
	legacy_blocked text NULL,
	legacy_notes text NULL,
	legacy_task_description text NULL,
	legacy_eta text NULL,
	legacy_status text NULL,
	legacy_priority text NULL,
	legacy_percentage_done text NULL,
	legacy_visible text NULL,
	legacy_constant text NULL,
	legacy_reason text NULL,
	raw_payload jsonb NULL,
	import_status varchar(30) DEFAULT 'Pending'::character varying NOT NULL,
	validation_errors text NULL,
	imported_task_id uuid NULL,
	imported_at timestamptz NULL,
	created_at timestamptz DEFAULT now() NOT NULL,
	CONSTRAINT excel_task_import_staging_import_status_check CHECK (((import_status)::text = ANY ((ARRAY['Pending'::character varying, 'Validated'::character varying, 'Imported'::character varying, 'Rejected'::character varying])::text[]))),
	CONSTRAINT excel_task_import_staging_pkey PRIMARY KEY (staging_id)
);
CREATE INDEX ix_staging_batch_status ON tema_nexus.excel_task_import_staging USING btree (import_batch_id, import_status);


-- tema_nexus.incoming_emails definition

-- Drop table

-- DROP TABLE tema_nexus.incoming_emails;

CREATE TABLE tema_nexus.incoming_emails (
	incoming_email_id uuid DEFAULT gen_random_uuid() NOT NULL,
	source_type varchar(20) DEFAULT 'Email'::character varying NOT NULL,
	external_message_id varchar(500) NOT NULL,
	sender varchar(500) NULL,
	recipient varchar(500) NULL,
	subject text NULL,
	message_content text NULL,
	received_at timestamptz NOT NULL,
	client_id uuid NULL,
	processing_status tema_nexus.processing_status DEFAULT 'Received'::tema_nexus.processing_status NOT NULL,
	linked_task_id uuid NULL,
	duplicate_of uuid NULL,
	draft_payload jsonb NULL,
	confirmed_by uuid NULL,
	confirmed_at timestamptz NULL,
	created_at timestamptz DEFAULT now() NOT NULL,
	CONSTRAINT incoming_emails_external_message_id_key UNIQUE (external_message_id),
	CONSTRAINT incoming_emails_pkey PRIMARY KEY (incoming_email_id),
	CONSTRAINT incoming_emails_source_type_check CHECK (((source_type)::text = 'Email'::text))
);
CREATE INDEX ix_incoming_emails_status_date ON tema_nexus.incoming_emails USING btree (processing_status, received_at DESC);


-- tema_nexus.incoming_whatsapp_messages definition

-- Drop table

-- DROP TABLE tema_nexus.incoming_whatsapp_messages;

CREATE TABLE tema_nexus.incoming_whatsapp_messages (
	incoming_whatsapp_id uuid DEFAULT gen_random_uuid() NOT NULL,
	source_type varchar(20) DEFAULT 'WhatsApp'::character varying NOT NULL,
	external_message_id varchar(500) NOT NULL,
	sender varchar(500) NULL,
	recipient varchar(500) NULL,
	message_content text NOT NULL,
	received_at timestamptz NOT NULL,
	client_id uuid NULL,
	processing_status tema_nexus.processing_status DEFAULT 'Received'::tema_nexus.processing_status NOT NULL,
	linked_task_id uuid NULL,
	duplicate_of uuid NULL,
	draft_payload jsonb NULL,
	confirmed_by uuid NULL,
	confirmed_at timestamptz NULL,
	created_at timestamptz DEFAULT now() NOT NULL,
	CONSTRAINT incoming_whatsapp_messages_external_message_id_key UNIQUE (external_message_id),
	CONSTRAINT incoming_whatsapp_messages_pkey PRIMARY KEY (incoming_whatsapp_id),
	CONSTRAINT incoming_whatsapp_messages_source_type_check CHECK (((source_type)::text = 'WhatsApp'::text))
);
CREATE INDEX ix_incoming_whatsapp_status_date ON tema_nexus.incoming_whatsapp_messages USING btree (processing_status, received_at DESC);


-- tema_nexus.issue_updates definition

-- Drop table

-- DROP TABLE tema_nexus.issue_updates;

CREATE TABLE tema_nexus.issue_updates (
	issue_update_id uuid DEFAULT gen_random_uuid() NOT NULL,
	issue_id uuid NOT NULL,
	employee_id uuid NULL,
	update_text text NOT NULL,
	old_status tema_nexus.issue_status NULL,
	new_status tema_nexus.issue_status NULL,
	created_at timestamptz DEFAULT now() NOT NULL,
	CONSTRAINT issue_updates_pkey PRIMARY KEY (issue_update_id)
);


-- tema_nexus.issues definition

-- Drop table

-- DROP TABLE tema_nexus.issues;

CREATE TABLE tema_nexus.issues (
	issue_id uuid DEFAULT gen_random_uuid() NOT NULL,
	issue_number varchar(30) NOT NULL,
	task_id uuid NULL,
	client_id uuid NULL,
	project_id uuid NULL,
	title varchar(300) NOT NULL,
	description text NULL,
	status tema_nexus.issue_status DEFAULT 'Open'::tema_nexus.issue_status NOT NULL,
	priority tema_nexus.task_priority DEFAULT 'Medium'::tema_nexus.task_priority NOT NULL,
	reported_by uuid NULL,
	assigned_to uuid NULL,
	due_date date NULL,
	resolved_at timestamptz NULL,
	created_at timestamptz DEFAULT now() NOT NULL,
	updated_at timestamptz DEFAULT now() NOT NULL,
	CONSTRAINT issues_issue_number_key UNIQUE (issue_number),
	CONSTRAINT issues_pkey PRIMARY KEY (issue_id)
);
CREATE INDEX ix_issues_status_priority ON tema_nexus.issues USING btree (status, priority);

-- Table Triggers

create trigger trg_issues_updated_at before
update
    on
    tema_nexus.issues for each row execute function tema_nexus.set_updated_at();


-- tema_nexus.meeting_action_items definition

-- Drop table

-- DROP TABLE tema_nexus.meeting_action_items;

CREATE TABLE tema_nexus.meeting_action_items (
	action_item_id uuid DEFAULT gen_random_uuid() NOT NULL,
	meeting_id uuid NOT NULL,
	task_id uuid NULL,
	action_description text NOT NULL,
	assigned_to uuid NULL,
	due_date date NULL,
	completed_at timestamptz NULL,
	created_at timestamptz DEFAULT now() NOT NULL,
	CONSTRAINT meeting_action_items_pkey PRIMARY KEY (action_item_id)
);


-- tema_nexus.meeting_minutes definition

-- Drop table

-- DROP TABLE tema_nexus.meeting_minutes;

CREATE TABLE tema_nexus.meeting_minutes (
	minutes_id uuid DEFAULT gen_random_uuid() NOT NULL,
	meeting_id uuid NOT NULL,
	minutes_text text NOT NULL,
	recorded_by uuid NULL,
	recorded_at timestamptz DEFAULT now() NOT NULL,
	CONSTRAINT meeting_minutes_meeting_id_key UNIQUE (meeting_id),
	CONSTRAINT meeting_minutes_pkey PRIMARY KEY (minutes_id)
);


-- tema_nexus.meeting_participants definition

-- Drop table

-- DROP TABLE tema_nexus.meeting_participants;

CREATE TABLE tema_nexus.meeting_participants (
	meeting_participant_id uuid DEFAULT gen_random_uuid() NOT NULL,
	meeting_id uuid NOT NULL,
	employee_id uuid NOT NULL,
	attendance_status varchar(20) DEFAULT 'Invited'::character varying NOT NULL,
	CONSTRAINT meeting_participants_attendance_status_check CHECK (((attendance_status)::text = ANY ((ARRAY['Invited'::character varying, 'Accepted'::character varying, 'Declined'::character varying, 'Attended'::character varying, 'Absent'::character varying])::text[]))),
	CONSTRAINT meeting_participants_meeting_id_employee_id_key UNIQUE (meeting_id, employee_id),
	CONSTRAINT meeting_participants_pkey PRIMARY KEY (meeting_participant_id)
);


-- tema_nexus.meetings definition

-- Drop table

-- DROP TABLE tema_nexus.meetings;

CREATE TABLE tema_nexus.meetings (
	meeting_id uuid DEFAULT gen_random_uuid() NOT NULL,
	client_id uuid NULL,
	project_id uuid NULL,
	subject varchar(300) NOT NULL,
	agenda text NULL,
	meeting_location text NULL,
	meeting_url text NULL,
	starts_at timestamptz NOT NULL,
	ends_at timestamptz NULL,
	organizer_id uuid NULL,
	created_at timestamptz DEFAULT now() NOT NULL,
	updated_at timestamptz DEFAULT now() NOT NULL,
	CONSTRAINT meetings_check CHECK (((ends_at IS NULL) OR (ends_at >= starts_at))),
	CONSTRAINT meetings_pkey PRIMARY KEY (meeting_id)
);

-- Table Triggers

create trigger trg_meetings_updated_at before
update
    on
    tema_nexus.meetings for each row execute function tema_nexus.set_updated_at();


-- tema_nexus.notification_preferences definition

-- Drop table

-- DROP TABLE tema_nexus.notification_preferences;

CREATE TABLE tema_nexus.notification_preferences (
	preference_id uuid DEFAULT gen_random_uuid() NOT NULL,
	employee_id uuid NOT NULL,
	event_key varchar(100) NOT NULL,
	in_app_enabled bool DEFAULT true NOT NULL,
	email_enabled bool DEFAULT false NOT NULL,
	whatsapp_enabled bool DEFAULT false NOT NULL,
	updated_at timestamptz DEFAULT now() NOT NULL,
	CONSTRAINT notification_preferences_employee_id_event_key_key UNIQUE (employee_id, event_key),
	CONSTRAINT notification_preferences_pkey PRIMARY KEY (preference_id)
);

-- Table Triggers

create trigger trg_notification_preferences_updated_at before
update
    on
    tema_nexus.notification_preferences for each row execute function tema_nexus.set_updated_at();


-- tema_nexus.notifications definition

-- Drop table

-- DROP TABLE tema_nexus.notifications;

CREATE TABLE tema_nexus.notifications (
	notification_id uuid DEFAULT gen_random_uuid() NOT NULL,
	employee_id uuid NOT NULL,
	title varchar(250) NOT NULL,
	message text NOT NULL,
	related_entity_type varchar(60) NULL,
	related_entity_id uuid NULL,
	status tema_nexus.notification_status DEFAULT 'Unread'::tema_nexus.notification_status NOT NULL,
	created_at timestamptz DEFAULT now() NOT NULL,
	read_at timestamptz NULL,
	CONSTRAINT notifications_pkey PRIMARY KEY (notification_id)
);
CREATE INDEX ix_notifications_employee_status ON tema_nexus.notifications USING btree (employee_id, status, created_at DESC);


-- tema_nexus.project_milestones definition

-- Drop table

-- DROP TABLE tema_nexus.project_milestones;

CREATE TABLE tema_nexus.project_milestones (
	milestone_id uuid DEFAULT gen_random_uuid() NOT NULL,
	project_id uuid NOT NULL,
	milestone_name varchar(200) NOT NULL,
	description text NULL,
	due_date date NULL,
	completed_at timestamptz NULL,
	milestone_status varchar(30) DEFAULT 'Pending'::character varying NOT NULL,
	created_by uuid NULL,
	created_at timestamptz DEFAULT now() NOT NULL,
	updated_at timestamptz DEFAULT now() NOT NULL,
	CONSTRAINT project_milestones_milestone_status_check CHECK (((milestone_status)::text = ANY ((ARRAY['Pending'::character varying, 'In Progress'::character varying, 'Completed'::character varying, 'Delayed'::character varying, 'Cancelled'::character varying])::text[]))),
	CONSTRAINT project_milestones_pkey PRIMARY KEY (milestone_id)
);

-- Table Triggers

create trigger trg_project_milestones_updated_at before
update
    on
    tema_nexus.project_milestones for each row execute function tema_nexus.set_updated_at();


-- tema_nexus.projects definition

-- Drop table

-- DROP TABLE tema_nexus.projects;

CREATE TABLE tema_nexus.projects (
	project_id uuid DEFAULT gen_random_uuid() NOT NULL,
	client_id uuid NOT NULL,
	project_code varchar(60) NULL,
	project_name varchar(200) NOT NULL,
	description text NULL,
	project_status varchar(40) DEFAULT 'Active'::character varying NOT NULL,
	start_date date NULL,
	target_end_date date NULL,
	actual_end_date date NULL,
	project_manager_id uuid NULL,
	created_at timestamptz DEFAULT now() NOT NULL,
	updated_at timestamptz DEFAULT now() NOT NULL,
	deleted_at timestamptz NULL,
	CONSTRAINT projects_check CHECK (((target_end_date IS NULL) OR (start_date IS NULL) OR (target_end_date >= start_date))),
	CONSTRAINT projects_pkey PRIMARY KEY (project_id),
	CONSTRAINT projects_project_code_key UNIQUE (project_code),
	CONSTRAINT projects_project_status_check CHECK (((project_status)::text = ANY ((ARRAY['Planned'::character varying, 'Active'::character varying, 'On Hold'::character varying, 'Completed'::character varying, 'Cancelled'::character varying])::text[])))
);
CREATE INDEX ix_projects_client_status ON tema_nexus.projects USING btree (client_id, project_status) WHERE (deleted_at IS NULL);

-- Table Triggers

create trigger trg_projects_updated_at before
update
    on
    tema_nexus.projects for each row execute function tema_nexus.set_updated_at();


-- tema_nexus.task_assignments definition

-- Drop table

-- DROP TABLE tema_nexus.task_assignments;

CREATE TABLE tema_nexus.task_assignments (
	task_assignment_id uuid DEFAULT gen_random_uuid() NOT NULL,
	task_id uuid NOT NULL,
	employee_id uuid NOT NULL,
	team_id uuid NULL,
	assigned_by uuid NULL,
	assigned_at timestamptz DEFAULT now() NOT NULL,
	unassigned_at timestamptz NULL,
	assignment_note text NULL,
	CONSTRAINT task_assignments_check CHECK (((unassigned_at IS NULL) OR (unassigned_at >= assigned_at))),
	CONSTRAINT task_assignments_pkey PRIMARY KEY (task_assignment_id)
);
CREATE UNIQUE INDEX ux_task_assignments_active ON tema_nexus.task_assignments USING btree (task_id, employee_id) WHERE (unassigned_at IS NULL);


-- tema_nexus.task_attachments definition

-- Drop table

-- DROP TABLE tema_nexus.task_attachments;

CREATE TABLE tema_nexus.task_attachments (
	attachment_id uuid DEFAULT gen_random_uuid() NOT NULL,
	task_id uuid NOT NULL,
	uploaded_by uuid NULL,
	file_name varchar(500) NOT NULL,
	storage_uri text NOT NULL,
	mime_type varchar(150) NULL,
	file_size_bytes int8 NULL,
	created_at timestamptz DEFAULT now() NOT NULL,
	CONSTRAINT task_attachments_file_size_bytes_check CHECK (((file_size_bytes IS NULL) OR (file_size_bytes >= 0))),
	CONSTRAINT task_attachments_pkey PRIMARY KEY (attachment_id)
);


-- tema_nexus.task_dependencies definition

-- Drop table

-- DROP TABLE tema_nexus.task_dependencies;

CREATE TABLE tema_nexus.task_dependencies (
	dependency_id uuid DEFAULT gen_random_uuid() NOT NULL,
	main_task_id uuid NOT NULL,
	dependency_team_id uuid NOT NULL,
	allocated_employee_id uuid NULL,
	dependency_description text NOT NULL,
	status tema_nexus.dependency_status DEFAULT 'Assigned'::tema_nexus.dependency_status NOT NULL,
	assigned_by uuid NULL,
	assigned_at timestamptz DEFAULT now() NOT NULL,
	due_date date NULL,
	completed_at timestamptz NULL,
	created_at timestamptz DEFAULT now() NOT NULL,
	updated_at timestamptz DEFAULT now() NOT NULL,
	CONSTRAINT task_dependencies_check CHECK (((completed_at IS NULL) OR (status = 'Completed'::tema_nexus.dependency_status) OR (status = 'Cancelled'::tema_nexus.dependency_status))),
	CONSTRAINT task_dependencies_pkey PRIMARY KEY (dependency_id)
);
CREATE INDEX ix_task_dependencies_employee ON tema_nexus.task_dependencies USING btree (allocated_employee_id, status);
CREATE INDEX ix_task_dependencies_task_status ON tema_nexus.task_dependencies USING btree (main_task_id, status);
CREATE INDEX ix_task_dependencies_team ON tema_nexus.task_dependencies USING btree (dependency_team_id, status);

-- Table Triggers

create trigger trg_task_dependencies_updated_at before
update
    on
    tema_nexus.task_dependencies for each row execute function tema_nexus.set_updated_at();
create trigger trg_dependency_assignment_notify after
insert
    on
    tema_nexus.task_dependencies for each row execute function tema_nexus.notify_dependency_assignment();


-- tema_nexus.task_status_history definition

-- Drop table

-- DROP TABLE tema_nexus.task_status_history;

CREATE TABLE tema_nexus.task_status_history (
	status_history_id uuid DEFAULT gen_random_uuid() NOT NULL,
	task_id uuid NOT NULL,
	previous_status tema_nexus.task_status NULL,
	new_status tema_nexus.task_status NOT NULL,
	changed_by uuid NULL,
	change_reason text NULL,
	changed_at timestamptz DEFAULT now() NOT NULL,
	CONSTRAINT task_status_history_pkey PRIMARY KEY (status_history_id)
);
CREATE INDEX ix_task_history_task_time ON tema_nexus.task_status_history USING btree (task_id, changed_at DESC);


-- tema_nexus.task_updates definition

-- Drop table

-- DROP TABLE tema_nexus.task_updates;

CREATE TABLE tema_nexus.task_updates (
	task_update_id uuid DEFAULT gen_random_uuid() NOT NULL,
	task_id uuid NOT NULL,
	employee_id uuid NOT NULL,
	update_text text NOT NULL,
	progress_percentage numeric(5, 2) NULL,
	hours_spent numeric(8, 2) NULL,
	update_source tema_nexus.work_source DEFAULT 'Manual'::tema_nexus.work_source NOT NULL,
	created_at timestamptz DEFAULT now() NOT NULL,
	CONSTRAINT task_updates_hours_spent_check CHECK (((hours_spent IS NULL) OR (hours_spent >= (0)::numeric))),
	CONSTRAINT task_updates_pkey PRIMARY KEY (task_update_id),
	CONSTRAINT task_updates_progress_percentage_check CHECK (((progress_percentage >= (0)::numeric) AND (progress_percentage <= (100)::numeric)))
);
CREATE INDEX ix_task_updates_task_time ON tema_nexus.task_updates USING btree (task_id, created_at DESC);


-- tema_nexus.tasks definition

-- Drop table

-- DROP TABLE tema_nexus.tasks;

CREATE TABLE tema_nexus.tasks (
	task_id uuid DEFAULT gen_random_uuid() NOT NULL,
	task_number varchar(30) DEFAULT (('TSK-'::text || lpad(nextval('tema_nexus.task_number_seq'::regclass)::text, 7, '0'::text))) NOT NULL,
	client_id uuid NULL,
	project_id uuid NULL,
	task_title varchar(300) NOT NULL,
	task_description text NULL,
	task_category tema_nexus.task_category DEFAULT 'Other'::tema_nexus.task_category NOT NULL,
	created_by uuid NOT NULL,
	assigned_to uuid NULL,
	assigned_by uuid NULL,
	team_id uuid NULL,
	task_date date DEFAULT CURRENT_DATE NOT NULL,
	due_date date NULL,
	priority tema_nexus.task_priority DEFAULT 'Medium'::tema_nexus.task_priority NOT NULL,
	status tema_nexus.task_status DEFAULT 'New'::tema_nexus.task_status NOT NULL,
	percentage_completed numeric(5, 2) DEFAULT 0 NOT NULL,
	is_blocked bool DEFAULT false NOT NULL,
	blocker_reason text NULL,
	dependency_available bool DEFAULT true NOT NULL,
	"source" tema_nexus.work_source DEFAULT 'Manual'::tema_nexus.work_source NOT NULL,
	actual_completion_date timestamptz NULL,
	tested_by uuid NULL,
	tested_at timestamptz NULL,
	closed_by uuid NULL,
	closed_at timestamptz NULL,
	legacy_visible text NULL,
	legacy_constant text NULL,
	legacy_reason text NULL,
	created_at timestamptz DEFAULT now() NOT NULL,
	updated_at timestamptz DEFAULT now() NOT NULL,
	deleted_at timestamptz NULL,
	CONSTRAINT tasks_check CHECK (((due_date IS NULL) OR (due_date >= task_date))),
	CONSTRAINT tasks_check1 CHECK (((NOT is_blocked) OR (NULLIF(btrim(blocker_reason), ''::text) IS NOT NULL))),
	CONSTRAINT tasks_check2 CHECK (((status <> 'Completed'::tema_nexus.task_status) OR (percentage_completed = (100)::numeric))),
	CONSTRAINT tasks_percentage_completed_check CHECK (((percentage_completed >= (0)::numeric) AND (percentage_completed <= (100)::numeric))),
	CONSTRAINT tasks_pkey PRIMARY KEY (task_id),
	CONSTRAINT tasks_task_number_key UNIQUE (task_number)
);
CREATE INDEX ix_tasks_assigned_status ON tema_nexus.tasks USING btree (assigned_to, status) WHERE (deleted_at IS NULL);
CREATE INDEX ix_tasks_client ON tema_nexus.tasks USING btree (client_id);
CREATE INDEX ix_tasks_created_at ON tema_nexus.tasks USING btree (created_at DESC);
CREATE INDEX ix_tasks_project ON tema_nexus.tasks USING btree (project_id);
CREATE INDEX ix_tasks_status_due ON tema_nexus.tasks USING btree (status, due_date) WHERE (deleted_at IS NULL);
CREATE INDEX ix_tasks_team_status ON tema_nexus.tasks USING btree (team_id, status) WHERE (deleted_at IS NULL);

-- Table Triggers

create trigger trg_tasks_updated_at before
update
    on
    tema_nexus.tasks for each row execute function tema_nexus.set_updated_at();
create trigger trg_tasks_status_history after
update
    of status on
    tema_nexus.tasks for each row execute function tema_nexus.record_task_status_change();
create trigger trg_tasks_initial_status after
insert
    on
    tema_nexus.tasks for each row execute function tema_nexus.record_initial_task_status();


-- tema_nexus.teams definition

-- Drop table

-- DROP TABLE tema_nexus.teams;

CREATE TABLE tema_nexus.teams (
	team_id uuid DEFAULT gen_random_uuid() NOT NULL,
	department_id uuid NULL,
	team_name varchar(150) NOT NULL,
	team_lead_employee_id uuid NULL,
	description text NULL,
	is_active bool DEFAULT true NOT NULL,
	created_at timestamptz DEFAULT now() NOT NULL,
	updated_at timestamptz DEFAULT now() NOT NULL,
	CONSTRAINT teams_pkey PRIMARY KEY (team_id),
	CONSTRAINT teams_team_name_key UNIQUE (team_name)
);

-- Table Triggers

create trigger trg_teams_updated_at before
update
    on
    tema_nexus.teams for each row execute function tema_nexus.set_updated_at();


-- tema_nexus.application_settings foreign keys

ALTER TABLE tema_nexus.application_settings ADD CONSTRAINT application_settings_updated_by_fkey FOREIGN KEY (updated_by) REFERENCES tema_nexus.employees(employee_id) ON DELETE SET NULL;


-- tema_nexus.audit_logs foreign keys

ALTER TABLE tema_nexus.audit_logs ADD CONSTRAINT audit_logs_actor_employee_id_fkey FOREIGN KEY (actor_employee_id) REFERENCES tema_nexus.employees(employee_id) ON DELETE SET NULL;


-- tema_nexus.calls foreign keys

ALTER TABLE tema_nexus.calls ADD CONSTRAINT calls_client_id_fkey FOREIGN KEY (client_id) REFERENCES tema_nexus.clients(client_id) ON DELETE SET NULL;
ALTER TABLE tema_nexus.calls ADD CONSTRAINT calls_created_by_fkey FOREIGN KEY (created_by) REFERENCES tema_nexus.employees(employee_id) ON DELETE SET NULL;
ALTER TABLE tema_nexus.calls ADD CONSTRAINT calls_project_id_fkey FOREIGN KEY (project_id) REFERENCES tema_nexus.projects(project_id) ON DELETE SET NULL;
ALTER TABLE tema_nexus.calls ADD CONSTRAINT calls_task_id_fkey FOREIGN KEY (task_id) REFERENCES tema_nexus.tasks(task_id) ON DELETE SET NULL;


-- tema_nexus.daily_submissions foreign keys

ALTER TABLE tema_nexus.daily_submissions ADD CONSTRAINT daily_submissions_employee_id_fkey FOREIGN KEY (employee_id) REFERENCES tema_nexus.employees(employee_id) ON DELETE RESTRICT;


-- tema_nexus.employee_roles foreign keys

ALTER TABLE tema_nexus.employee_roles ADD CONSTRAINT employee_roles_assigned_by_fkey FOREIGN KEY (assigned_by) REFERENCES tema_nexus.employees(employee_id) ON DELETE SET NULL;
ALTER TABLE tema_nexus.employee_roles ADD CONSTRAINT employee_roles_employee_id_fkey FOREIGN KEY (employee_id) REFERENCES tema_nexus.employees(employee_id) ON DELETE CASCADE;
ALTER TABLE tema_nexus.employee_roles ADD CONSTRAINT employee_roles_role_id_fkey FOREIGN KEY (role_id) REFERENCES tema_nexus.roles(role_id) ON DELETE RESTRICT;


-- tema_nexus.employees foreign keys

ALTER TABLE tema_nexus.employees ADD CONSTRAINT employees_department_id_fkey FOREIGN KEY (department_id) REFERENCES tema_nexus.departments(department_id) ON DELETE SET NULL;
ALTER TABLE tema_nexus.employees ADD CONSTRAINT employees_team_id_fkey FOREIGN KEY (team_id) REFERENCES tema_nexus.teams(team_id) ON DELETE SET NULL;
ALTER TABLE tema_nexus.employees ADD CONSTRAINT fk_employee_manager FOREIGN KEY (reporting_manager_id) REFERENCES tema_nexus.employees(employee_id) ON DELETE SET NULL;


-- tema_nexus.excel_task_import_staging foreign keys

ALTER TABLE tema_nexus.excel_task_import_staging ADD CONSTRAINT excel_task_import_staging_imported_task_id_fkey FOREIGN KEY (imported_task_id) REFERENCES tema_nexus.tasks(task_id) ON DELETE SET NULL;


-- tema_nexus.incoming_emails foreign keys

ALTER TABLE tema_nexus.incoming_emails ADD CONSTRAINT incoming_emails_client_id_fkey FOREIGN KEY (client_id) REFERENCES tema_nexus.clients(client_id) ON DELETE SET NULL;
ALTER TABLE tema_nexus.incoming_emails ADD CONSTRAINT incoming_emails_confirmed_by_fkey FOREIGN KEY (confirmed_by) REFERENCES tema_nexus.employees(employee_id) ON DELETE SET NULL;
ALTER TABLE tema_nexus.incoming_emails ADD CONSTRAINT incoming_emails_duplicate_of_fkey FOREIGN KEY (duplicate_of) REFERENCES tema_nexus.incoming_emails(incoming_email_id) ON DELETE SET NULL;
ALTER TABLE tema_nexus.incoming_emails ADD CONSTRAINT incoming_emails_linked_task_id_fkey FOREIGN KEY (linked_task_id) REFERENCES tema_nexus.tasks(task_id) ON DELETE SET NULL;


-- tema_nexus.incoming_whatsapp_messages foreign keys

ALTER TABLE tema_nexus.incoming_whatsapp_messages ADD CONSTRAINT incoming_whatsapp_messages_client_id_fkey FOREIGN KEY (client_id) REFERENCES tema_nexus.clients(client_id) ON DELETE SET NULL;
ALTER TABLE tema_nexus.incoming_whatsapp_messages ADD CONSTRAINT incoming_whatsapp_messages_confirmed_by_fkey FOREIGN KEY (confirmed_by) REFERENCES tema_nexus.employees(employee_id) ON DELETE SET NULL;
ALTER TABLE tema_nexus.incoming_whatsapp_messages ADD CONSTRAINT incoming_whatsapp_messages_duplicate_of_fkey FOREIGN KEY (duplicate_of) REFERENCES tema_nexus.incoming_whatsapp_messages(incoming_whatsapp_id) ON DELETE SET NULL;
ALTER TABLE tema_nexus.incoming_whatsapp_messages ADD CONSTRAINT incoming_whatsapp_messages_linked_task_id_fkey FOREIGN KEY (linked_task_id) REFERENCES tema_nexus.tasks(task_id) ON DELETE SET NULL;


-- tema_nexus.issue_updates foreign keys

ALTER TABLE tema_nexus.issue_updates ADD CONSTRAINT issue_updates_employee_id_fkey FOREIGN KEY (employee_id) REFERENCES tema_nexus.employees(employee_id) ON DELETE SET NULL;
ALTER TABLE tema_nexus.issue_updates ADD CONSTRAINT issue_updates_issue_id_fkey FOREIGN KEY (issue_id) REFERENCES tema_nexus.issues(issue_id) ON DELETE CASCADE;


-- tema_nexus.issues foreign keys

ALTER TABLE tema_nexus.issues ADD CONSTRAINT issues_assigned_to_fkey FOREIGN KEY (assigned_to) REFERENCES tema_nexus.employees(employee_id) ON DELETE SET NULL;
ALTER TABLE tema_nexus.issues ADD CONSTRAINT issues_client_id_fkey FOREIGN KEY (client_id) REFERENCES tema_nexus.clients(client_id) ON DELETE SET NULL;
ALTER TABLE tema_nexus.issues ADD CONSTRAINT issues_project_id_fkey FOREIGN KEY (project_id) REFERENCES tema_nexus.projects(project_id) ON DELETE SET NULL;
ALTER TABLE tema_nexus.issues ADD CONSTRAINT issues_reported_by_fkey FOREIGN KEY (reported_by) REFERENCES tema_nexus.employees(employee_id) ON DELETE SET NULL;
ALTER TABLE tema_nexus.issues ADD CONSTRAINT issues_task_id_fkey FOREIGN KEY (task_id) REFERENCES tema_nexus.tasks(task_id) ON DELETE SET NULL;


-- tema_nexus.meeting_action_items foreign keys

ALTER TABLE tema_nexus.meeting_action_items ADD CONSTRAINT meeting_action_items_assigned_to_fkey FOREIGN KEY (assigned_to) REFERENCES tema_nexus.employees(employee_id) ON DELETE SET NULL;
ALTER TABLE tema_nexus.meeting_action_items ADD CONSTRAINT meeting_action_items_meeting_id_fkey FOREIGN KEY (meeting_id) REFERENCES tema_nexus.meetings(meeting_id) ON DELETE CASCADE;
ALTER TABLE tema_nexus.meeting_action_items ADD CONSTRAINT meeting_action_items_task_id_fkey FOREIGN KEY (task_id) REFERENCES tema_nexus.tasks(task_id) ON DELETE SET NULL;


-- tema_nexus.meeting_minutes foreign keys

ALTER TABLE tema_nexus.meeting_minutes ADD CONSTRAINT meeting_minutes_meeting_id_fkey FOREIGN KEY (meeting_id) REFERENCES tema_nexus.meetings(meeting_id) ON DELETE CASCADE;
ALTER TABLE tema_nexus.meeting_minutes ADD CONSTRAINT meeting_minutes_recorded_by_fkey FOREIGN KEY (recorded_by) REFERENCES tema_nexus.employees(employee_id) ON DELETE SET NULL;


-- tema_nexus.meeting_participants foreign keys

ALTER TABLE tema_nexus.meeting_participants ADD CONSTRAINT meeting_participants_employee_id_fkey FOREIGN KEY (employee_id) REFERENCES tema_nexus.employees(employee_id) ON DELETE CASCADE;
ALTER TABLE tema_nexus.meeting_participants ADD CONSTRAINT meeting_participants_meeting_id_fkey FOREIGN KEY (meeting_id) REFERENCES tema_nexus.meetings(meeting_id) ON DELETE CASCADE;


-- tema_nexus.meetings foreign keys

ALTER TABLE tema_nexus.meetings ADD CONSTRAINT meetings_client_id_fkey FOREIGN KEY (client_id) REFERENCES tema_nexus.clients(client_id) ON DELETE SET NULL;
ALTER TABLE tema_nexus.meetings ADD CONSTRAINT meetings_organizer_id_fkey FOREIGN KEY (organizer_id) REFERENCES tema_nexus.employees(employee_id) ON DELETE SET NULL;
ALTER TABLE tema_nexus.meetings ADD CONSTRAINT meetings_project_id_fkey FOREIGN KEY (project_id) REFERENCES tema_nexus.projects(project_id) ON DELETE SET NULL;


-- tema_nexus.notification_preferences foreign keys

ALTER TABLE tema_nexus.notification_preferences ADD CONSTRAINT notification_preferences_employee_id_fkey FOREIGN KEY (employee_id) REFERENCES tema_nexus.employees(employee_id) ON DELETE CASCADE;


-- tema_nexus.notifications foreign keys

ALTER TABLE tema_nexus.notifications ADD CONSTRAINT notifications_employee_id_fkey FOREIGN KEY (employee_id) REFERENCES tema_nexus.employees(employee_id) ON DELETE CASCADE;


-- tema_nexus.project_milestones foreign keys

ALTER TABLE tema_nexus.project_milestones ADD CONSTRAINT project_milestones_created_by_fkey FOREIGN KEY (created_by) REFERENCES tema_nexus.employees(employee_id) ON DELETE SET NULL;
ALTER TABLE tema_nexus.project_milestones ADD CONSTRAINT project_milestones_project_id_fkey FOREIGN KEY (project_id) REFERENCES tema_nexus.projects(project_id) ON DELETE CASCADE;


-- tema_nexus.projects foreign keys

ALTER TABLE tema_nexus.projects ADD CONSTRAINT projects_client_id_fkey FOREIGN KEY (client_id) REFERENCES tema_nexus.clients(client_id) ON DELETE RESTRICT;
ALTER TABLE tema_nexus.projects ADD CONSTRAINT projects_project_manager_id_fkey FOREIGN KEY (project_manager_id) REFERENCES tema_nexus.employees(employee_id) ON DELETE SET NULL;


-- tema_nexus.task_assignments foreign keys

ALTER TABLE tema_nexus.task_assignments ADD CONSTRAINT task_assignments_assigned_by_fkey FOREIGN KEY (assigned_by) REFERENCES tema_nexus.employees(employee_id) ON DELETE SET NULL;
ALTER TABLE tema_nexus.task_assignments ADD CONSTRAINT task_assignments_employee_id_fkey FOREIGN KEY (employee_id) REFERENCES tema_nexus.employees(employee_id) ON DELETE RESTRICT;
ALTER TABLE tema_nexus.task_assignments ADD CONSTRAINT task_assignments_task_id_fkey FOREIGN KEY (task_id) REFERENCES tema_nexus.tasks(task_id) ON DELETE CASCADE;
ALTER TABLE tema_nexus.task_assignments ADD CONSTRAINT task_assignments_team_id_fkey FOREIGN KEY (team_id) REFERENCES tema_nexus.teams(team_id) ON DELETE SET NULL;


-- tema_nexus.task_attachments foreign keys

ALTER TABLE tema_nexus.task_attachments ADD CONSTRAINT task_attachments_task_id_fkey FOREIGN KEY (task_id) REFERENCES tema_nexus.tasks(task_id) ON DELETE CASCADE;
ALTER TABLE tema_nexus.task_attachments ADD CONSTRAINT task_attachments_uploaded_by_fkey FOREIGN KEY (uploaded_by) REFERENCES tema_nexus.employees(employee_id) ON DELETE SET NULL;


-- tema_nexus.task_dependencies foreign keys

ALTER TABLE tema_nexus.task_dependencies ADD CONSTRAINT task_dependencies_allocated_employee_id_fkey FOREIGN KEY (allocated_employee_id) REFERENCES tema_nexus.employees(employee_id) ON DELETE SET NULL;
ALTER TABLE tema_nexus.task_dependencies ADD CONSTRAINT task_dependencies_assigned_by_fkey FOREIGN KEY (assigned_by) REFERENCES tema_nexus.employees(employee_id) ON DELETE SET NULL;
ALTER TABLE tema_nexus.task_dependencies ADD CONSTRAINT task_dependencies_dependency_team_id_fkey FOREIGN KEY (dependency_team_id) REFERENCES tema_nexus.teams(team_id) ON DELETE RESTRICT;
ALTER TABLE tema_nexus.task_dependencies ADD CONSTRAINT task_dependencies_main_task_id_fkey FOREIGN KEY (main_task_id) REFERENCES tema_nexus.tasks(task_id) ON DELETE CASCADE;


-- tema_nexus.task_status_history foreign keys

ALTER TABLE tema_nexus.task_status_history ADD CONSTRAINT task_status_history_changed_by_fkey FOREIGN KEY (changed_by) REFERENCES tema_nexus.employees(employee_id) ON DELETE SET NULL;
ALTER TABLE tema_nexus.task_status_history ADD CONSTRAINT task_status_history_task_id_fkey FOREIGN KEY (task_id) REFERENCES tema_nexus.tasks(task_id) ON DELETE CASCADE;


-- tema_nexus.task_updates foreign keys

ALTER TABLE tema_nexus.task_updates ADD CONSTRAINT task_updates_employee_id_fkey FOREIGN KEY (employee_id) REFERENCES tema_nexus.employees(employee_id) ON DELETE RESTRICT;
ALTER TABLE tema_nexus.task_updates ADD CONSTRAINT task_updates_task_id_fkey FOREIGN KEY (task_id) REFERENCES tema_nexus.tasks(task_id) ON DELETE CASCADE;


-- tema_nexus.tasks foreign keys

ALTER TABLE tema_nexus.tasks ADD CONSTRAINT tasks_assigned_by_fkey FOREIGN KEY (assigned_by) REFERENCES tema_nexus.employees(employee_id) ON DELETE SET NULL;
ALTER TABLE tema_nexus.tasks ADD CONSTRAINT tasks_assigned_to_fkey FOREIGN KEY (assigned_to) REFERENCES tema_nexus.employees(employee_id) ON DELETE SET NULL;
ALTER TABLE tema_nexus.tasks ADD CONSTRAINT tasks_client_id_fkey FOREIGN KEY (client_id) REFERENCES tema_nexus.clients(client_id) ON DELETE RESTRICT;
ALTER TABLE tema_nexus.tasks ADD CONSTRAINT tasks_closed_by_fkey FOREIGN KEY (closed_by) REFERENCES tema_nexus.employees(employee_id) ON DELETE SET NULL;
ALTER TABLE tema_nexus.tasks ADD CONSTRAINT tasks_created_by_fkey FOREIGN KEY (created_by) REFERENCES tema_nexus.employees(employee_id) ON DELETE RESTRICT;
ALTER TABLE tema_nexus.tasks ADD CONSTRAINT tasks_project_id_fkey FOREIGN KEY (project_id) REFERENCES tema_nexus.projects(project_id) ON DELETE RESTRICT;
ALTER TABLE tema_nexus.tasks ADD CONSTRAINT tasks_team_id_fkey FOREIGN KEY (team_id) REFERENCES tema_nexus.teams(team_id) ON DELETE SET NULL;
ALTER TABLE tema_nexus.tasks ADD CONSTRAINT tasks_tested_by_fkey FOREIGN KEY (tested_by) REFERENCES tema_nexus.employees(employee_id) ON DELETE SET NULL;


-- tema_nexus.teams foreign keys

ALTER TABLE tema_nexus.teams ADD CONSTRAINT fk_team_lead FOREIGN KEY (team_lead_employee_id) REFERENCES tema_nexus.employees(employee_id) ON DELETE SET NULL;
ALTER TABLE tema_nexus.teams ADD CONSTRAINT teams_department_id_fkey FOREIGN KEY (department_id) REFERENCES tema_nexus.departments(department_id) ON DELETE RESTRICT;


-- tema_nexus.vw_client_task_summary source

CREATE OR REPLACE VIEW tema_nexus.vw_client_task_summary
AS SELECT c.client_id,
    c.client_name,
    count(t.task_id) FILTER (WHERE t.deleted_at IS NULL) AS total_tasks,
    count(t.task_id) FILTER (WHERE t.status = 'Completed'::tema_nexus.task_status AND t.deleted_at IS NULL) AS completed_tasks,
    count(t.task_id) FILTER (WHERE (t.status <> ALL (ARRAY['Completed'::tema_nexus.task_status, 'Cancelled'::tema_nexus.task_status])) AND t.deleted_at IS NULL) AS open_tasks
   FROM tema_nexus.clients c
     LEFT JOIN tema_nexus.tasks t ON t.client_id = c.client_id
  GROUP BY c.client_id, c.client_name;


-- tema_nexus.vw_cross_team_dependencies source

CREATE OR REPLACE VIEW tema_nexus.vw_cross_team_dependencies
AS SELECT d.dependency_id,
    t.task_number,
    t.task_title,
    owner_team.team_name AS main_task_team,
    dep_team.team_name AS dependency_team,
    e.employee_name AS allocated_employee,
    d.dependency_description,
    d.status,
    d.assigned_at,
    d.due_date,
    d.completed_at
   FROM tema_nexus.task_dependencies d
     JOIN tema_nexus.tasks t ON t.task_id = d.main_task_id
     LEFT JOIN tema_nexus.teams owner_team ON owner_team.team_id = t.team_id
     JOIN tema_nexus.teams dep_team ON dep_team.team_id = d.dependency_team_id
     LEFT JOIN tema_nexus.employees e ON e.employee_id = d.allocated_employee_id;


-- tema_nexus.vw_daily_work_updates source

CREATE OR REPLACE VIEW tema_nexus.vw_daily_work_updates
AS SELECT ds.submission_id,
    ds.submission_date,
    ds.submitted_at,
    e.employee_id,
    e.employee_name,
    tm.team_name,
    ds.completed_work,
    ds.work_in_progress,
    ds.new_tasks,
    ds.blockers,
    ds.dependencies,
    ds.plan_for_tomorrow
   FROM tema_nexus.daily_submissions ds
     JOIN tema_nexus.employees e ON e.employee_id = ds.employee_id
     LEFT JOIN tema_nexus.teams tm ON tm.team_id = e.team_id;


-- tema_nexus.vw_employee_task_summary source

CREATE OR REPLACE VIEW tema_nexus.vw_employee_task_summary
AS SELECT e.employee_id,
    e.employee_name,
    e.email,
    t.team_name,
    count(ts.task_id) FILTER (WHERE ts.deleted_at IS NULL) AS total_tasks,
    count(ts.task_id) FILTER (WHERE ts.status = 'Completed'::tema_nexus.task_status AND ts.deleted_at IS NULL) AS completed_tasks,
    count(ts.task_id) FILTER (WHERE ts.status = 'In Progress'::tema_nexus.task_status AND ts.deleted_at IS NULL) AS in_progress_tasks,
    count(ts.task_id) FILTER (WHERE (ts.is_blocked OR ts.status = 'Blocked'::tema_nexus.task_status) AND ts.deleted_at IS NULL) AS blocked_tasks,
    count(ts.task_id) FILTER (WHERE ts.due_date < CURRENT_DATE AND (ts.status <> ALL (ARRAY['Completed'::tema_nexus.task_status, 'Cancelled'::tema_nexus.task_status])) AND ts.deleted_at IS NULL) AS overdue_tasks
   FROM tema_nexus.employees e
     LEFT JOIN tema_nexus.teams t ON t.team_id = e.team_id
     LEFT JOIN tema_nexus.tasks ts ON ts.assigned_to = e.employee_id
  WHERE e.deleted_at IS NULL
  GROUP BY e.employee_id, e.employee_name, e.email, t.team_name;


-- tema_nexus.vw_employees_without_daily_submission_today source

CREATE OR REPLACE VIEW tema_nexus.vw_employees_without_daily_submission_today
AS SELECT e.employee_id,
    e.employee_name,
    e.email,
    tm.team_name,
    CURRENT_DATE AS report_date
   FROM tema_nexus.employees e
     LEFT JOIN tema_nexus.teams tm ON tm.team_id = e.team_id
  WHERE e.account_status = 'Active'::tema_nexus.account_status AND e.deleted_at IS NULL AND NOT (EXISTS ( SELECT 1
           FROM tema_nexus.daily_submissions ds
          WHERE ds.employee_id = e.employee_id AND ds.submission_date = CURRENT_DATE));


-- tema_nexus.vw_management_dashboard_summary source

-- tema_nexus.vw_task_dashboard source

CREATE OR REPLACE VIEW tema_nexus.vw_task_dashboard
AS SELECT count(*) FILTER (WHERE deleted_at IS NULL) AS total_tasks,
    count(*) FILTER (WHERE deleted_at IS NULL AND status = 'Completed'::tema_nexus.task_status) AS completed_tasks,
    count(*) FILTER (WHERE deleted_at IS NULL AND status = 'In Progress'::tema_nexus.task_status) AS in_progress_tasks,
    count(*) FILTER (WHERE deleted_at IS NULL AND (is_blocked OR status = 'Blocked'::tema_nexus.task_status)) AS blocked_tasks,
    count(*) FILTER (WHERE deleted_at IS NULL AND due_date < CURRENT_DATE AND (status <> ALL (ARRAY['Completed'::tema_nexus.task_status, 'Cancelled'::tema_nexus.task_status]))) AS overdue_tasks,
    count(*) FILTER (WHERE deleted_at IS NULL AND status = 'New'::tema_nexus.task_status) AS new_tasks,
    count(*) FILTER (WHERE deleted_at IS NULL AND status = 'On Hold'::tema_nexus.task_status) AS on_hold_tasks
   FROM tema_nexus.tasks;


CREATE OR REPLACE VIEW tema_nexus.vw_management_dashboard_summary
AS SELECT ( SELECT count(*) AS count
           FROM tema_nexus.employees
          WHERE employees.account_status = 'Active'::tema_nexus.account_status AND employees.deleted_at IS NULL) AS active_employees,
    ( SELECT count(*) AS count
           FROM tema_nexus.teams
          WHERE teams.is_active) AS active_teams,
    ( SELECT count(*) AS count
           FROM tema_nexus.clients
          WHERE clients.is_active AND clients.deleted_at IS NULL) AS active_clients,
    ( SELECT count(*) AS count
           FROM tema_nexus.projects
          WHERE projects.project_status::text = 'Active'::text AND projects.deleted_at IS NULL) AS active_projects,
    ( SELECT vw_task_dashboard.total_tasks
           FROM tema_nexus.vw_task_dashboard) AS total_tasks,
    ( SELECT vw_task_dashboard.completed_tasks
           FROM tema_nexus.vw_task_dashboard) AS completed_tasks,
    ( SELECT vw_task_dashboard.in_progress_tasks
           FROM tema_nexus.vw_task_dashboard) AS in_progress_tasks,
    ( SELECT vw_task_dashboard.blocked_tasks
           FROM tema_nexus.vw_task_dashboard) AS blocked_tasks,
    ( SELECT vw_task_dashboard.overdue_tasks
           FROM tema_nexus.vw_task_dashboard) AS overdue_tasks,
    ( SELECT count(*) AS count
           FROM tema_nexus.task_dependencies
          WHERE task_dependencies.status <> ALL (ARRAY['Completed'::tema_nexus.dependency_status, 'Cancelled'::tema_nexus.dependency_status])) AS open_dependencies,
    ( SELECT count(*) AS count
           FROM tema_nexus.daily_submissions
          WHERE daily_submissions.submission_date = CURRENT_DATE) AS daily_reports_today;


-- tema_nexus.vw_project_progress source

CREATE OR REPLACE VIEW tema_nexus.vw_project_progress
AS SELECT p.project_id,
    p.project_code,
    p.project_name,
    p.project_status,
    c.client_name,
    count(t.task_id) FILTER (WHERE t.deleted_at IS NULL) AS total_tasks,
    count(t.task_id) FILTER (WHERE t.status = 'Completed'::tema_nexus.task_status AND t.deleted_at IS NULL) AS completed_tasks,
    COALESCE(round(avg(t.percentage_completed) FILTER (WHERE t.deleted_at IS NULL), 2), 0::numeric) AS average_completion_percent
   FROM tema_nexus.projects p
     JOIN tema_nexus.clients c ON c.client_id = p.client_id
     LEFT JOIN tema_nexus.tasks t ON t.project_id = p.project_id
  GROUP BY p.project_id, p.project_code, p.project_name, p.project_status, c.client_name;


-- tema_nexus.vw_task_creation_closure_history source

CREATE OR REPLACE VIEW tema_nexus.vw_task_creation_closure_history
AS SELECT t.task_id,
    t.task_number,
    t.task_title,
    t.created_by,
    creator.employee_name AS created_by_name,
    t.created_at,
    t.closed_by,
    closer.employee_name AS closed_by_name,
    t.closed_at,
    h.previous_status,
    h.new_status,
    h.changed_by,
    changer.employee_name AS changed_by_name,
    h.changed_at,
    h.change_reason
   FROM tema_nexus.tasks t
     LEFT JOIN tema_nexus.employees creator ON creator.employee_id = t.created_by
     LEFT JOIN tema_nexus.employees closer ON closer.employee_id = t.closed_by
     LEFT JOIN tema_nexus.task_status_history h ON h.task_id = t.task_id
     LEFT JOIN tema_nexus.employees changer ON changer.employee_id = h.changed_by;




-- tema_nexus.vw_team_task_summary source

CREATE OR REPLACE VIEW tema_nexus.vw_team_task_summary
AS SELECT tm.team_id,
    tm.team_name,
    count(ts.task_id) FILTER (WHERE ts.deleted_at IS NULL) AS total_tasks,
    count(ts.task_id) FILTER (WHERE ts.status = 'Completed'::tema_nexus.task_status AND ts.deleted_at IS NULL) AS completed_tasks,
    count(ts.task_id) FILTER (WHERE ts.status = 'In Progress'::tema_nexus.task_status AND ts.deleted_at IS NULL) AS in_progress_tasks,
    count(ts.task_id) FILTER (WHERE (ts.is_blocked OR ts.status = 'Blocked'::tema_nexus.task_status) AND ts.deleted_at IS NULL) AS blocked_tasks,
    count(ts.task_id) FILTER (WHERE ts.due_date < CURRENT_DATE AND (ts.status <> ALL (ARRAY['Completed'::tema_nexus.task_status, 'Cancelled'::tema_nexus.task_status])) AND ts.deleted_at IS NULL) AS overdue_tasks
   FROM tema_nexus.teams tm
     LEFT JOIN tema_nexus.tasks ts ON ts.team_id = tm.team_id
  GROUP BY tm.team_id, tm.team_name;



