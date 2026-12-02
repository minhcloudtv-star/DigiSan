ALTER TABLE script_drafts
  DROP CONSTRAINT script_drafts_review_status_check,
  ADD CONSTRAINT script_drafts_review_status_check CHECK (
    review_status IN (
      'awaiting_assignment', 'pending_expert_review', 'expert_approved',
      'changes_requested', 'rejected', 'pending_teacher_review', 'fully_approved'
    )
  );

ALTER TABLE script_review_events
  DROP CONSTRAINT script_review_events_stage_check,
  DROP CONSTRAINT script_review_events_outcome_check,
  ADD COLUMN activity_hash char(64),
  ADD COLUMN reviewer_teacher_id uuid REFERENCES teachers(id) ON DELETE RESTRICT,
  ADD CONSTRAINT script_review_events_stage_check CHECK (stage IN ('expert', 'teacher')),
  ADD CONSTRAINT script_review_events_outcome_check CHECK (
    outcome IN ('approved', 'changes_requested', 'rejected')
  ),
  ADD CONSTRAINT script_review_events_stage_data_check CHECK (
    (stage = 'expert' AND activity_hash IS NULL AND reviewer_teacher_id IS NULL)
    OR
    (stage = 'teacher' AND outcome = 'approved' AND reviewer_teacher_id IS NOT NULL
      AND activity_hash ~ '^[a-f0-9]{64}$')
  );

CREATE INDEX script_review_events_teacher_idx
  ON script_review_events(reviewer_teacher_id, created_at DESC)
  WHERE stage = 'teacher';

CREATE OR REPLACE FUNCTION guard_script_draft_review_status() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF OLD.review_status IS NOT DISTINCT FROM NEW.review_status THEN
    RETURN NEW;
  END IF;

  -- Event triggers own transitions to an approved state.
  IF pg_trigger_depth() > 1 THEN
    RETURN NEW;
  END IF;

  IF OLD.review_status = 'awaiting_assignment'
    AND NEW.review_status = 'pending_expert_review'
    AND NEW.assigned_reviewer_email IS NOT NULL
    AND NEW.assigned_reviewer_name IS NOT NULL THEN
    RETURN NEW;
  END IF;

  IF OLD.review_status IN ('expert_approved', 'fully_approved')
    AND NEW.review_status = 'pending_teacher_review'
    AND NEW.assigned_reviewer_email IS NOT NULL THEN
    RETURN NEW;
  END IF;

  IF NEW.review_status = 'awaiting_assignment'
    AND NEW.assigned_reviewer_email IS NULL
    AND NEW.assigned_reviewer_name IS NULL THEN
    RETURN NEW;
  END IF;

  RAISE EXCEPTION 'Invalid script review status transition: % -> %', OLD.review_status, NEW.review_status;
END;
$$;

CREATE OR REPLACE FUNCTION apply_script_review_event() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE
  draft_status varchar(32);
  draft_organization_id uuid;
  assigned_email varchar(254);
  assigned_name varchar(200);
  reviewer_organization_id uuid;
  current_history_revision integer;
  next_status varchar(32);
BEGIN
  SELECT review_status, organization_id, assigned_reviewer_email, assigned_reviewer_name, history_revision
    INTO draft_status, draft_organization_id, assigned_email, assigned_name, current_history_revision
    FROM script_drafts
    WHERE id = NEW.draft_id
    FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Draft not found';
  END IF;
  IF NEW.history_revision <> current_history_revision THEN
    RAISE EXCEPTION 'Review event references a stale history revision';
  END IF;

  IF NEW.stage = 'expert' THEN
    IF draft_status <> 'pending_expert_review' THEN
      RAISE EXCEPTION 'Draft is not pending expert review';
    END IF;
    IF assigned_email <> NEW.reviewer_email OR assigned_name <> NEW.reviewer_name THEN
      RAISE EXCEPTION 'Reviewer does not match the current assignment';
    END IF;
    next_status := CASE NEW.outcome
      WHEN 'approved' THEN 'expert_approved'
      WHEN 'changes_requested' THEN 'changes_requested'
      WHEN 'rejected' THEN 'rejected'
    END;
  ELSE
    IF draft_status <> 'pending_teacher_review' OR NEW.outcome <> 'approved' THEN
      RAISE EXCEPTION 'Draft is not pending teacher approval';
    END IF;
    SELECT organization_id INTO reviewer_organization_id FROM teachers WHERE id = NEW.reviewer_teacher_id;
    IF NOT FOUND OR reviewer_organization_id <> draft_organization_id THEN
      RAISE EXCEPTION 'Teacher does not belong to the draft organization';
    END IF;
    next_status := 'fully_approved';
  END IF;

  UPDATE script_drafts SET review_status = next_status WHERE id = NEW.draft_id;
  RETURN NEW;
END;
$$;
