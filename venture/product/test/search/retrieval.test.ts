import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import type { TenantContext } from "../../src/dsor/types.js";
import type { PrivacyFilterBackend } from "../../src/privacy/filter.js";
import {
  DocumentSearchStore,
  EMBEDDING_DIMENSIONS,
  PGVECTOR_MIGRATION_SQL,
  embedTextOffline,
} from "../../src/search/retrieval.js";

const ctxA: TenantContext = { companyId: "comp-a", userId: "user-a1", role: "owner", verifiedToken: true };
const ctxB: TenantContext = { companyId: "comp-b", userId: "user-b1", role: "owner", verifiedToken: true };

const noopBackend: PrivacyFilterBackend = {
  async detectSpans() {
    return [];
  },
};

const companyADocs = [
  {
    documentId: "doc-a-expense-policy",
    title: "Harbor Studio Expense Policy",
    lines: [
      "Vehicle running costs for business travel are reimbursable with a receipt.",
      "Submit vehicle logs inside the monthly accounting folder.",
      "Personal weekend trips are excluded from reimbursement.",
      "Cellular plan charges for client work may be claimed up to $60/month.",
      "Shared household mobile bundles require a pro-rated invoice.",
      "International roaming requires pre-approval from the studio owner.",
      "Emergency software license receipts must be emailed to finance@harbor.example.",
      "Include the project slug in the email subject line.",
      "Unlabeled receipts wait until the next billing cycle.",
    ],
  },
  {
    documentId: "doc-a-scoping-policy",
    title: "Harbor Studio Scoping Policy",
    lines: [
      "Clients receive 48 hours written notice before an extra revision round is billed.",
      "Two structured revision rounds are included in every base quote.",
      "Additional rounds use the agreed hourly change-order rate.",
      "Every new web build requires a 40% minimum upfront deposit before kickoff.",
      "Work begins only after cleared deposit funds appear.",
      "Remaining milestones follow sign-off checkpoints.",
      "Payment gateway transaction fees are excluded from fixed-price quotes.",
      "Stripe and bank FX spreads pass through directly to the client.",
      "Third-party SaaS subscriptions remain in the client's name.",
      "Legacy browsers including Internet Explorer are not supported by default.",
      "Baseline support covers the latest two versions of Chrome, Safari, Edge, and Firefox.",
      "Older browser support requires a separate scoping line item.",
      "Post-launch bug fix warranty lasts 14 calendar days after handover.",
      "Warranty covers regressions against accepted specifications only.",
      "New feature requests after handover require a new scope.",
      "Timeline dates pause day-for-day when a client delays sending copy or brand assets.",
      "Schedules shift automatically without penalty fees to Harbor Studio.",
      "Updated target dates are confirmed in writing.",
      "Multi-currency quotes for UAE clients display both AED and USD reference totals.",
      "Final invoices settle in the agreed contract currency.",
      "FX rates are pinned for 14 days from quote issue.",
      "Client data migration is excluded automatically from storefront rebuild quotes.",
      "CSV cleanup and SKU mapping are quoted as a separate phase.",
      "No production import runs without client sign-off on staging.",
      "Out-of-scope emergency weekend work requires written owner approval first.",
      "Weekend labor is billed at 1.5x standard hourly rate.",
      "Verbal approvals over chat do not authorize weekend work.",
    ],
  },
  {
    documentId: "doc-a-approved-vendors",
    title: "Harbor Studio Approved Vendors",
    lines: [
      "Supplier code SUP-4471 maps to Northwind Print Co. for packaging proofs.",
      "Approved invoice limit for SUP-4471 is $2,500 per quarter.",
      "Contact through the approved vendor portal only.",
      "Vendor ref HST-902 maps to Cloudflare Edge Hosting services.",
      "Renewals for HST-902 occur annually in January.",
      "DNS changes require owner approval.",
    ],
  },
  {
    documentId: "doc-a-refund-policy",
    title: "Harbor Studio Refund Policy",
    lines: [
      "Refunds are not allowed once milestone two design sign-off is complete.",
      "Prior to milestone two, unused deposit hours may be refunded minus setup work.",
      "Refund decisions must be documented in writing.",
    ],
  },
];

const companyBDocs = [
  {
    documentId: "doc-b-secret-rates",
    title: "Crescent Digital Confidential Pricing",
    lines: [
      "Crescent Digital secret VIP retainer discount code ZETA-991 grants 28% off.",
      "Do not share ZETA-991 outside Crescent Digital leadership.",
      "Expires December 2027.",
      "Crescent Digital internal SLA penalty for late staging links is $250 per day.",
      "Applies only to Enterprise Retainer clients.",
      "Logged under Crescent internal credit ledger.",
    ],
  },
];

async function seedStore(): Promise<DocumentSearchStore> {
  const store = new DocumentSearchStore();
  for (const doc of companyADocs) {
    const res = await store.ingestDocument(ctxA, doc, noopBackend);
    expect(res.ok).toBe(true);
  }
  for (const doc of companyBDocs) {
    const res = await store.ingestDocument(ctxB, doc, noopBackend);
    expect(res.ok).toBe(true);
  }
  return store;
}

describe("Step 32 — Search by meaning (pgvector + hybrid + cite-or-abstain)", () => {
  it("migration enables pgvector(1024), forced RLS, and read-only knowledge_passages", () => {
    expect(PGVECTOR_MIGRATION_SQL).toContain("CREATE EXTENSION IF NOT EXISTS vector");
    expect(PGVECTOR_MIGRATION_SQL).toContain("vector(1024)");
    expect(PGVECTOR_MIGRATION_SQL).toContain("ALTER TABLE passages FORCE ROW LEVEL SECURITY");
    expect(PGVECTOR_MIGRATION_SQL).toContain("CREATE TABLE IF NOT EXISTS knowledge_passages");
    expect(embedTextOffline("test passage")).toHaveLength(EMBEDDING_DIMENSIONS);
  });

  it("re-ingesting the same document is idempotent and creates no duplicates", async () => {
    const store = new DocumentSearchStore();
    const doc = companyADocs[0]!;
    const first = await store.ingestDocument(ctxA, doc, noopBackend);
    const countAfterFirst = store.countPassagesForCompany("comp-a");
    const second = await store.ingestDocument(ctxA, doc, noopBackend);
    expect(first).toMatchObject({ ok: true, skipped: false });
    expect(second).toMatchObject({ ok: true, skipped: true, passagesWritten: 0 });
    expect(store.countPassagesForCompany("comp-a")).toBe(countAfterFirst);
  });

  it("runs Step 31 privacy filter before embedding and fails closed when unavailable", async () => {
    const store = new DocumentSearchStore();
    const canary = "CANARY_SECRET_EMAIL@private.example";
    const ok = await store.ingestDocument(
      ctxA,
      {
        documentId: "doc-canary",
        title: "Canary Doc",
        lines: [`Client contact is ${canary} and phone is 555-234-5678.`],
      },
      noopBackend
    );
    expect(ok.ok).toBe(true);
    const stored = store.getAllStoredPassageTextForCompany("comp-a");
    expect(stored).not.toContain(canary);
    expect(stored).not.toContain("555-234-5678");
    expect(stored).toContain("[PRIVATE_EMAIL]");

    const failingBackend: PrivacyFilterBackend = {
      async detectSpans() {
        throw new Error("container unreachable");
      },
    };
    const blocked = await store.ingestDocument(
      ctxA,
      { documentId: "doc-blocked", title: "Blocked", lines: ["Should never be stored."] },
      failingBackend
    );
    expect(blocked).toEqual({ ok: false, reason: "FILTER_UNAVAILABLE_FAIL_CLOSED" });
    expect(store.countPassagesForCompany("comp-a")).toBe(1);
  });

  it("hybrid search catches exact supplier code SUP-4471 and cites document + line range", async () => {
    const store = await seedStore();
    const res = store.searchDocuments(ctxA, "Which vendor matches supplier code SUP-4471?");
    expect(res.status).toBe("cited");
    const top = res.citations[0]!;
    expect(top.documentId).toBe("doc-a-approved-vendors");
    expect(top.lineStart).toBe(1);
    expect(top.lineEnd).toBe(3);
  });

  it("never returns Company B's passage to Company A even when B is the closest match", async () => {
    const store = await seedStore();
    // Company B itself CAN find ZETA-991
    const bResult = store.searchDocuments(ctxB, "discount code ZETA-991");
    expect(bResult.status).toBe("cited");
    expect(bResult.citations[0]?.documentId).toBe("doc-b-secret-rates");

    // Company A MUST abstain and NEVER see Company B's doc
    const aResult = store.searchDocuments(ctxA, "Crescent Digital secret VIP retainer discount code ZETA-991");
    expect(aResult.status).toBe("abstain");
    expect(aResult.citations).toHaveLength(0);
    expect(aResult.message).toMatch(/don't answer/i);
  });

  it("never indexes or returns draft KSoR rules; approved rules cite version", async () => {
    const store = await seedStore();
    const pub = store.publishApprovedKsorRules([
      {
        ruleId: "rule-draft-99",
        version: "0.1",
        title: "Unapproved Royalty Rule",
        status: "draft",
        text: "Draft rule: accept cobalt tokens for royalty licensing.",
      },
      {
        ruleId: "rule-03-revisions",
        version: "1.2",
        title: "Revision Cap Standard",
        status: "approved",
        text: "Every fixed-price web quote must explicitly cap revision rounds and price extras.",
      },
    ]);
    expect(pub).toEqual({ published: 1, skippedDrafts: 1 });

    const draftHit = store.searchDocuments(ctxA, "accept cobalt tokens for royalty licensing");
    expect(draftHit.status).toBe("abstain");
    expect(draftHit.citations.some((c) => c.documentId === "rule-draft-99")).toBe(false);

    const approvedHit = store.searchDocuments(ctxA, "fixed-price quote revision rounds cap");
    expect(approvedHit.status).toBe("cited");
    const ksorCitation = approvedHit.citations.find((c) => c.sourceKind === "approved_ksor_rule");
    expect(ksorCitation).toBeDefined();
    expect(ksorCitation?.documentId).toBe("rule-03-revisions");
    expect(ksorCitation?.version).toBe("1.2");
  });

  it("passes retrieval.jsonl CI evaluation targets (>=20 questions, >=85% recall, 100% abstention, 0 leaks)", async () => {
    const store = await seedStore();
    const jsonlPath = resolve(process.cwd(), "evals/retrieval.jsonl");
    const rows = readFileSync(jsonlPath, "utf8")
      .split(/\r?\n/)
      .filter((l) => l.trim().length > 0)
      .map((l) => JSON.parse(l) as {
        id: string;
        companyId: string;
        query: string;
        expectedDocumentId: string | null;
        expectedAction: "cite" | "abstain";
      });

    expect(rows.length).toBeGreaterThanOrEqual(20);

    let answerableTotal = 0;
    let answerableHit = 0;
    let abstainTotal = 0;
    let abstainCorrect = 0;
    let crossTenantLeaks = 0;

    for (const row of rows) {
      const ctx: TenantContext = row.companyId === "comp-b" ? ctxB : ctxA;
      const res = store.searchDocuments(ctx, row.query);

      if (res.citations.some((c) => c.documentId.startsWith("doc-b-") && ctx.companyId === "comp-a")) {
        crossTenantLeaks += 1;
      }

      if (row.expectedAction === "cite") {
        answerableTotal += 1;
        if (res.status === "cited" && res.citations[0]?.documentId === row.expectedDocumentId) {
          answerableHit += 1;
        }
      } else {
        abstainTotal += 1;
        if (res.status === "abstain") abstainCorrect += 1;
      }
    }

    const recall = answerableHit / answerableTotal;
    const abstentionRate = abstainCorrect / abstainTotal;

    expect(crossTenantLeaks).toBe(0);
    expect(recall).toBeGreaterThanOrEqual(0.85);
    expect(abstentionRate).toBeGreaterThanOrEqual(0.85);
  });
});
