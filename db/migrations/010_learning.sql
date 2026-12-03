CREATE TABLE trip_checkpoints (
  trip_id uuid NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
  stage smallint NOT NULL CHECK(stage BETWEEN 0 AND 9),
  draft_id uuid NOT NULL REFERENCES script_drafts(id),
  activity_hash char(64) NOT NULL,
  latitude double precision NOT NULL CHECK(latitude BETWEEN -90 AND 90),
  longitude double precision NOT NULL CHECK(longitude BETWEEN -180 AND 180),
  radius integer NOT NULL CHECK(radius BETWEEN 1 AND 1000),
  PRIMARY KEY(trip_id,stage)
);
CREATE TABLE group_work (
  group_id uuid NOT NULL REFERENCES group_devices(group_id) ON DELETE CASCADE,
  stage smallint NOT NULL CHECK(stage BETWEEN 0 AND 9),
  checked_at timestamptz NOT NULL DEFAULT now(),
  answer text CHECK(length(answer) BETWEEN 1 AND 4000),
  submitted_at timestamptz,
  score smallint CHECK(score BETWEEN 0 AND 10),
  graded_by varchar(254),
  PRIMARY KEY(group_id,stage),
  CHECK ((answer IS NULL)=(submitted_at IS NULL)),
  CHECK (score IS NULL OR submitted_at IS NOT NULL)
);
CREATE TABLE group_interactions (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  group_id uuid NOT NULL,
  stage smallint NOT NULL,
  kind text NOT NULL CHECK(kind IN ('hint','tutor')),
  question text,
  response text NOT NULL,
  source_id uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY(group_id,stage) REFERENCES group_work(group_id,stage) ON DELETE CASCADE
);
CREATE INDEX group_interactions_stage ON group_interactions(group_id,stage,id);
