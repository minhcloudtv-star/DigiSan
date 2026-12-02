ALTER TABLE classes
  ADD CONSTRAINT classes_id_organization_unique UNIQUE (id, organization_id);

ALTER TABLE script_drafts
  ADD CONSTRAINT script_drafts_id_organization_unique UNIQUE (id, organization_id);

CREATE TABLE trips (
  id uuid PRIMARY KEY,
  organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE RESTRICT,
  class_id uuid NOT NULL,
  script_draft_id uuid NOT NULL,
  created_by_email varchar(254) NOT NULL CHECK (
    created_by_email = lower(btrim(created_by_email))
    AND position('@' IN created_by_email) > 1
  ),
  name varchar(160) NOT NULL CHECK (length(btrim(name)) > 0),
  scheduled_at timestamptz,
  status varchar(16) NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft', 'planned', 'in_progress', 'completed', 'cancelled')),
  max_group_size integer NOT NULL CHECK (max_group_size > 0),
  script_history_revision integer NOT NULL CHECK (script_history_revision > 0),
  script_history_hash char(64) NOT NULL CHECK (script_history_hash ~ '^[a-f0-9]{64}$'),
  script_activity_hash char(64) NOT NULL CHECK (script_activity_hash ~ '^[a-f0-9]{64}$'),
  script_snapshot jsonb NOT NULL CHECK (jsonb_typeof(script_snapshot) = 'object'),
  source_snapshot jsonb NOT NULL CHECK (jsonb_typeof(source_snapshot) = 'array'),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  started_at timestamptz,
  completed_at timestamptz,
  CONSTRAINT trips_class_same_organization_fk
    FOREIGN KEY (class_id, organization_id)
    REFERENCES classes(id, organization_id) ON DELETE RESTRICT,
  CONSTRAINT trips_script_same_organization_fk
    FOREIGN KEY (script_draft_id, organization_id)
    REFERENCES script_drafts(id, organization_id) ON DELETE RESTRICT
);

CREATE INDEX trips_organization_scheduled_idx ON trips(organization_id, scheduled_at DESC);
CREATE INDEX trips_creator_created_idx ON trips(created_by_email, created_at DESC);

CREATE TABLE trip_groups (
  id uuid PRIMARY KEY,
  trip_id uuid NOT NULL REFERENCES trips(id) ON DELETE RESTRICT,
  name varchar(120) NOT NULL CHECK (length(btrim(name)) > 0),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX trip_groups_name_unique_idx ON trip_groups(trip_id, lower(btrim(name)));
CREATE INDEX trip_groups_trip_created_idx ON trip_groups(trip_id, created_at, id);

CREATE TABLE trip_join_codes (
  id uuid PRIMARY KEY,
  trip_id uuid NOT NULL REFERENCES trips(id) ON DELETE RESTRICT,
  code_hash char(64) NOT NULL UNIQUE CHECK (code_hash ~ '^[a-f0-9]{64}$'),
  created_by_email varchar(254) NOT NULL CHECK (
    created_by_email = lower(btrim(created_by_email))
    AND position('@' IN created_by_email) > 1
  ),
  created_at timestamptz NOT NULL DEFAULT now(),
  revoked_at timestamptz
);
CREATE UNIQUE INDEX trip_join_codes_one_active_per_trip_idx
  ON trip_join_codes(trip_id) WHERE revoked_at IS NULL;
CREATE INDEX trip_join_codes_trip_history_idx ON trip_join_codes(trip_id, created_at DESC);

CREATE FUNCTION guard_trip_updates() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF OLD.status IS DISTINCT FROM NEW.status THEN
    IF NOT (
      (OLD.status = 'draft' AND NEW.status IN ('planned', 'cancelled')) OR
      (OLD.status = 'planned' AND NEW.status IN ('in_progress', 'cancelled')) OR
      (OLD.status = 'in_progress' AND NEW.status IN ('completed', 'cancelled'))
    ) THEN
      RAISE EXCEPTION 'Invalid trip status transition: % -> %', OLD.status, NEW.status;
    END IF;
  END IF;

  IF OLD.status IN ('in_progress', 'completed', 'cancelled') AND (
    OLD.organization_id IS DISTINCT FROM NEW.organization_id OR
    OLD.class_id IS DISTINCT FROM NEW.class_id OR
    OLD.script_draft_id IS DISTINCT FROM NEW.script_draft_id OR
    OLD.script_history_revision IS DISTINCT FROM NEW.script_history_revision OR
    OLD.script_history_hash IS DISTINCT FROM NEW.script_history_hash OR
    OLD.script_activity_hash IS DISTINCT FROM NEW.script_activity_hash OR
    OLD.script_snapshot IS DISTINCT FROM NEW.script_snapshot OR
    OLD.source_snapshot IS DISTINCT FROM NEW.source_snapshot OR
    OLD.max_group_size IS DISTINCT FROM NEW.max_group_size
  ) THEN
    RAISE EXCEPTION 'Trip content and group size are locked after start';
  END IF;

  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER trips_update_guard
  BEFORE UPDATE ON trips
  FOR EACH ROW EXECUTE FUNCTION guard_trip_updates();

CREATE FUNCTION guard_trip_group_mutations() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE
  target_trip_id uuid;
  target_status varchar(16);
BEGIN
  target_trip_id := CASE WHEN TG_OP = 'DELETE' THEN OLD.trip_id ELSE NEW.trip_id END;
  SELECT status INTO target_status FROM trips WHERE id = target_trip_id FOR UPDATE;
  IF NOT FOUND OR target_status NOT IN ('draft', 'planned') THEN
    RAISE EXCEPTION 'Trip groups can only change before the trip starts';
  END IF;
  RETURN CASE WHEN TG_OP = 'DELETE' THEN OLD ELSE NEW END;
END;
$$;

CREATE TRIGGER trip_groups_mutation_guard
  BEFORE INSERT OR UPDATE OR DELETE ON trip_groups
  FOR EACH ROW EXECUTE FUNCTION guard_trip_group_mutations();
