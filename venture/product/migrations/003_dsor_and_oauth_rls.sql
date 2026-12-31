-- Migration 003: Full DSoR Persistence, Per-User Auth Credentials, & Single-Use OAuth 2.1 Codes
-- Target: Neon PostgreSQL 18 (under FORCE ROW LEVEL SECURITY + NOBYPASSRLS scopebrim_app)
-- Safe to re-run (idempotent).

-- 1. Extend proposals table so NativeNeonProposalAdapter maps 1:1 to ProposalRecord
ALTER TABLE proposals ADD COLUMN IF NOT EXISTS attachment_hash TEXT NULL;
ALTER TABLE proposals ADD COLUMN IF NOT EXISTS proposal_date TEXT NOT NULL DEFAULT '';
ALTER TABLE proposals ADD COLUMN IF NOT EXISTS exclusions JSONB NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE proposals ADD COLUMN IF NOT EXISTS ksor_rules_cited JSONB NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE proposals ADD COLUMN IF NOT EXISTS version INT NOT NULL DEFAULT 1;
ALTER TABLE proposals ADD COLUMN IF NOT EXISTS approved_by TEXT NULL;
ALTER TABLE proposals ADD COLUMN IF NOT EXISTS decision_reason TEXT NULL;
ALTER TABLE proposals ADD COLUMN IF NOT EXISTS possible_duplicate_of TEXT NULL;

-- 2. Extend dsor_audit with idempotency_key & rules_cited for DSoR contract parity
ALTER TABLE dsor_audit ADD COLUMN IF NOT EXISTS idempotency_key TEXT NULL;
ALTER TABLE dsor_audit ADD COLUMN IF NOT EXISTS rules_cited JSONB NOT NULL DEFAULT '[]'::jsonb;

-- 3. DSoR append-only decisions table (decision recorded BEFORE answering — DSOR-EXE-02)
CREATE TABLE IF NOT EXISTS dsor_decisions (
  decision_id TEXT PRIMARY KEY,
  company_id TEXT NOT NULL,
  actor_id TEXT NOT NULL,
  operation TEXT NOT NULL,
  allowed BOOLEAN NOT NULL,
  reason TEXT NOT NULL,
  rules_checked JSONB NOT NULL DEFAULT '[]'::jsonb,
  occurred_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. DSoR append-only intents table (intent recorded BEFORE side effect — DSOR-EXE-05)
CREATE TABLE IF NOT EXISTS dsor_intents (
  intent_id TEXT PRIMARY KEY,
  company_id TEXT NOT NULL,
  idempotency_key TEXT NOT NULL,
  operation TEXT NOT NULL,
  target_id TEXT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE dsor_decisions ENABLE ROW LEVEL SECURITY;
ALTER TABLE dsor_decisions FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS dsor_decisions_tenant_isolation ON dsor_decisions;
CREATE POLICY dsor_decisions_tenant_isolation ON dsor_decisions
  USING (company_id = current_setting('app.company_id', true))
  WITH CHECK (company_id = current_setting('app.company_id', true));

ALTER TABLE dsor_intents ENABLE ROW LEVEL SECURITY;
ALTER TABLE dsor_intents FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS dsor_intents_tenant_isolation ON dsor_intents;
CREATE POLICY dsor_intents_tenant_isolation ON dsor_intents
  USING (company_id = current_setting('app.company_id', true))
  WITH CHECK (company_id = current_setting('app.company_id', true));

GRANT SELECT, INSERT ON dsor_decisions, dsor_intents TO scopebrim_app;
REVOKE UPDATE, DELETE ON dsor_decisions, dsor_intents FROM scopebrim_app;

-- 5. Per-user email + PBKDF2-SHA256 password_hash on org_members (eliminates shared passcode!)
ALTER TABLE org_members ADD COLUMN IF NOT EXISTS email TEXT NULL;
ALTER TABLE org_members ADD COLUMN IF NOT EXISTS password_hash TEXT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS org_members_email_lower_uniq
  ON org_members (lower(email))
  WHERE email IS NOT NULL;

-- Security-definer lookup for OAuth login by verified email ONLY (never accepts company_id!)
-- Returns at most one row matching exact email so login derives company_id strictly from DB.
CREATE OR REPLACE FUNCTION lookup_member_for_login(p_email TEXT)
RETURNS TABLE (
  company_id TEXT,
  user_id TEXT,
  role TEXT,
  active BOOLEAN,
  password_hash TEXT
)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT m.company_id, m.user_id, m.role, m.active, m.password_hash
  FROM org_members m
  WHERE lower(m.email) = lower(p_email)
  LIMIT 1;
$$;

REVOKE ALL ON FUNCTION lookup_member_for_login(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION lookup_member_for_login(TEXT) TO scopebrim_app;

-- 6. Single-use OAuth 2.1 authorization codes (prevents replay inside 5-min TTL!)
CREATE TABLE IF NOT EXISTS oauth_auth_codes (
  code_hash TEXT PRIMARY KEY,
  company_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  consumed_at TIMESTAMPTZ NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE oauth_auth_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE oauth_auth_codes FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS oauth_auth_codes_tenant_isolation ON oauth_auth_codes;
CREATE POLICY oauth_auth_codes_tenant_isolation ON oauth_auth_codes
  USING (company_id = current_setting('app.company_id', true))
  WITH CHECK (company_id = current_setting('app.company_id', true));

GRANT SELECT, INSERT, UPDATE ON oauth_auth_codes TO scopebrim_app;
REVOKE DELETE ON oauth_auth_codes FROM scopebrim_app;
