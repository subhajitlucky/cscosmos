CREATE TABLE IF NOT EXISTS cscosmos_users (
  id BIGSERIAL PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_login_at TIMESTAMPTZ
);

-- Google OAuth subject id, linked on first verified Google sign-in with the
-- same email. Existing magic-link users keep working.
ALTER TABLE cscosmos_users
  ADD COLUMN IF NOT EXISTS google_sub TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS cscosmos_users_google_sub_idx
  ON cscosmos_users (google_sub)
  WHERE google_sub IS NOT NULL;

CREATE TABLE IF NOT EXISTS cscosmos_login_tokens (
  id BIGSERIAL PRIMARY KEY,
  email TEXT NOT NULL,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TIMESTAMPTZ NOT NULL,
  used_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS cscosmos_login_tokens_email_idx
  ON cscosmos_login_tokens (email);

CREATE TABLE IF NOT EXISTS cscosmos_sessions (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES cscosmos_users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS cscosmos_sessions_user_idx
  ON cscosmos_sessions (user_id);

CREATE TABLE IF NOT EXISTS cscosmos_learning (
  user_id BIGINT PRIMARY KEY REFERENCES cscosmos_users(id) ON DELETE CASCADE,
  bookmarks TEXT[] NOT NULL DEFAULT '{}',
  completed TEXT[] NOT NULL DEFAULT '{}',
  visited JSONB NOT NULL DEFAULT '{}'::jsonb,
  notes JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE cscosmos_learning
  ADD COLUMN IF NOT EXISTS version INTEGER NOT NULL DEFAULT 0;


ALTER TABLE cscosmos_users
  ADD COLUMN IF NOT EXISTS leaderboard_opt_in BOOLEAN NOT NULL DEFAULT FALSE;

CREATE TABLE IF NOT EXISTS cscosmos_certificates (
  id UUID PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES cscosmos_users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  completed_count INTEGER NOT NULL,
  issued_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS cscosmos_certificates_user_idx
  ON cscosmos_certificates (user_id);

-- Verified assessment credentials share cscosmos_certificates with completion
-- certificates. Existing completion inserts keep working because the new
-- columns are nullable or defaulted.
ALTER TABLE cscosmos_certificates
  ADD COLUMN IF NOT EXISTS certificate_type TEXT NOT NULL DEFAULT 'completion';

ALTER TABLE cscosmos_certificates
  ADD COLUMN IF NOT EXISTS score INTEGER;

ALTER TABLE cscosmos_certificates
  ADD COLUMN IF NOT EXISTS max_score INTEGER;

ALTER TABLE cscosmos_certificates
  ADD COLUMN IF NOT EXISTS assessment_slug TEXT;

CREATE TABLE IF NOT EXISTS cscosmos_comments (
  id UUID PRIMARY KEY,
  topic_slug TEXT NOT NULL,
  user_id BIGINT NOT NULL REFERENCES cscosmos_users(id) ON DELETE CASCADE,
  body TEXT NOT NULL,
  hidden BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS cscosmos_comments_topic_idx
  ON cscosmos_comments (topic_slug, created_at);

CREATE TABLE IF NOT EXISTS cscosmos_rate_limits (
  key TEXT PRIMARY KEY,
  count INTEGER NOT NULL,
  reset_at TIMESTAMPTZ NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS cscosmos_rate_limits_reset_at_idx
  ON cscosmos_rate_limits (reset_at);

-- The app only talks to Postgres through its server-side role. Enable RLS so
-- browser-facing roles (e.g. Supabase anon/authenticated) have no access even
-- if default schema grants exist, and explicitly revoke their privileges when
-- those roles are present. Plain Postgres without those roles is unaffected.
ALTER TABLE cscosmos_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE cscosmos_login_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE cscosmos_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE cscosmos_learning ENABLE ROW LEVEL SECURITY;
ALTER TABLE cscosmos_certificates ENABLE ROW LEVEL SECURITY;
ALTER TABLE cscosmos_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE cscosmos_rate_limits ENABLE ROW LEVEL SECURITY;

DO $$
DECLARE
  role_name TEXT;
  seq_name TEXT;
BEGIN
  FOR role_name IN
    SELECT rolname FROM pg_roles WHERE rolname IN ('anon', 'authenticated')
  LOOP
    EXECUTE format(
      'REVOKE ALL PRIVILEGES ON TABLE cscosmos_users, cscosmos_login_tokens, cscosmos_sessions, cscosmos_learning, cscosmos_certificates, cscosmos_comments, cscosmos_rate_limits FROM %I',
      role_name
    );
    FOR seq_name IN
      SELECT s FROM unnest(ARRAY[
        'cscosmos_users_id_seq',
        'cscosmos_login_tokens_id_seq',
        'cscosmos_sessions_id_seq'
      ]) AS s
    LOOP
      IF to_regclass(seq_name) IS NOT NULL THEN
        EXECUTE format('REVOKE ALL PRIVILEGES ON SEQUENCE %I FROM %I', seq_name, role_name);
      END IF;
    END LOOP;
  END LOOP;
END
$$;

-- Classroom / Team Workspaces. Free and auth-gated at the application layer;
-- browser-facing roles have no table privileges (see RLS/revoke block below).
CREATE TABLE IF NOT EXISTS cscosmos_workspaces (
  id UUID PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  invite_code TEXT NOT NULL UNIQUE,
  owner_user_id BIGINT NOT NULL REFERENCES cscosmos_users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS cscosmos_workspaces_owner_idx
  ON cscosmos_workspaces (owner_user_id);

CREATE TABLE IF NOT EXISTS cscosmos_workspace_members (
  workspace_id UUID NOT NULL REFERENCES cscosmos_workspaces(id) ON DELETE CASCADE,
  user_id BIGINT NOT NULL REFERENCES cscosmos_users(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('owner', 'admin', 'member')),
  joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (workspace_id, user_id)
);

CREATE INDEX IF NOT EXISTS cscosmos_workspace_members_user_idx
  ON cscosmos_workspace_members (user_id);

CREATE INDEX IF NOT EXISTS cscosmos_workspace_members_workspace_idx
  ON cscosmos_workspace_members (workspace_id);

CREATE TABLE IF NOT EXISTS cscosmos_workspace_assignments (
  id UUID PRIMARY KEY,
  workspace_id UUID NOT NULL REFERENCES cscosmos_workspaces(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  topic_slugs TEXT[] NOT NULL DEFAULT '{}',
  due_at TIMESTAMPTZ,
  created_by BIGINT REFERENCES cscosmos_users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS cscosmos_workspace_assignments_workspace_idx
  ON cscosmos_workspace_assignments (workspace_id);

ALTER TABLE cscosmos_workspaces ENABLE ROW LEVEL SECURITY;
ALTER TABLE cscosmos_workspace_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE cscosmos_workspace_assignments ENABLE ROW LEVEL SECURITY;

DO $$
DECLARE
  role_name TEXT;
BEGIN
  FOR role_name IN
    SELECT rolname FROM pg_roles WHERE rolname IN ('anon', 'authenticated')
  LOOP
    EXECUTE format(
      'REVOKE ALL PRIVILEGES ON TABLE cscosmos_workspaces, cscosmos_workspace_members, cscosmos_workspace_assignments FROM %I',
      role_name
    );
  END LOOP;
END
$$;

-- ===== Public Skill Portfolio =====
-- Public Skill Portfolios. Free and auth-gated at the application layer;
-- browser-facing roles have no table privileges (see the RLS/revoke block below).
--
-- Idempotent: safe to apply repeatedly. Later merge this block into db/auth.sql
-- right after the cscosmos_users table (and add cscosmos_portfolios to the
-- existing RLS/REVOKE block there).
CREATE TABLE IF NOT EXISTS cscosmos_portfolios (
  user_id BIGINT PRIMARY KEY REFERENCES cscosmos_users(id) ON DELETE CASCADE,
  handle TEXT UNIQUE NOT NULL,
  display_name TEXT NOT NULL,
  headline TEXT,
  bio TEXT,
  show_mastery BOOLEAN NOT NULL DEFAULT TRUE,
  show_certificates BOOLEAN NOT NULL DEFAULT TRUE,
  show_reports BOOLEAN NOT NULL DEFAULT TRUE,
  show_notes BOOLEAN NOT NULL DEFAULT FALSE,
  featured_certificate_ids UUID[] NOT NULL DEFAULT '{}',
  report_links JSONB NOT NULL DEFAULT '[]'::jsonb,
  notes_snippet TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS cscosmos_portfolios_handle_idx
  ON cscosmos_portfolios (handle);

ALTER TABLE cscosmos_portfolios ENABLE ROW LEVEL SECURITY;

DO $$
DECLARE
  role_name TEXT;
BEGIN
  FOR role_name IN
    SELECT rolname FROM pg_roles WHERE rolname IN ('anon', 'authenticated')
  LOOP
    EXECUTE format(
      'REVOKE ALL PRIVILEGES ON TABLE cscosmos_portfolios FROM %I',
      role_name
    );
  END LOOP;
END
$$;

-- ===== Live Study Rooms =====
-- Live Study Rooms: free, guest-friendly synchronized study sessions.
-- Idempotent and Postgres 16 compatible. Safe to merge into db/auth.sql later.
-- The app talks to Postgres only through its server-side role; RLS is enabled
-- and browser-facing roles (anon/authenticated) are explicitly revoked below.

CREATE TABLE IF NOT EXISTS cscosmos_study_rooms (
  id UUID PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  topic_path TEXT NOT NULL,
  topic_title TEXT NOT NULL,
  topic_domain TEXT,
  host_token_hash TEXT NOT NULL,
  step_index INTEGER NOT NULL DEFAULT 0,
  step_count INTEGER NOT NULL DEFAULT 1,
  timer_duration_seconds INTEGER NOT NULL DEFAULT 1500,
  timer_started_at TIMESTAMPTZ,
  timer_remaining_seconds INTEGER NOT NULL DEFAULT 1500,
  timer_running BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ NOT NULL
);

CREATE INDEX IF NOT EXISTS cscosmos_study_rooms_expires_at_idx
  ON cscosmos_study_rooms (expires_at);

CREATE TABLE IF NOT EXISTS cscosmos_study_room_members (
  room_id UUID NOT NULL REFERENCES cscosmos_study_rooms(id) ON DELETE CASCADE,
  member_id TEXT NOT NULL,
  display_name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('host', 'member')),
  last_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (room_id, member_id)
);

CREATE INDEX IF NOT EXISTS cscosmos_study_room_members_room_seen_idx
  ON cscosmos_study_room_members (room_id, last_seen_at);

CREATE INDEX IF NOT EXISTS cscosmos_study_room_members_last_seen_idx
  ON cscosmos_study_room_members (last_seen_at);

CREATE TABLE IF NOT EXISTS cscosmos_study_room_messages (
  id BIGSERIAL PRIMARY KEY,
  room_id UUID NOT NULL REFERENCES cscosmos_study_rooms(id) ON DELETE CASCADE,
  member_id TEXT NOT NULL,
  display_name TEXT NOT NULL,
  body TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS cscosmos_study_room_messages_room_id_idx
  ON cscosmos_study_room_messages (room_id, id);

ALTER TABLE cscosmos_study_rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE cscosmos_study_room_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE cscosmos_study_room_messages ENABLE ROW LEVEL SECURITY;

DO $$
DECLARE
  role_name TEXT;
  seq_name TEXT;
BEGIN
  FOR role_name IN
    SELECT rolname FROM pg_roles WHERE rolname IN ('anon', 'authenticated')
  LOOP
    EXECUTE format(
      'REVOKE ALL PRIVILEGES ON TABLE cscosmos_study_rooms, cscosmos_study_room_members, cscosmos_study_room_messages FROM %I',
      role_name
    );
    FOR seq_name IN
      SELECT s FROM unnest(ARRAY[
        'cscosmos_study_room_messages_id_seq'
      ]) AS s
    LOOP
      IF to_regclass(seq_name) IS NOT NULL THEN
        EXECUTE format('REVOKE ALL PRIVILEGES ON SEQUENCE %I FROM %I', seq_name, role_name);
      END IF;
    END LOOP;
  END LOOP;
END
$$;
