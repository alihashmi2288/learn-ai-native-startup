import { describe, expect, it } from "vitest";
import type { TenantContext } from "../../src/dsor/types.js";
import { BillingLedger, PLANS } from "../../src/billing/metered-billing.js";

const compA: TenantContext = { companyId: "comp-a", userId: "owner-a", role: "owner", verifiedToken: true };
const compB: TenantContext = { companyId: "comp-b", userId: "owner-b", role: "owner", verifiedToken: true };

describe("Step 37 — Metered Billing, Paid Check & Credits", () => {
  it("never charges rejected drafts and ignores duplicate idempotency keys", () => {
    const ledger = new BillingLedger();
    ledger.setPlan("comp-a", PLANS.solo_starter);

    // Rejected draft = $0
    ledger.reportResult(compA, { resultId: "res-rej", accepted: false, idempotencyKey: "k-rej" });
    // Accepted result reported twice = counted ONCE
    const first = ledger.reportResult(compA, { resultId: "res-1", accepted: true, idempotencyKey: "k-1" });
    const dup = ledger.reportResult(compA, { resultId: "res-1", accepted: true, idempotencyKey: "k-1" });

    expect(first.status).toBe("RECORDED");
    expect(dup.status).toBe("DUPLICATE_IGNORED");

    const inv = ledger.calculateInvoice(compA);
    expect(inv.acceptedCount).toBe(1);
    expect(inv.overageCount).toBe(0);
    expect(inv.totalDueCents).toBe(2000); // $20 base only
  });

  it("unpaid company can read, cannot start new work, and gets URL-mode elicitation outside chat", () => {
    const ledger = new BillingLedger(); // defaults to unpaid_read_only

    expect(ledger.checkPaidAccess(compA, { isReadOnly: true })).toEqual({ allowed: true });

    const blocked = ledger.checkPaidAccess(compA, { isReadOnly: false });
    expect(blocked.allowed).toBe(false);
    if (!blocked.allowed) {
      expect(blocked.status).toBe("PAYMENT_REQUIRED");
      expect(blocked.mcpElicitation.mode).toBe("url");
      expect(blocked.mcpElicitation.url).toContain("https://app.scopebrim.example/billing?company=comp-a");
      expect(blocked.message.toLowerCase()).toContain("never in chat");
    }
  });

  it("isolates Company A and Company B invoices strictly and computes Q7 overage accurately", () => {
    const ledger = new BillingLedger();
    // Q7 exhibit plan verification: $49/mo, 20 included, $3 overage
    ledger.setPlan("comp-a", {
      id: "solo_starter",
      name: "Exhibit Starter",
      monthlyBaseCents: 4900,
      includedAcceptedResults: 20,
      overagePerResultCents: 300,
    });
    ledger.setPlan("comp-b", PLANS.agency_team);

    for (let i = 1; i <= 26; i++) {
      ledger.reportResult(compA, { resultId: `a-${i}`, accepted: true, idempotencyKey: `ka-${i}` });
    }
    ledger.reportResult(compB, { resultId: "b-1", accepted: true, idempotencyKey: "kb-1" });

    const invA = ledger.calculateInvoice(compA);
    const invB = ledger.calculateInvoice(compB);

    expect(invA.acceptedCount).toBe(26);
    expect(invA.overageCount).toBe(6);
    expect(invA.totalDueCents).toBe(6700); // $49 + 6 × $3 = $67
    expect(invB.acceptedCount).toBe(1);
    expect(invB.totalDueCents).toBe(8900); // $89 base only, zero leakage from comp-a
  });

  it("upheld dispute issues an append-only credit and preserves the original usage row", () => {
    const ledger = new BillingLedger();
    ledger.setPlan("comp-a", PLANS.solo_starter);

    for (let i = 1; i <= 6; i++) {
      ledger.reportResult(compA, { resultId: `r-${i}`, accepted: true, idempotencyKey: `kr-${i}` });
    }
    const before = ledger.calculateInvoice(compA);
    expect(before.totalDueCents).toBe(2400); // $20 + 1 × $4

    const dispute = ledger.upholdDisputeAndIssueCredit(compA, {
      resultId: "r-6",
      reason: "Scope exclusion missed despite rule",
    });
    expect(dispute.ok).toBe(true);

    // Original usage row is preserved (audit trail never deleted!)
    expect(ledger.getAllMeterRowsForCompany("comp-a")).toHaveLength(6);
    expect(ledger.getAllMeterRowsForCompany("comp-a").find((r) => r.resultId === "r-6")?.status).toBe("credited");

    const after = ledger.calculateInvoice(compA);
    expect(after.creditsCents).toBe(400);
    expect(after.totalDueCents).toBe(2000);
  });
});
