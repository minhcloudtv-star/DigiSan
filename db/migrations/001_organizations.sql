CREATE TABLE organizations (
  id uuid PRIMARY KEY,
  code varchar(40) NOT NULL CHECK (code ~ '^[A-Z0-9_-]{1,40}$'),
  name varchar(200) NOT NULL CHECK (length(btrim(name)) > 0),
  type varchar(20) NOT NULL CHECK (type IN ('school', 'education_unit')),
  address varchar(500) NOT NULL DEFAULT '',
  CONSTRAINT organizations_code_unique UNIQUE (code)
);
