CREATE SCHEMA IF NOT EXISTS attendance_private;
REVOKE ALL ON SCHEMA attendance_private FROM PUBLIC;
CREATE TABLE IF NOT EXISTS attendance_private.users (
  id uuid PRIMARY KEY, email text NOT NULL UNIQUE, password text NOT NULL,
  role text NOT NULL DEFAULT 'user' CHECK (role IN ('user','admin')),
  suspended boolean NOT NULL DEFAULT false,
  target integer NOT NULL DEFAULT 75 CHECK (target BETWEEN 1 AND 100),
  created_at timestamptz NOT NULL DEFAULT current_timestamp
);
CREATE TABLE IF NOT EXISTS attendance_private.sessions (
  token_hash text PRIMARY KEY, user_id uuid NOT NULL REFERENCES attendance_private.users(id) ON DELETE CASCADE,
  expires bigint NOT NULL
);
CREATE INDEX IF NOT EXISTS attendance_sessions_user ON attendance_private.sessions(user_id);
CREATE INDEX IF NOT EXISTS attendance_sessions_expires ON attendance_private.sessions(expires);
CREATE TABLE IF NOT EXISTS attendance_private.semesters (
  owner uuid NOT NULL REFERENCES attendance_private.users(id) ON DELETE CASCADE, id uuid NOT NULL, name text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT current_timestamp, PRIMARY KEY(owner,id)
);
ALTER TABLE attendance_private.semesters
  ADD COLUMN IF NOT EXISTS start_month text,
  ADD COLUMN IF NOT EXISTS end_month text;
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_catalog.pg_constraint
    WHERE conrelid = 'attendance_private.semesters'::regclass AND conname = 'semester_month_range'
  ) THEN
    ALTER TABLE attendance_private.semesters ADD CONSTRAINT semester_month_range CHECK (
      (start_month IS NULL AND end_month IS NULL) OR
      (start_month IS NOT NULL AND end_month IS NOT NULL AND
       start_month ~ '^[0-9]{4}-(0[1-9]|1[0-2])$' AND end_month ~ '^[0-9]{4}-(0[1-9]|1[0-2])$' AND
       start_month !~ '^0000-' AND end_month !~ '^0000-' AND start_month <= end_month)
    );
  END IF;
END
$$;
-- Backfill only when installing the column, not whenever the app starts.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_catalog.pg_attribute
    WHERE attrelid = 'attendance_private.semesters'::regclass AND attname = 'is_active'
      AND NOT attisdropped
  ) THEN
    ALTER TABLE attendance_private.semesters ADD COLUMN is_active boolean NOT NULL DEFAULT false;
    WITH latest AS (
      SELECT DISTINCT ON (owner) owner, id
      FROM attendance_private.semesters
      ORDER BY owner, created_at DESC, id DESC
    )
    UPDATE attendance_private.semesters s SET is_active = true
    FROM latest WHERE s.owner = latest.owner AND s.id = latest.id;
  END IF;
END
$$;
CREATE UNIQUE INDEX IF NOT EXISTS attendance_semesters_one_active
  ON attendance_private.semesters (owner) WHERE is_active;
CREATE TABLE IF NOT EXISTS attendance_private.subjects (
  owner uuid NOT NULL, id uuid NOT NULL, semester_id uuid NOT NULL, name text NOT NULL,
  target integer CHECK (target BETWEEN 1 AND 100),
  PRIMARY KEY(owner,id), FOREIGN KEY(owner,semester_id) REFERENCES attendance_private.semesters(owner,id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS attendance_private.entries (
  owner uuid NOT NULL, id uuid NOT NULL, subject_id uuid NOT NULL, lesson_date date NOT NULL,
  status text NOT NULL CHECK(status IN ('present','absent')), created_at timestamptz NOT NULL DEFAULT current_timestamp,
  PRIMARY KEY(owner,id), FOREIGN KEY(owner,subject_id) REFERENCES attendance_private.subjects(owner,id) ON DELETE CASCADE
);
-- Keep all historically stored lessons. On first install, the oldest lesson
-- per subject/date remains regular, and records formerly counted twice become extras.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_catalog.pg_attribute
    WHERE attrelid = 'attendance_private.entries'::regclass AND attname = 'is_extra'
      AND NOT attisdropped
  ) THEN
    ALTER TABLE attendance_private.entries ADD COLUMN is_extra boolean NOT NULL DEFAULT false;
    WITH ranked AS (
      SELECT owner,id,row_number() OVER (
        PARTITION BY owner,subject_id,lesson_date ORDER BY created_at,id
      ) AS lesson_number
      FROM attendance_private.entries
    )
    UPDATE attendance_private.entries e SET is_extra = true
    FROM ranked WHERE (e.owner,e.id)=(ranked.owner,ranked.id) AND ranked.lesson_number > 1;
  END IF;
END
$$;
CREATE UNIQUE INDEX IF NOT EXISTS attendance_entries_one_regular
  ON attendance_private.entries (owner,subject_id,lesson_date) WHERE NOT is_extra;
CREATE INDEX IF NOT EXISTS attendance_entries_owner_date ON attendance_private.entries(owner,lesson_date DESC);
CREATE INDEX IF NOT EXISTS attendance_subjects_semester ON attendance_private.subjects(owner,semester_id);
CREATE INDEX IF NOT EXISTS attendance_entries_subject ON attendance_private.entries(owner,subject_id);
-- The server's table-owner SQL connection bypasses RLS; other roles get no policies.
ALTER TABLE attendance_private.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE attendance_private.sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE attendance_private.semesters ENABLE ROW LEVEL SECURITY;
ALTER TABLE attendance_private.subjects ENABLE ROW LEVEL SECURITY;
ALTER TABLE attendance_private.entries ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON ALL TABLES IN SCHEMA attendance_private FROM PUBLIC;
DO $$
DECLARE app_role name;
BEGIN
  FOR app_role IN SELECT rolname FROM pg_catalog.pg_roles WHERE rolname IN ('anon','authenticated','service_role')
  LOOP
    EXECUTE format('REVOKE ALL ON SCHEMA attendance_private FROM %I', app_role);
    EXECUTE format('REVOKE ALL ON ALL TABLES IN SCHEMA attendance_private FROM %I', app_role);
  END LOOP;
END
$$;
