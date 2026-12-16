CREATE TABLE IF NOT EXISTS cscosmos_users (
  id BIGSERIAL PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_login_at TIMESTAMPTZ
);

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
