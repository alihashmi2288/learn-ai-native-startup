import { resolve } from "node:path";
import { randomUUID } from "node:crypto";
import { Client } from "pg";
import { describe, expect, it } from "vitest";
import { hashPassword, verifyPassword } from "../../src/auth/password.js";
import { resolveDatabaseUrl, runMigrations } from "../../src/db/migrate.js";
import {
  NativeNeonProposalAdapter,
  createNeonHttpExecutor,
} from "../../src/dsor/adapters/native-neon.js";
import { DsorDoor } from "../../src/dsor/door.js";
import {
  consumeNeonAuthCode,
  insertNeonAuthCode,
  queryNeonMemberByEmail,
} from "../../src/index.js";

const productDir = resolve(import.meta.dirname, "../..");
const liveDbUrl = resolveDatabaseUrl(productDir);

describe("Live Neon PostgreSQL 18 — Forced RLS, NOBYPASSRLS, NativeNeonAdapter & Single-Use OAuth Proof", () => {
  it.skipIf(!liveDbUrl)(
    "enforces NOBYPASSRLS on scopebrim_app across all 9 tables, runs live NativeNeonProposalAdapter DSoR round-trip, and blocks OAuth code replay",
    async () => {
      expect(liveDbUrl).toBeTruthy();
      await runMigrations(liveDbUrl!, productDir);

      const client = new Client({ connectionString: liveDbUrl! });
      await client.connect();
      const suffix = randomUUID().slice(0, 8);
      const orgA = `org-live-alpha-${suffix}`;
      const orgB = `org-live-beta-${suffix}`;
      const emailA = `owner-${suffix}@alpha.example`;
      const codeHash = `hash-${suffix}`;

      try {
        // 1. Verify scopebrim_app role exists with rolbypassrls = false
        const roleRes = await client.query<{ rolname: string; rolbypassrls: boolean }>(
          "SELECT rolname, rolbypassrls FROM pg_roles WHERE rolname = 'scopebrim_app'"
        );
        expect(roleRes.rows).toEqual([{ rolname: "scopebrim_app", rolbypassrls: false }]);

        // 2. Verify FORCE ROW LEVEL SECURITY on all 9 core tables (incl. dsor_decisions, dsor_intents, oauth_auth_codes)
        const rlsRes = await client.query<{ relname: string; relrowsecurity: boolean; relforcerowsecurity: boolean }>(
          `SELECT relname, relrowsecurity, relforcerowsecurity
           FROM pg_class
           WHERE relname IN (
             'proposals', 'dsor_audit', 'dsor_decisions', 'dsor_intents',
             'case_records', 'usage_events', 'passages', 'org_members', 'oauth_auth_codes'
           )
           ORDER BY relname`
        );
        expect(rlsRes.rows).toHaveLength(9);
        for (const row of rlsRes.rows) {
          expect(row.relrowsecurity).toBe(true);
          expect(row.relforcerowsecurity).toBe(true);
        }

        // 3. Live NativeNeonProposalAdapter + DsorDoor round-trip over Neon Serverless HTTP SQL!
        const livePort = new NativeNeonProposalAdapter(createNeonHttpExecutor(liveDbUrl!));
        const liveDoor = new DsorDoor(livePort, { allowDraftKsorInSandbox: true });
        const ctxA = { companyId: orgA, userId: "user-a", role: "owner" as const, verifiedToken: true as const };
        const ctxB = { companyId: orgB, userId: "user-b", role: "owner" as const, verifiedToken: true as const };

        const created = await liveDoor.createProposalDraft(ctxA, {
          clientRef: "client-live-neon",
          title: "Live NativeNeonAdapter Proposal",
          summary: "Real PostgreSQL 18 parameterized DSoR insert",
          proposalDate: "2026-12-31",
          total: { amountMinor: "330000", currency: "USD" },
          exclusions: ["Hosting"],
          ksorRulesCited: [{ id: "rule-02", version: "1.0.0", status: "draft" }],
          idempotencyKey: `idem-live-${suffix}`,
        });
        expect(created.status).toBe("APPLIED");
        expect(created.data?.proposalId).toBeTruthy();

        // Company A sees its proposal, decisions, intents, & audit; Company B sees ZERO rows belonging to Company A!
        expect((await liveDoor.listProposals(ctxA)).data?.length).toBe(1);
        expect((await liveDoor.listProposals(ctxB)).data?.length).toBe(0);
        const decA = await livePort.listDecisions(ctxA);
        const decB = await livePort.listDecisions(ctxB);
        expect(decA.length).toBeGreaterThanOrEqual(1);
        expect(decB.every((d) => d.companyId === orgB)).toBe(true);
        expect(decB.some((d) => d.decisionId === created.decisionId)).toBe(false);
        expect((await livePort.listIntents(ctxA)).length).toBe(1);
        expect((await livePort.listIntents(ctxB)).length).toBe(0);
        const audB = await livePort.listAudit(ctxB);
        expect(audB.every((a) => a.companyId === orgB)).toBe(true);
        expect(audB.some((a) => a.eventId === created.auditEventId)).toBe(false);

        // Append-only guard on live dsor_audit
        await expect(livePort.attemptMutateAudit(ctxA, created.auditEventId)).rejects.toThrow(/permission denied|NEON_SQL_ERROR/i);

        // 4. Live per-user password lookup + single-use OAuth 2.1 code consumption
        const passHash = await hashPassword("LiveTestPass#2026!");
        await client.query(
          `INSERT INTO org_members (company_id, user_id, role, active, email, password_hash)
           VALUES ($1, 'user-a', 'owner', true, $2, $3)`,
          [orgA, emailA, passHash]
        );
        const found = await queryNeonMemberByEmail(liveDbUrl!, emailA);
        expect(found?.company_id).toBe(orgA);
        expect(await verifyPassword("LiveTestPass#2026!", found?.password_hash)).toBe(true);
        expect(await verifyPassword("WrongPass", found?.password_hash)).toBe(false);

        await insertNeonAuthCode(liveDbUrl!, orgA, "user-a", codeHash, new Date(Date.now() + 60_000).toISOString());
        expect(await consumeNeonAuthCode(liveDbUrl!, orgB, codeHash)).toBe(false); // Wrong tenant blocked by RLS!
        expect(await consumeNeonAuthCode(liveDbUrl!, orgA, codeHash)).toBe(true);  // First redemption succeeds
        expect(await consumeNeonAuthCode(liveDbUrl!, orgA, codeHash)).toBe(false); // Replay rejected!

        // 5. Live pgvector (1024-dim) forced-RLS proof: Company A sees ZERO rows from Company B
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
        await client.query("ROLLBACK").catch(() => {});
        await client.query("DELETE FROM oauth_auth_codes WHERE company_id IN ($1, $2)", [orgA, orgB]);
        await client.query("DELETE FROM org_members WHERE company_id IN ($1, $2)", [orgA, orgB]);
        await client.query("DELETE FROM passages WHERE company_id IN ($1, $2)", [orgA, orgB]);
        await client.query("DELETE FROM proposals WHERE company_id IN ($1, $2)", [orgA, orgB]);
        await client.query("DELETE FROM dsor_decisions WHERE company_id IN ($1, $2)", [orgA, orgB]);
        await client.query("DELETE FROM dsor_intents WHERE company_id IN ($1, $2)", [orgA, orgB]);
        await client.query("DELETE FROM dsor_audit WHERE company_id IN ($1, $2)", [orgA, orgB]);
        await client.end();
      }
    },
    45_000
  );
});
