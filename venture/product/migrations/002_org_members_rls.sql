-- Migration 002: Live Organization Membership Table with Forced RLS (Step 20 / Step 24)
-- Enables immediate per-request revocation on live Cloudflare Workers (`/mcp` & `/api/v1/*`).
-- Safe to re-run (idempotent).

CREATE TABLE IF NOT EXISTS org_members (
  company_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('owner', 'reviewer', 'viewer')),
  active BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (company_id, user_id)
);

ALTER TABLE org_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE org_members FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS org_members_tenant_isolation ON org_members;
CREATE POLICY org_members_tenant_isolation ON org_members
  USING (company_id = current_setting('app.company_id', true))
  WITH CHECK (company_id = current_setting('app.company_id', true));

-- Runtime app role can ONLY read membership inside its own tenant (cannot self-promote!)
GRANT SELECT ON org_members TO scopebrim_app;
