import { describe, expect, it } from "vitest";
import { FakeProposalAdapter } from "../../src/dsor/adapters/fake.js";
import {
  NativeNeonProposalAdapter,
  type DbProposalRow,
  type NeonSqlExecutor,
} from "../../src/dsor/adapters/native-neon.js";
import { DsorDoor } from "../../src/dsor/door.js";
import type { Currency, ProposalPort, ProposalStatus, TenantContext } from "../../src/dsor/types.js";

/**
 * Offline RLS-enforcing PostgreSQL SQL simulator backing NativeNeonProposalAdapter
 * using the EXACT same table names (`proposals`, `dsor_decisions`, `dsor_intents`,
 * `dsor_audit`) and parameterized column bindings as live Neon PostgreSQL 18.
 */
function createOfflineNeonRlsSimulator(): NeonSqlExecutor {
  const proposals = new Map<string, DbProposalRow>();
  const decisions: Array<{
    decision_id: string;
    company_id: string;
    actor_id: string;
    operation: string;
    allowed: boolean;
    reason: string;
    rules_checked: string;
    occurred_at: string;
  }> = [];
  const intents: Array<{
    intent_id: string;
    company_id: string;
    idempotency_key: string;
    operation: string;
    target_id: string | null;
    created_at: string;
  }> = [];
  const audits: Array<{
    event_id: string;
    company_id: string;
    actor_id: string;
    operation: string;
    outcome: string;
    idempotency_key: string | null;
    detail: string;
    rules_cited: string;
    occurred_at: string;
  }> = [];

  return {
    async withTenantTx<T>(
      companyId: string,
      fn: (tx: { query<R>(sql: string, params?: readonly unknown[]): Promise<readonly R[]> }) => Promise<T>
    ): Promise<T> {
      const tx = {
        async query<R>(sql: string, params: readonly unknown[] = []): Promise<readonly R[]> {
          const norm = sql.replace(/\s+/g, " ").trim();
          if (norm.includes("FROM proposals WHERE company_id = $1 ORDER BY")) {
            return [...proposals.values()].filter((p) => p.company_id === companyId) as R[];
          }
          if (norm.includes("FROM proposals WHERE company_id = $1 AND proposal_id = $2")) {
            const p = proposals.get(String(params[1]));
            return (p && p.company_id === companyId ? [p] : []) as R[];
          }
          if (norm.includes("FROM proposals WHERE company_id = $1 AND idempotency_key = $2")) {
            const found = [...proposals.values()].find(
              (p) => p.company_id === companyId && p.idempotency_key === String(params[1])
            );
            return (found ? [found] : []) as R[];
          }
          if (norm.includes("FROM proposals WHERE company_id = $1 AND (($2::text IS NOT NULL AND attachment_hash")) {
            const [, hash, clientRef, date, amountMinor, currency] = params;
            const found = [...proposals.values()].find((p) => {
              if (p.company_id !== companyId) return false;
              if (hash && p.attachment_hash === String(hash)) return true;
              return (
                p.client_ref.toLowerCase() === String(clientRef).toLowerCase() &&
                p.proposal_date === String(date) &&
                String(p.amount_minor) === String(amountMinor) &&
                p.currency === String(currency)
              );
            });
            return (found ? [found] : []) as R[];
          }
          if (norm.startsWith("INSERT INTO proposals (")) {
            const [
              proposal_id,
              row_company_id,
              client_ref,
              title,
              summary,
              attachment_hash,
              proposal_date,
              currency,
              amount_minor,
              status,
              exclusions,
              ksor_rules_cited,
              idempotency_key,
              version,
              created_at,
              possible_duplicate_of,
            ] = params;
            if (String(row_company_id) !== companyId) throw new Error("RLS_VIOLATION");
            const row: DbProposalRow = Object.freeze({
              proposal_id: String(proposal_id),
              company_id: String(row_company_id),
              client_ref: String(client_ref),
              title: String(title),
              summary: String(summary),
              attachment_hash: attachment_hash ? String(attachment_hash) : null,
              proposal_date: String(proposal_date),
              currency: currency as Currency,
              amount_minor: String(amount_minor),
              status: status as ProposalStatus,
              exclusions: String(exclusions),
              ksor_rules_cited: String(ksor_rules_cited),
              idempotency_key: String(idempotency_key),
              version: Number(version),
              created_at: String(created_at),
              approved_by: null,
              decision_reason: null,
              possible_duplicate_of: possible_duplicate_of ? String(possible_duplicate_of) : null,
            });
            proposals.set(row.proposal_id, row);
            return [] as R[];
          }
          if (norm.startsWith("UPDATE proposals SET status = $1")) {
            const [status, actorId, reason, , proposalId] = params;
            const existing = proposals.get(String(proposalId));
            if (!existing || existing.company_id !== companyId) return [] as R[];
            const updated: DbProposalRow = Object.freeze({
              ...existing,
              status: status as ProposalStatus,
              version: Number(existing.version ?? 1) + 1,
              approved_by: status === "approved" ? String(actorId) : (existing.approved_by ?? null),
              decision_reason: reason ? String(reason) : (existing.decision_reason ?? null),
            });
            proposals.set(updated.proposal_id, updated);
            return [updated] as R[];
          }
          if (norm.startsWith("INSERT INTO dsor_decisions (")) {
            const [decision_id, row_company_id, actor_id, operation, allowed, reason, rules_checked, occurred_at] =
              params;
            if (String(row_company_id) !== companyId) throw new Error("RLS_VIOLATION");
            decisions.push({
              decision_id: String(decision_id),
              company_id: String(row_company_id),
              actor_id: String(actor_id),
              operation: String(operation),
              allowed: Boolean(allowed),
              reason: String(reason),
              rules_checked: String(rules_checked),
              occurred_at: String(occurred_at),
            });
            return [] as R[];
          }
          if (norm.startsWith("INSERT INTO dsor_intents (")) {
            const [intent_id, row_company_id, idempotency_key, operation, target_id, created_at] = params;
            if (String(row_company_id) !== companyId) throw new Error("RLS_VIOLATION");
            intents.push({
              intent_id: String(intent_id),
              company_id: String(row_company_id),
              idempotency_key: String(idempotency_key),
              operation: String(operation),
              target_id: target_id ? String(target_id) : null,
              created_at: String(created_at),
            });
            return [] as R[];
          }
          if (norm.startsWith("INSERT INTO dsor_audit (")) {
            const [
              event_id,
              row_company_id,
              actor_id,
              operation,
              outcome,
              idempotency_key,
              detail,
              rules_cited,
              occurred_at,
            ] = params;
            if (String(row_company_id) !== companyId) throw new Error("RLS_VIOLATION");
            audits.push({
              event_id: String(event_id),
              company_id: String(row_company_id),
              actor_id: String(actor_id),
              operation: String(operation),
              outcome: String(outcome),
              idempotency_key: idempotency_key ? String(idempotency_key) : null,
              detail: String(detail),
              rules_cited: String(rules_cited),
              occurred_at: String(occurred_at),
            });
            return [] as R[];
          }
          if (norm.includes("FROM dsor_audit WHERE company_id = $1")) {
            return audits.filter((e) => e.company_id === companyId) as R[];
          }
          if (norm.includes("FROM dsor_decisions WHERE company_id = $1")) {
            return decisions.filter((d) => d.company_id === companyId) as R[];
          }
          if (norm.includes("FROM dsor_intents WHERE company_id = $1")) {
            return intents.filter((i) => i.company_id === companyId) as R[];
          }
          if (norm.startsWith("DELETE FROM dsor_audit")) {
            throw new Error("permission denied for table dsor_audit (REVOKE UPDATE, DELETE)");
          }
          throw new Error(`UNSUPPORTED_SQL: ${norm}`);
        },
      };
      return fn(tx);
    },
  };
}

const companyAOwner: TenantContext = { companyId: "company-a", userId: "u-owner-a", role: "owner", verifiedToken: true };
const companyAViewer: TenantContext = { companyId: "company-a", userId: "u-view-a", role: "viewer", verifiedToken: true };
const companyBOwner: TenantContext = { companyId: "company-b", userId: "u-owner-b", role: "owner", verifiedToken: true };

const ADAPTERS: readonly { name: string; build: () => ProposalPort }[] = [
  { name: "fake", build: () => new FakeProposalAdapter() },
  { name: "native-neon (offline RLS sim)", build: () => new NativeNeonProposalAdapter(createOfflineNeonRlsSimulator()) },
];

for (const adapterSpec of ADAPTERS) {
  describe(`DSoR contract suite — ${adapterSpec.name}`, () => {
    it("DSoR-identity-and-authority: denies viewer write AND records decision before answering", async () => {
      const port = adapterSpec.build();
      const door = new DsorDoor(port);
      const res = await door.createProposalDraft(companyAViewer, {
        clientRef: "acme",
        title: "Landing page",
        summary: "Simple site",
        proposalDate: "2026-12-19",
        total: { amountMinor: "120000", currency: "USD" },
        exclusions: ["Hosting"],
        ksorRulesCited: [{ id: "rule-02", version: "1.0.0", status: "approved" }],
        idempotencyKey: "k-viewer-1",
      });
      expect(res.status).toBe("DENIED");
      const decisions = await port.listDecisions(companyAViewer);
      expect(decisions.length).toBe(1);
      expect(decisions[0]?.allowed).toBe(false);
    });

    it("DSoR-intent-before-side-effect & idempotency: creates once and replays cleanly", async () => {
      const port = adapterSpec.build();
      const door = new DsorDoor(port);
      const input = {
        clientRef: "acme",
        title: "Shopify storefront",
        summary: "Custom theme + checkout",
        proposalDate: "2026-12-19",
        total: { amountMinor: "240000", currency: "USD" as const },
        exclusions: ["Hosting", "Payment gateway fees"],
        ksorRulesCited: [{ id: "rule-02", version: "1.0.0", status: "approved" as const }],
        idempotencyKey: "k-idem-1",
      };
      const first = await door.createProposalDraft(companyAOwner, input);
      expect(first.status).toBe("APPLIED");
      expect(first.intentId).toBeTruthy();

      const second = await door.createProposalDraft(companyAOwner, input);
      expect(second.status).toBe("ALREADY_APPLIED");
      expect(second.data?.proposalId).toBe(first.data?.proposalId);

      const all = await port.listProposals(companyAOwner);
      expect(all.length).toBe(1);
      const intents = await port.listIntents(companyAOwner);
      expect(intents.length).toBe(1);
    });

    it("DSoR-tenant-isolation: company-b cannot read or approve company-a proposals", async () => {
      const port = adapterSpec.build();
      const door = new DsorDoor(port);
      const created = await door.createProposalDraft(companyAOwner, {
        clientRef: "alpha",
        title: "Internal tool",
        summary: "Admin portal",
        proposalDate: "2026-12-19",
        total: { amountMinor: "180000", currency: "AED" },
        exclusions: ["Hosting"],
        ksorRulesCited: [],
        idempotencyKey: "k-iso-1",
      });
      const propId = created.data!.proposalId;

      const listB = await door.listProposals(companyBOwner);
      expect(listB.data).toEqual([]);
      const readB = await door.getProposal(companyBOwner, propId);
      expect(readB.data).toBeNull();
      const approveB = await door.recordApprovalDecision(companyBOwner, {
        proposalId: propId,
        decision: "approved",
        reason: "spoof attempt",
        idempotencyKey: "k-iso-spoof",
      });
      expect(approveB.status).toBe("DENIED");
    });

    it("DSoR-approval-gate: blocks markProposalReadyToSend until human approves", async () => {
      const port = adapterSpec.build();
      const door = new DsorDoor(port);
      const created = await door.createProposalDraft(companyAOwner, {
        clientRef: "beta",
        title: "Web app",
        summary: "MVP build",
        proposalDate: "2026-12-19",
        total: { amountMinor: "300000", currency: "USD" },
        exclusions: ["Hosting"],
        ksorRulesCited: [],
        idempotencyKey: "k-app-1",
      });
      const propId = created.data!.proposalId;

      const blocked = await door.markProposalReadyToSend(companyAOwner, propId, "k-send-1");
      expect(blocked.status).toBe("DENIED");

      const approved = await door.recordApprovalDecision(companyAOwner, {
        proposalId: propId,
        decision: "approved",
        reason: "Verified scope & exclusions",
        idempotencyKey: "k-ok-1",
      });
      expect(approved.status).toBe("APPLIED");

      const ready = await door.markProposalReadyToSend(companyAOwner, propId, "k-send-2");
      expect(ready.status).toBe("APPLIED");
      expect(ready.data?.status).toBe("ready_to_send");
    });

    it("DSoR-ksor-draft-refused: refuses unapproved draft rules outside sandbox", async () => {
      const port = adapterSpec.build();
      const door = new DsorDoor(port, { allowDraftKsorInSandbox: false });
      const res = await door.createProposalDraft(companyAOwner, {
        clientRef: "gamma",
        title: "AI workflow",
        summary: "Automation",
        proposalDate: "2026-12-19",
        total: { amountMinor: "150000", currency: "USD" },
        exclusions: ["LLM usage"],
        ksorRulesCited: [{ id: "rule-03", version: "0.1.0", status: "draft" }],
        idempotencyKey: "k-draft-1",
      });
      expect(res.status).toBe("DENIED");
      expect(res.reason).toContain("KSOR_DRAFT_REFUSED");
    });

    it("DSoR-audit-append-only: forbids UPDATE/DELETE on audit table", async () => {
      const port = adapterSpec.build();
      await expect(port.attemptMutateAudit(companyAOwner, "aud-1")).rejects.toThrow();
    });
  });
}

describe("DSoR OUTCOME_UNKNOWN contract", () => {
  it("DSoR-outcome-unknown: returns OUTCOME_UNKNOWN instead of success/failure on ambiguous write error", async () => {
    const port = new FakeProposalAdapter();
    port.failNextInsertAmbiguously = true;
    const door = new DsorDoor(port);
    const res = await door.createProposalDraft(companyAOwner, {
      clientRef: "delta",
      title: "Portal",
      summary: "Client portal",
      proposalDate: "2026-12-19",
      total: { amountMinor: "200000", currency: "USD" },
      exclusions: ["Hosting"],
      ksorRulesCited: [],
      idempotencyKey: "k-unknown-1",
    });
    expect(res.status).toBe("OUTCOME_UNKNOWN");
    expect(res.intentId).toBeTruthy();
  });
});
