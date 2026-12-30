import { describe, expect, it } from "vitest";
import type { TenantContext } from "../../src/dsor/types.js";
import { ExternalVendorDsorAdapter } from "../../src/dsor/external-adapter.js";
import { buildSignedProposalReadyWebhook } from "../../src/api/proposal-webhook.js";

const compA: TenantContext = { companyId: "comp-a", userId: "owner-a", role: "owner", verifiedToken: true };
const compB: TenantContext = { companyId: "comp-b", userId: "owner-b", role: "owner", verifiedToken: true };

describe("Step 45 — External Vendor DSoR Adapter & Signed Integration Webhook", () => {
  it("isolates per-company OAuth tokens, handles OUTCOME_UNKNOWN without blind retry, and reconciles", () => {
    const adapter = new ExternalVendorDsorAdapter();
    expect(adapter.capabilities.supportsIdempotencyKey).toBe(true);
    adapter.connectCompanyOAuth("comp-a", "acct-a", "enc-ref-a");
    adapter.connectCompanyOAuth("comp-b", "acct-b", "enc-ref-b");

    // Cross-tenant account mix-up MUST throw
    expect(() =>
      adapter.writeProposalQuote(compA, {
        targetAccountId: "acct-b",
        idempotencyKey: "k-1",
        expectedRemoteVersion: 0,
        totalMinor: "10000",
      })
    ).toThrow("CROSS_COMPANY_ACCOUNT_MISMATCH");

    // Re-read conflict caught cleanly
    expect(
      adapter.writeProposalQuote(compA, {
        targetAccountId: "acct-a",
        idempotencyKey: "k-conflict",
        expectedRemoteVersion: 2,
        totalMinor: "10000",
      })
    ).toEqual({ status: "VERSION_CONFLICT" });

    // Timeout returns OUTCOME_UNKNOWN (never retried blindly!)
    const timedOut = adapter.writeProposalQuote(compA, {
      targetAccountId: "acct-a",
      idempotencyKey: "k-timeout",
      expectedRemoteVersion: 0,
      totalMinor: "25000",
      simulateTimeout: true,
    });
    expect(timedOut).toMatchObject({ status: "OUTCOME_UNKNOWN", nextStep: "RECONCILE_BY_KEY" });
    expect(adapter.reconcileByIdempotencyKey(compA, "acct-a", "k-timeout")).toEqual({
      status: "NOT_FOUND_ESCALATE_HUMAN",
    });

    // Duplicate write with same idempotencyKey returns ALREADY_WRITTEN (never posts twice!)
    const first = adapter.writeProposalQuote(compA, {
      targetAccountId: "acct-a",
      idempotencyKey: "k-ok",
      expectedRemoteVersion: 0,
      totalMinor: "330000",
    });
    const second = adapter.writeProposalQuote(compA, {
      targetAccountId: "acct-a",
      idempotencyKey: "k-ok",
      expectedRemoteVersion: 0,
      totalMinor: "330000",
    });
    expect(first.status).toBe("WRITTEN");
    expect(second.status).toBe("ALREADY_WRITTEN");
    expect(adapter.reconcileByIdempotencyKey(compB, "acct-b", "k-ok").status).toBe("NOT_FOUND_ESCALATE_HUMAN");
  });

  it("emits signed proposal.ready_for_signoff webhook strictly to the matching company", () => {
    const blocked = buildSignedProposalReadyWebhook(compA, {
      eventId: "ev-1",
      proposalId: "prop-1",
      totalMinor: "330000",
      currency: "USD",
      subscriberCompanyId: "comp-b",
      signingSecret: "test-secret",
    });
    expect(blocked).toEqual({ ok: false, reason: "CROSS_TENANT_WEBHOOK_BLOCKED" });

    const ok = buildSignedProposalReadyWebhook(compA, {
      eventId: "ev-2",
      proposalId: "prop-1",
      totalMinor: "330000",
      currency: "USD",
      subscriberCompanyId: "comp-a",
      signingSecret: "test-secret",
    });
    expect(ok.ok).toBe(true);
    if (ok.ok) {
      expect(ok.delivery.signatureHeader).toMatch(/^sha256=[0-9a-f]{64}$/);
      expect(ok.delivery.event.companyId).toBe("comp-a");
    }
  });
});
