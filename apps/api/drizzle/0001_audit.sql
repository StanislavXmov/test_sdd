DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_roles r
    WHERE rolname = 'rooms_runtime' AND rolcanlogin AND NOT rolsuper
      AND NOT rolcreaterole AND NOT rolcreatedb AND NOT rolreplication AND NOT rolbypassrls
      AND NOT EXISTS (SELECT FROM pg_auth_members WHERE member = r.oid)
      AND NOT EXISTS (SELECT FROM pg_database WHERE datname = current_database() AND datdba = r.oid)
      AND NOT EXISTS (SELECT FROM pg_namespace WHERE nspname = 'rooms' AND nspowner = r.oid)
  ) THEN
    RAISE EXCEPTION 'A dedicated unprivileged rooms_runtime login is required';
  END IF;
END $$;
--> statement-breakpoint
CREATE TABLE rooms.audit_events (
  event_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  occurred_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  operation_id uuid NOT NULL,
  actor_kind text NOT NULL,
  user_id uuid,
  actor_role text,
  action text NOT NULL,
  object_type text NOT NULL,
  object_id uuid,
  outcome text NOT NULL CHECK (outcome IN ('SUCCESS','DENIED','FAILURE')),
  reason_code text,
  explanation text,
  generated_text text,
  internal_comment text,
  before_values jsonb,
  after_values jsonb,
  CHECK (
    (actor_kind = 'USER' AND user_id IS NOT NULL AND actor_role IS NOT NULL
      AND actor_role IN ('EMPLOYEE','ADMIN')) OR
    (actor_kind IN ('CLI','SYSTEM','ANONYMOUS') AND user_id IS NULL AND actor_role IS NULL)
  )
);
--> statement-breakpoint
CREATE INDEX audit_events_operation ON rooms.audit_events (operation_id);
--> statement-breakpoint
REVOKE ALL ON SCHEMA rooms FROM PUBLIC, rooms_runtime;
REVOKE ALL ON rooms.audit_events FROM PUBLIC, rooms_runtime;
GRANT USAGE ON SCHEMA rooms TO rooms_runtime;
GRANT SELECT, INSERT ON rooms.audit_events TO rooms_runtime;
