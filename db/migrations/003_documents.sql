CREATE TABLE documents (
  id uuid PRIMARY KEY,
  filename varchar(255) NOT NULL CHECK (length(btrim(filename)) > 0),
  content text NOT NULL CHECK (length(content) > 0),
  uploaded_by varchar(254) NOT NULL CHECK (length(btrim(uploaded_by)) > 0),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX documents_created_at_idx ON documents(created_at DESC, id);
