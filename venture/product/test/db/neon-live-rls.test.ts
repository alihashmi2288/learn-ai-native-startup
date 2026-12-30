import { resolve } from "node:path";
import { randomUUID } from "node:crypto";
import { Client } from "pg";
import { describe, expect, it } from "vitest";
import { resolveDatabaseUrl, runMigrations } from "../../src/db/migrate.js";

const productDir = resolve(import.meta.dirname, "../..");
const liveDbUrl = resolveDatabaseUrl(productDir);

describe("Live Neon PostgreSQL 17 — Forced RLS & NOBYPASSRLS Proof", () => {
  it.skipIf(!liveDbUrl)(
    "enforces NOBYPASSRLS on scopebrim_app, isolates Company A vs Company B, and blocks audit mutations",
    async () => {
      expect(liveDbUrl).toBeTruthy();
      await runMigrations(liveDbUrl!, productDir);

      const client = new Client({ connectionString: liveDbUrl! });
      await client.connect();
      const suffix = randomUUID().slice(0, 8);
      const propId = `live-prop-${suffix}`;
      const auditId = `live-aud-${suffix}`;
      const orgA = `org-live-alpha-${suffix}`;
      const orgB = `org-live-beta-${suffix}`;

      try {
        // 1. Verify scopebrim_app role exists with rolbypassrls = false
        const roleRes = await client.query<{ rolname: string; rolbypassrls: boolean }>(
          "SELECT rolname, rolbypassrls FROM pg_roles WHERE rolname = 'scopebrim_app'"
        );
        expect(roleRes.rows).toEqual([{ rolname: "scopebrim_app", rolbypassrls: false }]);

        // 2. Verify FORCE ROW LEVEL SECURITY on all 6 core tables (incl. org_members)
        const rlsRes = await client.query<{ relname: string; relrowsecurity: boolean; relforcerowsecurity: boolean }>(
          `SELECT relname, relrowsecurity, relforcerowsecurity
           FROM pg_class
           WHERE relname IN ('proposals', 'dsor_audit', 'case_records', 'usage_events', 'passages', 'org_members')
           ORDER BY relname`
        );
        expect(rlsRes.rows).toHaveLength(6);
        for (const row of rlsRes.rows) {
          expect(row.relrowsecurity).toBe(true);
          expect(row.relforcerowsecurity).toBe(true);
        }

        // 3. Insert as Company A under scopebrim_app (NOBYPASSRLS)
        await client.query("BEGIN");
        await client.query("SET LOCAL ROLE scopebrim_app");
        await client.query("SELECT set_config('app.company_id', $1, true)", [orgA]);
        await client.query(
          `INSERT INTO proposals (proposal_id, company_id, client_ref, title, summary, currency, amount_minor, status, idempotency_key)
           VALUES ($1, $2, 'client-synth', 'Live RLS Test Proposal', 'Synthetic brief', 'USD', 330000, 'draft', $3)`,
          [propId, orgA, `idem-${suffix}`]
        );
        await client.query(
          `INSERT INTO dsor_audit (event_id, company_id, actor_id, operation, outcome, detail)
           VALUES ($1, $2, 'user-a', 'create_draft', 'APPLIED', 'Live RLS proof')`,
          [auditId, orgA]
        );
        const ownRead = await client.query("SELECT proposal_id FROM proposals WHERE proposal_id = $1", [propId]);
        expect(ownRead.rows).toHaveLength(1);
        await client.query("COMMIT");

        // 4. Company B under scopebrim_app sees ZERO rows from Company A
        await client.query("BEGIN");
        await client.query("SET LOCAL ROLE scopebrim_app");
        await client.query("SELECT set_config('app.company_id', $1, true)", [orgB]);
        const crossRead = await client.query("SELECT proposal_id FROM proposals WHERE proposal_id = $1", [propId]);
        expect(crossRead.rows).toHaveLength(0);
        const crossAudit = await client.query("SELECT event_id FROM dsor_audit WHERE event_id = $1", [auditId]);
        expect(crossAudit.rows).toHaveLength(0);
        await client.query("COMMIT");

        // 5. Append-only guard: scopebrim_app CANNOT update or delete dsor_audit
        await client.query("BEGIN");
        await client.query("SET LOCAL ROLE scopebrim_app");
        await client.query("SELECT set_config('app.company_id', $1, true)", [orgA]);
        await expect(
          client.query("DELETE FROM dsor_audit WHERE event_id = $1", [auditId])
        ).rejects.toThrow(/permission denied/i);
        await client.query("ROLLBACK");

        // 6. Live pgvector (1024-dim) forced-RLS proof: Company B has identical [1,0,...] vector,
        //    Company A queries with [1,0,...] and receives ZERO rows from Company B!
        const vec = `[1,${Array(1023).fill(0).join(",")}]`;
        const passBId = `live-pass-b-${suffix}`;
        await client.query("BEGIN");
        await client.query("SET LOCAL ROLE scopebrim_app");
        await client.query("SELECT set_config('app.company_id', $1, true)", [orgB]);
        await client.query(
          `INSERT INTO passages (passage_id, company_id, source_id, content_masked, embedding)
           VALUES ($1, $2, 'src-b', 'Company B secret policy [MASKED]', $3::vector)`,
          [passBId, orgB, vec]
        );
        await client.query("COMMIT");

        await client.query("BEGIN");
        await client.query("SET LOCAL ROLE scopebrim_app");
        await client.query("SELECT set_config('app.company_id', $1, true)", [orgA]);
        const vecSearch = await client.query(
          `SELECT passage_id FROM passages ORDER BY embedding <=> $1::vector LIMIT 5`,
          [vec]
        );
        expect(vecSearch.rows.filter((r) => r.passage_id === passBId)).toHaveLength(0);
        await client.query("COMMIT");
      } finally {
        // Ensure any aborted transaction is rolled back before cleanup as migration owner
        await client.query("ROLLBACK").catch(() => {});
        await client.query("DELETE FROM passages WHERE company_id IN ($1, $2)", [orgA, orgB]);
        await client.query("DELETE FROM proposals WHERE proposal_id = $1", [propId]);
        await client.query("DELETE FROM dsor_audit WHERE event_id = $1", [auditId]);
        await client.end();
      }
    },
    30_000
  );
});
