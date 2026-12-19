import { describe, expect, it } from "vitest";
import { InMemoryOrgStore } from "../../src/auth/tenant.js";
import { FakeProposalAdapter } from "../../src/dsor/adapters/fake.js";
import { DsorDoor } from "../../src/dsor/door.js";
import {
  MAX_SCREEN_PAYLOAD_BYTES,
  REVIEW_SCREEN_URI,
  ReviewDraftStore,
  callHiddenSubmitReviewTool,
  enforcePayloadBudget,
  formatReviewTextAnswer,
  renderProposalReviewHtml,
  reviewDraftDoKey,
  type ReviewScreenPayload,
} from "../../src/screens/review-app.js";

const BASE_PAYLOAD: ReviewScreenPayload = {
  proposalId: "prop-101",
  title: "Next.js Storefront Proposal",
  currency: "AED",
  totalMinor: "880000",
  exclusions: ["Hosting & domains", "Third-party API/LLM usage"],
  items: [
    {
      id: "i-1",
      label: "Checkout & catalog build",
      suggestion: "Accept 12 dev days",
      riskReason: "Matches baseline storefront template",
      ksorRef: "rule-01@draft",
    },
  ],
  canApprove: true,
};

describe("Step 22 — MCP App Review Screen (Standard API, Safety & Text Parity)", () => {
  it("exposes ui:// URI, complete text answer parity, theme, keyboard focus, and phone layout", () => {
    expect(REVIEW_SCREEN_URI).toBe("ui://scopebrim/proposal-review.html");

    const text = formatReviewTextAnswer(BASE_PAYLOAD);
    expect(text).toContain("Next.js Storefront Proposal");
    expect(text).toContain("8800.00 AED");
    expect(text).toContain("Checkout & catalog build");
    expect(text).toContain("Hosting & domains");

    const html = renderProposalReviewHtml(BASE_PAYLOAD);
    expect(html).toContain("color-scheme: light dark");
    expect(html).toContain(":focus-visible");
    expect(html).toContain("aria-label=");
    expect(html).toContain("@media (max-width: 600px)");
    // Zero vendor-exclusive client API calls
    expect(html).not.toMatch(/window\.openai|window\.claude|__claude|__chatgpt/i);
  });

  it("renders customer data strictly as escaped text, never executable HTML/script", () => {
    const hostile: ReviewScreenPayload = {
      ...BASE_PAYLOAD,
      title: `<script>alert("xss")</script>Acme`,
      items: [
        {
          id: "i-xss",
          label: `<img src=x onerror="evil()">`,
          suggestion: "Ignore",
          riskReason: "<b>bold</b>",
          ksorRef: "rule-02@draft",
        },
      ],
    };
    const html = renderProposalReviewHtml(hostile);
    expect(html).not.toContain("<script>");
    expect(html).not.toContain('<img src=x onerror="evil()">');
    expect(html).toContain("&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;");
    expect(html).toContain("&lt;img src=x onerror=&quot;evil()&quot;&gt;");
  });

  it("enforces 32 KB payload budget", () => {
    const oversized: ReviewScreenPayload = {
      ...BASE_PAYLOAD,
      items: Array.from({ length: 400 }, (_, i) => ({
        id: `i-${i}`,
        label: `Item ${i} ${"x".repeat(80)}`,
        suggestion: "Accept",
        riskReason: "Synthetic bulk row",
        ksorRef: "rule-01@draft",
      })),
    };
    expect(() => enforcePayloadBudget(oversized)).toThrow("PAYLOAD_BUDGET_EXCEEDED");
    expect(MAX_SCREEN_PAYLOAD_BYTES).toBe(32_768);
  });

  it("hidden screen-only tool refuses viewer (403) and allows reviewer (200)", async () => {
    const orgs = new InMemoryOrgStore();
    orgs.addMember("company-a", "u-view", "viewer");
    orgs.addMember("company-a", "u-rev", "reviewer");
    const port = new FakeProposalAdapter();
    const door = new DsorDoor(port);

    const created = await door.createProposalDraft(
      { companyId: "company-a", userId: "u-rev", role: "estimator", verifiedToken: true },
      {
        clientRef: "acme",
        title: "Hidden Tool Test",
        summary: "Test",
        proposalDate: "2026-12-19",
        total: { amountMinor: "120000", currency: "USD" },
        exclusions: ["Hosting"],
        ksorRulesCited: [],
        idempotencyKey: "scr-1",
      }
    );
    const propId = created.data!.proposalId;

    const viewerTry = await callHiddenSubmitReviewTool({
      session: { userId: "u-view", activeOrganizationId: "company-a" },
      membershipLookup: orgs,
      door,
      proposalId: propId,
      decision: "approved",
      reason: "direct hidden tool call",
      idempotencyKey: "hid-v",
    });
    expect(viewerTry.ok).toBe(false);
    expect(viewerTry.statusCode).toBe(403);

    const reviewerOk = await callHiddenSubmitReviewTool({
      session: { userId: "u-rev", activeOrganizationId: "company-a" },
      membershipLookup: orgs,
      door,
      proposalId: propId,
      decision: "approved",
      reason: "Reviewed via screen",
      idempotencyKey: "hid-r",
    });
    expect(reviewerOk.ok).toBe(true);
    expect(reviewerOk.statusCode).toBe(200);
  });

  it("persists half-finished review per org:user and isolates from other users/companies", () => {
    expect(reviewDraftDoKey("company-a", "u-1")).toBe("org:company-a:user:u-1");
    const drafts = new ReviewDraftStore();
    drafts.saveDecision({ orgId: "company-a", userId: "u-1" }, "prop-101", "i-1", "accept");

    // Same user resumes cleanly (Claude -> ChatGPT)
    expect(drafts.getDraft({ orgId: "company-a", userId: "u-1" }, "prop-101")).toEqual({ "i-1": "accept" });
    // Another user or another company cannot see it
    expect(drafts.getDraft({ orgId: "company-a", userId: "u-2" }, "prop-101")).toEqual({});
    expect(drafts.getDraft({ orgId: "company-b", userId: "u-1" }, "prop-101")).toEqual({});
  });
});
