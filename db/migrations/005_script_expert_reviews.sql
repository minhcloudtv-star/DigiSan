ALTER TABLE script_drafts
  ADD COLUMN review_status varchar(32) NOT NULL DEFAULT 'awaiting_assignment',
  ADD COLUMN assigned_reviewer_email varchar(254),
  ADD COLUMN assigned_reviewer_name varchar(200),
  ADD COLUMN history_revision integer NOT NULL DEFAULT 1,
  ADD CONSTRAINT script_drafts_review_status_check CHECK (
    review_status IN ('awaiting_assignment', 'pending_expert_review', 'expert_approved', 'changes_requested', 'rejected')
  ),
  ADD CONSTRAINT script_drafts_history_revision_check CHECK (history_revision > 0),
  ADD CONSTRAINT script_drafts_reviewer_assignment_check CHECK (
    (review_status = 'awaiting_assignment' AND assigned_reviewer_email IS NULL AND assigned_reviewer_name IS NULL)
    OR
    (review_status <> 'awaiting_assignment'
      AND assigned_reviewer_email IS NOT NULL
      AND assigned_reviewer_name IS NOT NULL
      AND assigned_reviewer_email = lower(btrim(assigned_reviewer_email))
      AND position('@' IN assigned_reviewer_email) > 1
      AND length(btrim(assigned_reviewer_name)) > 0)
  );

CREATE INDEX script_drafts_review_queue_idx
  ON script_drafts(assigned_reviewer_email, created_at DESC)
  WHERE review_status = 'pending_expert_review';

CREATE TABLE script_review_events (
  id uuid PRIMARY KEY,
  draft_id uuid NOT NULL,
  stage varchar(16) NOT NULL CHECK (stage = 'expert'),
  history_revision integer NOT NULL CHECK (history_revision > 0),
  history_hash char(64) NOT NULL CHECK (history_hash ~ '^[a-f0-9]{64}$'),
  reviewer_email varchar(254) NOT NULL CHECK (
    reviewer_email = lower(btrim(reviewer_email)) AND position('@' IN reviewer_email) > 1
  ),
  reviewer_name varchar(200) NOT NULL CHECK (length(btrim(reviewer_name)) > 0),
  outcome varchar(24) NOT NULL CHECK (outcome IN ('approved', 'changes_requested', 'rejected')),
  comment varchar(4000) NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT script_review_events_draft_revision_fk
    FOREIGN KEY (draft_id) REFERENCES script_drafts(id) ON DELETE RESTRICT
);

CREATE INDEX script_review_events_draft_created_idx
  ON script_review_events(draft_id, created_at DESC, id);
CREATE INDEX script_review_events_reviewer_idx
  ON script_review_events(reviewer_email, created_at DESC);

CREATE FUNCTION prevent_script_review_event_mutation() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'Script review history is append-only';
END;
$$;

CREATE TRIGGER script_review_events_append_only
  BEFORE UPDATE OR DELETE ON script_review_events
  FOR EACH ROW EXECUTE FUNCTION prevent_script_review_event_mutation();

CREATE FUNCTION guard_script_draft_review_status() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF OLD.review_status IS NOT DISTINCT FROM NEW.review_status THEN
    RETURN NEW;
  END IF;

  -- The review-event trigger owns transitions from pending review to a decision.
  IF pg_trigger_depth() > 1 THEN
    RETURN NEW;
  END IF;

  -- Assignment is the only direct transition into the expert queue.
  IF OLD.review_status = 'awaiting_assignment'
    AND NEW.review_status = 'pending_expert_review'
    AND NEW.assigned_reviewer_email IS NOT NULL
    AND NEW.assigned_reviewer_name IS NOT NULL THEN
    RETURN NEW;
  END IF;

  -- Admin reassignment/requeue must first return the draft to unassigned.
  IF NEW.review_status = 'awaiting_assignment'
    AND NEW.assigned_reviewer_email IS NULL
    AND NEW.assigned_reviewer_name IS NULL THEN
    RETURN NEW;
  END IF;

  RAISE EXCEPTION 'Invalid script review status transition: % -> %', OLD.review_status, NEW.review_status;
END;
$$;

CREATE TRIGGER script_drafts_review_status_guard
  BEFORE UPDATE OF review_status ON script_drafts
  FOR EACH ROW EXECUTE FUNCTION guard_script_draft_review_status();

CREATE FUNCTION apply_script_review_event() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE
  draft_status varchar(32);
  assigned_email varchar(254);
  assigned_name varchar(200);
  next_status varchar(32);
BEGIN
  SELECT review_status, assigned_reviewer_email, assigned_reviewer_name
    INTO draft_status, assigned_email, assigned_name
    FROM script_drafts
    WHERE id = NEW.draft_id
    FOR UPDATE;

  IF NOT FOUND OR draft_status <> 'pending_expert_review' THEN
    RAISE EXCEPTION 'Draft is not pending expert review';
  END IF;
  IF assigned_email <> NEW.reviewer_email OR assigned_name <> NEW.reviewer_name THEN
    RAISE EXCEPTION 'Reviewer does not match the current assignment';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM script_drafts
    WHERE id = NEW.draft_id AND history_revision = NEW.history_revision
  ) THEN
    RAISE EXCEPTION 'Review event references a stale history revision';
  END IF;

  next_status := CASE NEW.outcome
    WHEN 'approved' THEN 'expert_approved'
    WHEN 'changes_requested' THEN 'changes_requested'
    WHEN 'rejected' THEN 'rejected'
  END;

  UPDATE script_drafts SET review_status = next_status WHERE id = NEW.draft_id;
  RETURN NEW;
END;
$$;

CREATE TRIGGER script_review_events_apply_status
  BEFORE INSERT ON script_review_events
  FOR EACH ROW EXECUTE FUNCTION apply_script_review_event();
