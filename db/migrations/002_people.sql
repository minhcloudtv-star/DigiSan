CREATE TABLE teachers (
  id uuid PRIMARY KEY,
  organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE RESTRICT,
  name varchar(200) NOT NULL CHECK (length(btrim(name)) > 0),
  email varchar(254),
  CONSTRAINT teachers_email_not_blank CHECK (email IS NULL OR length(btrim(email)) > 0)
);
ALTER TABLE teachers ADD CONSTRAINT teachers_id_organization_unique UNIQUE (id, organization_id);
CREATE INDEX teachers_organization_id_idx ON teachers(organization_id);

CREATE TABLE classes (
  id uuid PRIMARY KEY,
  organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE RESTRICT,
  teacher_id uuid REFERENCES teachers(id) ON DELETE RESTRICT,
  name varchar(120) NOT NULL CHECK (length(btrim(name)) > 0),
  grade varchar(40) NOT NULL DEFAULT '',
  school_year varchar(20) NOT NULL DEFAULT '',
  CONSTRAINT classes_teacher_same_organization_fk FOREIGN KEY (teacher_id, organization_id)
    REFERENCES teachers(id, organization_id) DEFERRABLE INITIALLY IMMEDIATE
);
