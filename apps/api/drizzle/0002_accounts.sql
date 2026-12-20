CREATE TABLE rooms.accounts (
  id uuid PRIMARY KEY,
  first_name text NOT NULL CHECK (btrim(first_name) <> ''),
  last_name text NOT NULL CHECK (btrim(last_name) <> ''),
  email text NOT NULL UNIQUE CHECK (email = lower(email) AND email !~ '[[:space:]]' AND email <> ''),
  role text NOT NULL CHECK (role = 'ADMIN'),
  status text NOT NULL,
  version integer NOT NULL DEFAULT 1 CHECK (version > 0),
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  activated_at timestamptz,
  password_hash text,
  CHECK (
    (status = 'PENDING_ACTIVATION' AND activated_at IS NULL AND password_hash IS NULL)
    OR (status = 'ACTIVE' AND activated_at IS NOT NULL AND password_hash IS NOT NULL
        AND password_hash LIKE '$argon2id$%')
  )
);
--> statement-breakpoint
CREATE TABLE rooms.admin_bootstrap (
  id smallint PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  account_id uuid NOT NULL REFERENCES rooms.accounts(id) ON DELETE RESTRICT,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
--> statement-breakpoint
CREATE TABLE rooms.account_tokens (
  id uuid PRIMARY KEY,
  account_id uuid NOT NULL REFERENCES rooms.accounts(id),
  purpose text NOT NULL CHECK (purpose = 'ACTIVATION'),
  token_digest bytea NOT NULL UNIQUE CHECK (octet_length(token_digest) = 32),
  issued_at timestamptz NOT NULL,
  expires_at timestamptz NOT NULL CHECK (expires_at = issued_at + interval '24 hours'),
  used_at timestamptz CHECK (used_at >= issued_at AND used_at < expires_at),
  revoked_at timestamptz CHECK (revoked_at >= issued_at),
  CHECK (used_at IS NULL OR revoked_at IS NULL)
);
--> statement-breakpoint
CREATE UNIQUE INDEX account_tokens_one_outstanding ON rooms.account_tokens(account_id)
  WHERE used_at IS NULL AND revoked_at IS NULL;
CREATE INDEX account_tokens_history ON rooms.account_tokens(account_id, issued_at DESC);
CREATE INDEX account_tokens_cleanup ON rooms.account_tokens(least(used_at, revoked_at, expires_at));
--> statement-breakpoint
REVOKE ALL ON rooms.accounts, rooms.admin_bootstrap, rooms.account_tokens FROM PUBLIC, rooms_runtime;
GRANT SELECT, INSERT ON rooms.accounts, rooms.admin_bootstrap, rooms.account_tokens TO rooms_runtime;
GRANT UPDATE (email, status, activated_at, password_hash, version) ON rooms.accounts TO rooms_runtime;
GRANT UPDATE (used_at, revoked_at), DELETE ON rooms.account_tokens TO rooms_runtime;
