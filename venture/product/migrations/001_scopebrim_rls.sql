-- Migration 001: ScopeBrim Core Multi-Tenant Tables, Forced RLS, and NOBYPASSRLS App Role
-- Target: Neon PostgreSQL 17 (with pgvector)
-- Safe to re-run (idempotent).

CREATE EXTENSION IF NOT EXISTS vector;

-- Dedicated least-privilege application role (strictly NOBYPASSRLS)
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'scopebrim_app') THEN
    CREATE ROLE scopebrim_app NOLOGIN NOBYPASSRLS;
  END IF;
  EXECUTE format('GRANT scopebrim_app TO %I', current_user);
END
$$;

-- 1. Proposals (DSoR-governed records)
CREATE TABLE IF NOT EXISTS proposals (
  proposal_id TEXT PRIMARY KEY,
  company_id TEXT NOT NULL,
  client_ref TEXT NOT NULL,
  title TEXT NOT NULL,
  summary TEXT NOT NULL,
  currency TEXT NOT NULL CHECK (currency IN ('USD', 'AED', 'PKR')),
  amount_minor BIGINT NOT NULL CHECK (amount_minor >= 0),
  status TEXT NOT NULL,
  idempotency_key TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (company_id, idempotency_key)
);

-- 2. DSoR append-only audit log
CREATE TABLE IF NOT EXISTS dsor_audit (
  event_id TEXT PRIMARY KEY,
  company_id TEXT NOT NULL,
  actor_id TEXT NOT NULL,
  operation TEXT NOT NULL,
  outcome TEXT NOT NULL,
  detail TEXT NOT NULL,
  occurred_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. SSoR append-only case records
CREATE TABLE IF NOT EXISTS case_records (
  record_id TEXT PRIMARY KEY,
  company_id TEXT NOT NULL,
  matter_id TEXT NOT NULL,
  trust_origin TEXT NOT NULL,
  payload_summary TEXT NOT NULL,
  supersedes_id TEXT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Usage events (correlation ID + metered accepted results)
CREATE TABLE IF NOT EXISTS usage_events (
  event_id TEXT PRIMARY KEY,
  company_id TEXT NOT NULL,
  correlation_id TEXT NOT NULL,
  worker_id TEXT NOT NULL,
  accepted BOOLEAN NOT NULL DEFAULT FALSE,
  cost_micros BIGINT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Masked pgvector passages (Step 32)
CREATE TABLE IF NOT EXISTS passages (
  passage_id TEXT PRIMARY KEY,
  company_id TEXT NOT NULL,
  source_id TEXT NOT NULL,
  content_masked TEXT NOT NULL,
  embedding vector(1024),
  last_synced_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Enable & FORCE Row Level Security on every tenant table
ALTER TABLE proposals ENABLE ROW LEVEL SECURITY;
ALTER TABLE proposals FORCE ROW LEVEL SECURITY;

ALTER TABLE dsor_audit ENABLE ROW LEVEL SECURITY;
ALTER TABLE dsor_audit FORCE ROW LEVEL SECURITY;

ALTER TABLE case_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE case_records FORCE ROW LEVEL SECURITY;

ALTER TABLE usage_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE usage_events FORCE ROW LEVEL SECURITY;

ALTER TABLE passages ENABLE ROW LEVEL SECURITY;
ALTER TABLE passages FORCE ROW LEVEL SECURITY;

-- Tenant isolation policies (company_id taken strictly from transaction set_config)
DROP POLICY IF EXISTS proposals_tenant_isolation ON proposals;
CREATE POLICY proposals_tenant_isolation ON proposals
  USING (company_id = current_setting('app.company_id', true))
  WITH CHECK (company_id = current_setting('app.company_id', true));

DROP POLICY IF EXISTS dsor_audit_tenant_isolation ON dsor_audit;
CREATE POLICY dsor_audit_tenant_isolation ON dsor_audit
  USING (company_id = current_setting('app.company_id', true))
  WITH CHECK (company_id = current_setting('app.company_id', true));

DROP POLICY IF EXISTS case_records_tenant_isolation ON case_records;
CREATE POLICY case_records_tenant_isolation ON case_records
  USING (company_id = current_setting('app.company_id', true))
  WITH CHECK (company_id = current_setting('app.company_id', true));

DROP POLICY IF EXISTS usage_events_tenant_isolation ON usage_events;
CREATE POLICY usage_events_tenant_isolation ON usage_events
  USING (company_id = current_setting('app.company_id', true))
  WITH CHECK (company_id = current_setting('app.company_id', true));

DROP POLICY IF EXISTS passages_tenant_isolation ON passages;
CREATE POLICY passages_tenant_isolation ON passages
  USING (company_id = current_setting('app.company_id', true))
  WITH CHECK (company_id = current_setting('app.company_id', true));

-- Least-privilege grants for scopebrim_app (append-only on dsor_audit and case_records!)
GRANT USAGE ON SCHEMA public TO scopebrim_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON proposals, usage_events, passages TO scopebrim_app;
GRANT SELECT, INSERT ON dsor_audit, case_records TO scopebrim_app;
REVOKE UPDATE, DELETE ON dsor_audit, case_records FROM scopebrim_app;
