CREATE OR REPLACE FUNCTION guard_trip_updates() RETURNS trigger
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
    OLD.created_by_email IS DISTINCT FROM NEW.created_by_email OR
    OLD.name IS DISTINCT FROM NEW.name OR
    OLD.scheduled_at IS DISTINCT FROM NEW.scheduled_at OR
    OLD.max_group_size IS DISTINCT FROM NEW.max_group_size OR
    OLD.script_history_revision IS DISTINCT FROM NEW.script_history_revision OR
    OLD.script_history_hash IS DISTINCT FROM NEW.script_history_hash OR
    OLD.script_activity_hash IS DISTINCT FROM NEW.script_activity_hash OR
    OLD.script_snapshot IS DISTINCT FROM NEW.script_snapshot OR
    OLD.source_snapshot IS DISTINCT FROM NEW.source_snapshot
  ) THEN
    RAISE EXCEPTION 'Trip content and group size are locked after start';
  END IF;

  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION guard_trip_group_mutations() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE
  target_trip_id uuid;
  target_status varchar(16);
BEGIN
  IF TG_OP = 'UPDATE' AND (
    OLD.id IS DISTINCT FROM NEW.id OR OLD.trip_id IS DISTINCT FROM NEW.trip_id
  ) THEN
    RAISE EXCEPTION 'A group cannot be moved between trips';
  END IF;

  target_trip_id := CASE WHEN TG_OP = 'DELETE' THEN OLD.trip_id ELSE NEW.trip_id END;
  SELECT status INTO target_status FROM trips WHERE id = target_trip_id FOR UPDATE;
  IF NOT FOUND OR target_status NOT IN ('draft', 'planned') THEN
    RAISE EXCEPTION 'Trip groups can only change before the trip starts';
  END IF;
  RETURN CASE WHEN TG_OP = 'DELETE' THEN OLD ELSE NEW END;
END;
$$;
