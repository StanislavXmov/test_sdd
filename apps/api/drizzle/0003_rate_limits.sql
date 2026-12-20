CREATE TABLE rooms.rate_limit_counters (
  scope text NOT NULL CHECK (scope IN ('validate', 'activate')),
  key_digest bytea NOT NULL CHECK (octet_length(key_digest) = 32),
  admitted timestamptz[] NOT NULL DEFAULT '{}',
  PRIMARY KEY (scope, key_digest),
  CHECK (coalesce(array_ndims(admitted), 1) = 1 AND array_position(admitted, NULL) IS NULL),
  CHECK (cardinality(admitted) <= CASE scope WHEN 'validate' THEN 60 ELSE 20 END)
);
--> statement-breakpoint
REVOKE ALL ON rooms.rate_limit_counters FROM PUBLIC, rooms_runtime;
GRANT SELECT, INSERT, UPDATE (admitted), DELETE ON rooms.rate_limit_counters TO rooms_runtime;
