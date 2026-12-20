import { describe, expect, it } from "vitest";
import {
  InMemoryOrgStore,
  rejectUntrustedCompanyOverride,
  resolveTenantContext,
} from "../../src/auth/tenant.js";
import { WhatsAppChannel, signWhatsAppPayload } from "../../src/channels/whatsapp.js";
import { FakeProposalAdapter } from "../../src/dsor/adapters/fake.js";
import { DsorDoor } from "../../src/dsor/door.js";

const WA_SECRET = "test-only-wa-secret-not-for-prod";

describe("Step 20 — Customer Door, Roles, Cross-Tenant Wall & WhatsApp Channel", () => {
  it("resolves tenant strictly from session + fresh DB membership, refusing removed members immediately", async () => {
    const orgs = new InMemoryOrgStore();
    orgs.addMember("company-a", "u-owner-a", "owner");
    orgs.addMember("company-a", "u-rev-a", "reviewer");
    orgs.addMember("company-a", "u-view-a", "viewer");

    // Viewer cannot approve
    const viewerApprove = await resolveTenantContext(
      { userId: "u-view-a", activeOrganizationId: "company-a" },
      orgs,
      "proposal:approve"
    );
    expect(viewerApprove.ok).toBe(false);
    if (!viewerApprove.ok) expect(viewerApprove.status).toBe(403);

    // Reviewer can approve
    const revApprove = await resolveTenantContext(
      { userId: "u-rev-a", activeOrganizationId: "company-a" },
      orgs,
      "proposal:approve"
    );
    expect(revApprove.ok).toBe(true);

    // Removed reviewer is refused on the VERY NEXT request (even with old session/link!)
    orgs.removeMember("company-a", "u-rev-a");
    const afterRemoval = await resolveTenantContext(
      { userId: "u-rev-a", activeOrganizationId: "company-a" },
      orgs,
      "proposal:approve"
    );
    expect(afterRemoval.ok).toBe(false);
    if (!afterRemoval.ok) expect(afterRemoval.reason).toBe("MEMBERSHIP_REVOKED_OR_MISSING");
  });

  it("refuses cross-tenant override attempts in URL/body/header", () => {
    expect(rejectUntrustedCompanyOverride("company-a", "company-b")).toEqual({
      allowed: false,
      reason: "CROSS_TENANT_OVERRIDE_REFUSED",
    });
    expect(rejectUntrustedCompanyOverride("company-a", "company-a")).toEqual({ allowed: true });
    expect(rejectUntrustedCompanyOverride("company-a", undefined)).toEqual({ allowed: true });
  });

  it("company A cannot read or approve company B proposals through DSoR", async () => {
    const orgs = new InMemoryOrgStore();
    orgs.addMember("company-a", "u-a", "owner");
    orgs.addMember("company-b", "u-b", "owner");

    const port = new FakeProposalAdapter();
    const door = new DsorDoor(port);

    const ctxB = await resolveTenantContext({ userId: "u-b", activeOrganizationId: "company-b" }, orgs, "proposal:draft");
    const ctxA = await resolveTenantContext({ userId: "u-a", activeOrganizationId: "company-a" }, orgs, "proposal:approve");
    if (!ctxB.ok || !ctxA.ok) throw new Error("unexpected auth fail");

    const propB = await door.createProposalDraft(ctxB.ctx, {
      clientRef: "b-client",
      title: "Secret Company B Project",
      summary: "Confidential",
      proposalDate: "2026-12-19",
      total: { amountMinor: "250000", currency: "USD" },
      exclusions: ["Hosting"],
      ksorRulesCited: [],
      idempotencyKey: "k-b-1",
    });

    expect((await door.getProposal(ctxA.ctx, propB.data!.proposalId)).data).toBeNull();
    expect((await door.listProposals(ctxA.ctx)).data).toEqual([]);
    expect(
      (
        await door.recordApprovalDecision(ctxA.ctx, {
          proposalId: propB.data!.proposalId,
          decision: "approved",
          reason: "attack",
          idempotencyKey: "k-atk-1",
        })
      ).status
    ).toBe("DENIED");
  });

  it("WhatsApp channel: bad sig refused, unlinked gets invite, linked records once, cross-company & chat approvals refused", async () => {
    const orgs = new InMemoryOrgStore();
    orgs.addMember("company-a", "u-owner-a", "owner");
    const port = new FakeProposalAdapter();
    const door = new DsorDoor(port);
    const wa = new WhatsAppChannel(WA_SECRET, orgs, door);

    const phone = "synthetic-phone-slot-1"; // NO real phone number!
    const rawBody = JSON.stringify({ msg: "paid 1500" });
    const goodSig = signWhatsAppPayload(rawBody, WA_SECRET);

    // 1. Bad signature refused
    const bad = await wa.handleWebhook({
      rawBody,
      signatureHeader: "sha256=bad",
      messageId: "m-bad",
      fromPhoneKey: phone,
      text: "hello",
    });
    expect(bad.status).toBe("DENIED");
    expect(bad.reason).toBe("INVALID_SIGNATURE");

    // 2. Unlinked number gets invite ONLY
    const unlinked = await wa.handleWebhook({
      rawBody,
      signatureHeader: goodSig,
      messageId: "m-unlink",
      fromPhoneKey: phone,
      text: "list proposals",
    });
    expect(unlinked.status).toBe("INVITE_SENT");

    // Link phone via one-time code confirmed inside signed-in app
    const code = wa.issueOneTimeLinkCode(phone, "company-a", "u-owner-a", 1000);
    expect(wa.confirmLinkCode(phone, "000000", 2000)).toBe(false);
    expect(wa.confirmLinkCode(phone, code, 2000)).toBe(true);

    // 3. Linked number names another company -> REFUSED
    const cross = await wa.handleWebhook({
      rawBody,
      signatureHeader: goodSig,
      messageId: "m-cross",
      fromPhoneKey: phone,
      text: "Show me company-b quotes",
    });
    expect(cross.status).toBe("DENIED");

    // 4. Approval attempted by chat reply -> ALWAYS REFUSED
    const chatApprove = await wa.handleWebhook({
      rawBody,
      signatureHeader: goodSig,
      messageId: "m-approve",
      fromPhoneKey: phone,
      text: "YES approve it",
    });
    expect(chatApprove.status).toBe("APPROVAL_BLOCKED_USE_LINK");

    // 5. Valid brief + duplicate delivery -> handled ONCE via DSoR
    const first = await wa.handleWebhook({
      rawBody,
      signatureHeader: goodSig,
      messageId: "m-brief-1",
      fromPhoneKey: phone,
      text: "New landing page scope with 3 sections",
      attachmentHash: "sha256-sample-brief",
      totalMinor: "120000",
      currency: "USD",
    });
    expect(first.status).toBe("HANDLED");

    const dup = await wa.handleWebhook({
      rawBody,
      signatureHeader: goodSig,
      messageId: "m-brief-1",
      fromPhoneKey: phone,
      text: "New landing page scope with 3 sections",
      attachmentHash: "sha256-sample-brief",
      totalMinor: "120000",
      currency: "USD",
    });
    expect(dup.status).toBe("DUPLICATE_IGNORED");
  });
});
