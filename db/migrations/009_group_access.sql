CREATE TABLE group_devices (
  group_id uuid PRIMARY KEY REFERENCES trip_groups(id) ON DELETE CASCADE,
  session_hash char(64) UNIQUE,
  recovery_hash char(64) UNIQUE,
  recovery_until timestamptz,
  joined_at timestamptz NOT NULL DEFAULT now(),
  CHECK ((recovery_hash IS NULL) = (recovery_until IS NULL))
);
CREATE TABLE join_failures (
  scope_hash char(64) NOT NULL,
  attempted_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX join_failures_lookup ON join_failures(scope_hash, attempted_at);
CREATE INDEX join_failures_expiry ON join_failures(attempted_at);
