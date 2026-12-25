-- Run as the database owner. The application connects as core_app only.
DO $$ BEGIN IF current_setting('server_encoding') <> 'UTF8' THEN RAISE EXCEPTION 'Database must use UTF8 encoding (needed for Tamil)'; END IF; END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname='core_app') THEN CREATE ROLE core_app LOGIN; END IF;
END $$;

CREATE TABLE users (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  username text NOT NULL UNIQUE,
  pw_hash text NOT NULL,
  role text NOT NULL CHECK (role IN ('io','admin')),
  active boolean NOT NULL DEFAULT true,
  failed int NOT NULL DEFAULT 0,
  blocked_until timestamptz
);
CREATE TABLE sessions (
  token_hash text PRIMARY KEY,
  user_id bigint NOT NULL REFERENCES users(id),
  last_seen timestamptz NOT NULL DEFAULT now(),
  locked boolean NOT NULL DEFAULT false
);
CREATE TABLE cases (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  owner_id bigint NOT NULL REFERENCES users(id),
  crime_no text NOT NULL, incident_date date NOT NULL,
  station text NOT NULL, district text NOT NULL, description text NOT NULL,
  status text NOT NULL DEFAULT 'open',
  folder_path text,
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE audit_log (
  seq bigint PRIMARY KEY,
  at timestamptz NOT NULL,
  user_id bigint, username text, machine text NOT NULL,
  action text NOT NULL, case_id bigint, file_ref text,
  prev_hash text NOT NULL, hash text NOT NULL
);

CREATE FUNCTION audit_row_hash(r audit_log) RETURNS text LANGUAGE sql STABLE AS $$
  SELECT encode(sha256(convert_to(jsonb_build_array(r.seq, extract(epoch FROM r.at), r.user_id,
    r.username, r.machine, r.action, r.case_id, r.file_ref, r.prev_hash)::text,'UTF8')),'hex')
$$;
CREATE FUNCTION audit_chain() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE last audit_log;
BEGIN
  PERFORM pg_advisory_xact_lock(4711);
  SELECT * INTO last FROM audit_log ORDER BY seq DESC LIMIT 1;
  NEW.seq := coalesce(last.seq,0)+1;
  NEW.at := clock_timestamp();
  NEW.prev_hash := coalesce(last.hash,'');
  NEW.hash := audit_row_hash(NEW);
  RETURN NEW;
END $$;
CREATE TRIGGER audit_chain BEFORE INSERT ON audit_log FOR EACH ROW EXECUTE FUNCTION audit_chain();
CREATE FUNCTION audit_readonly() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN RAISE EXCEPTION 'audit_log is append-only'; END $$;
CREATE TRIGGER audit_no_change BEFORE UPDATE OR DELETE OR TRUNCATE ON audit_log
  FOR EACH STATEMENT EXECUTE FUNCTION audit_readonly();

GRANT SELECT, INSERT, UPDATE ON users, cases TO core_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON sessions TO core_app;
GRANT SELECT, INSERT ON audit_log TO core_app;
