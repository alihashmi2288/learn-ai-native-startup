import { describe, expect, it } from "vitest";
import { FakeProposalAdapter } from "../../src/dsor/adapters/fake.js";
import { NativeNeonProposalAdapter, type NeonSqlExecutor } from "../../src/dsor/adapters/native-neon.js";
import { DsorDoor } from "../../src/dsor/door.js";
import type {
  AuditEvent,
  DecisionRecord,
  IntentRecord,
  ProposalPort,
  ProposalRecord,
  TenantContext,
} from "../../src/dsor/types.js";

/**
 * Offline RLS-enforcing SQL simulator backing NativeNeonProposalAdapter so the
 * exact same contract test suite verifies both adapters with zero live DB spend.
 */
function createOfflineNeonRlsSimulator(): NeonSqlExecutor {
  const proposals = new Map<string, ProposalRecord>();
  const decisions: DecisionRecord[] = [];
  const intents: IntentRecord[] = [];
  const audits: AuditEvent[] = [];

  return {
    async withTenantTx<T>(
      companyId: string,
      fn: (tx: { query<R>(sql: string, params?: readonly unknown[]): Promise<readonly R[]> }) => Promise<T>
    ): Promise<T> {
      const tx = {
        async query<R>(sql: string, params: readonly unknown[] = []): Promise<readonly R[]> {
          if (sql.startsWith("SELECT * FROM proposals WHERE company_id = $1 ORDER BY")) {
            return [...proposals.values()].filter((p) => p.companyId === companyId) as R[];
          }
          if (sql.startsWith("SELECT * FROM proposals WHERE company_id = $1 AND proposal_id")) {
            const p = proposals.get(String(params[1]));
            return (p && p.companyId === companyId ? [p] : []) as R[];
          }
          if (sql.startsWith("SELECT * FROM proposals WHERE company_id = $1 AND idempotency_key")) {
            const found = [...proposals.values()].find(
              (p) => p.companyId === companyId && p.idempotencyKey === params[1]
            );
            return (found ? [found] : []) as R[];
          }
          if (sql.startsWith("SELECT * FROM proposals WHERE company_id = $1 AND (attachment_hash")) {
            const [, hash, clientRef, date, amountMinor, currency] = params;
            const found = [...proposals.values()].find((p) => {
              if (p.companyId !== companyId) return false;
              if (hash && p.attachmentHash === hash) return true;
              return (
                p.clientRef.toLowerCase() === String(clientRef).toLowerCase() &&
                p.proposalDate === date &&
                p.total.amountMinor === amountMinor &&
                p.total.currency === currency
              );
            });
            return (found ? [found] : []) as R[];
          }
          if (sql.startsWith("INSERT INTO proposals")) {
            const rec = params[0] as ProposalRecord;
            if (rec.companyId !== companyId) throw new Error("RLS_VIOLATION");
            proposals.set(rec.proposalId, Object.freeze({ ...rec }));
            return [] as R[];
          }
          if (sql.startsWith("UPDATE proposals SET status")) {
            const [status, actorId, reason, , proposalId] = params;
            const existing = proposals.get(String(proposalId));
            if (!existing || existing.companyId !== companyId) return [] as R[];
            const updated: ProposalRecord = Object.freeze({
              ...existing,
              status: status as ProposalRecord["status"],
              version: existing.version + 1,
              approvedBy: status === "approved" ? String(actorId) : existing.approvedBy,
              decisionReason: reason ? String(reason) : existing.decisionReason,
            });
            proposals.set(updated.proposalId, updated);
            return [updated] as R[];
          }
          if (sql.startsWith("INSERT INTO dsor_decisions")) {
            const rec = params[0] as DecisionRecord;
            if (rec.companyId !== companyId) throw new Error("RLS_VIOLATION");
            decisions.push(Object.freeze({ ...rec }));
            return [] as R[];
          }
          if (sql.startsWith("INSERT INTO dsor_intents")) {
            const rec = params[0] as IntentRecord;
            if (rec.companyId !== companyId) throw new Error("RLS_VIOLATION");
            intents.push(Object.freeze({ ...rec }));
            return [] as R[];
          }
          if (sql.startsWith("INSERT INTO dsor_audit_events")) {
            const ev = params[0] as AuditEvent;
            if (ev.companyId !== companyId) throw new Error("RLS_VIOLATION");
            audits.push(Object.freeze({ ...ev }));
            return [] as R[];
          }
          if (sql.startsWith("SELECT * FROM dsor_audit_events")) {
            return audits.filter((e) => e.companyId === companyId) as R[];
          }
          if (sql.startsWith("SELECT * FROM dsor_decisions")) {
            return decisions.filter((d) => d.companyId === companyId) as R[];
          }
          if (sql.startsWith("SELECT * FROM dsor_intents")) {
            return intents.filter((i) => i.companyId === companyId) as R[];
          }
          if (sql.startsWith("DELETE FROM dsor_audit_events")) {
            throw new Error("permission denied for table dsor_audit_events (REVOKE UPDATE, DELETE)");
          }
          throw new Error(`UNSUPPORTED_SQL: ${sql}`);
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
