-- ScopePilot Step 5: Neon Postgres table with FORCED row-level security (RLS).
-- All rows below are synthetic (made up) test data.

-- 1. Restricted application role without BYPASSRLS (replace password outside Git).
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'scopepilot_app') THEN
    CREATE ROLE scopepilot_app LOGIN NOINHERIT NOBYPASSRLS;
  END IF;
END $$;

-- 2. Shared multi-tenant table.
CREATE TABLE IF NOT EXISTS notes (
  id BIGSERIAL PRIMARY KEY,
  company_id TEXT NOT NULL,
  body TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. Enable AND force RLS so even the table owner is subject to the policy.
ALTER TABLE notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE notes FORCE ROW LEVEL SECURITY;

-- 4. Policy: every read and write must match the transaction-local app.company_id.
--    When app.company_id is unset or empty, NULLIF returns NULL, so no row matches.
DROP POLICY IF EXISTS notes_tenant_isolation ON notes;
CREATE POLICY notes_tenant_isolation ON notes
  USING (company_id = NULLIF(current_setting('app.company_id', true), ''))
  WITH CHECK (company_id = NULLIF(current_setting('app.company_id', true), ''));

-- 5. Least-privilege grants for the Worker role.
GRANT SELECT, INSERT ON notes TO scopepilot_app;
GRANT USAGE, SELECT ON SEQUENCE notes_id_seq TO scopepilot_app;

-- 6. Seed two synthetic companies (run inside admin session before testing as scopepilot_app).
INSERT INTO notes (company_id, body) VALUES
  ('company-a', 'ScopePilot note for Company A: 5-page Next.js site in USD'),
  ('company-a', 'ScopePilot note for Company A: max 2 revision rounds'),
  ('company-b', 'ScopePilot note for Company B: AED e-commerce storefront (CONFIDENTIAL)');
