ALTER TABLE documents
  ADD COLUMN organization_id uuid REFERENCES organizations(id) ON DELETE RESTRICT,
  ADD COLUMN title varchar(300),
  ADD COLUMN source_url text;

CREATE INDEX documents_organization_id_idx ON documents(organization_id, created_at DESC);

CREATE TABLE script_drafts (
  id uuid PRIMARY KEY,
  organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE RESTRICT,
  title varchar(300) NOT NULL CHECK (length(btrim(title)) > 0),
  content jsonb NOT NULL,
  provider varchar(40) NOT NULL,
  model varchar(100) NOT NULL,
  created_by varchar(254) NOT NULL,
  input_tokens integer NOT NULL CHECK (input_tokens >= 0),
  output_tokens integer NOT NULL CHECK (output_tokens >= 0),
  cost_usd numeric(12,6) NOT NULL CHECK (cost_usd >= 0),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX script_drafts_organization_created_idx ON script_drafts(organization_id, created_at DESC);

CREATE TABLE script_draft_sources (
  draft_id uuid NOT NULL REFERENCES script_drafts(id) ON DELETE CASCADE,
  document_id uuid NOT NULL REFERENCES documents(id) ON DELETE RESTRICT,
  PRIMARY KEY (draft_id, document_id)
);

CREATE TABLE ai_usage (
  id uuid PRIMARY KEY,
  month_start date NOT NULL,
  status varchar(12) NOT NULL CHECK (status IN ('reserved', 'settled')),
  reserved_cost_usd numeric(12,6) NOT NULL CHECK (reserved_cost_usd >= 0),
  actual_cost_usd numeric(12,6) CHECK (actual_cost_usd IS NULL OR actual_cost_usd >= 0),
  input_tokens integer,
  output_tokens integer,
  created_at timestamptz NOT NULL DEFAULT now(),
  settled_at timestamptz
);
CREATE INDEX ai_usage_month_status_idx ON ai_usage(month_start, status);
