import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import type { TenantContext } from "../../src/dsor/types.js";
import {
  APPROVED_PARTS,
  MAX_DASHBOARD_BYTES,
  REVIEW_SCREEN_URI,
  showDashboard,
  type DashboardDataSource,
} from "../../src/dashboard/generative-ui.js";

const compA: TenantContext = { companyId: "comp-a", userId: "owner-a", role: "owner", verifiedToken: true };

const mixedDataSource: DashboardDataSource = {
  fetchQuery(_ctx, query) {
    if (query === "currency_quote_totals") {
      return [
        { companyId: "comp-a", label: "USD Quoted", value: "$3,300.00" },
        { companyId: "comp-b", label: "Secret Comp-B USD", value: "$999,999.00" },
      ];
    }
    if (query === "proposals_awaiting_review") {
      return [
        {
          companyId: "comp-a",
          label: "Build <script>alert(1)</script> Storefront",
          value: "$4,500.00",
          proposalId: "prop-123",
        },
        {
          companyId: "comp-b",
          label: "Hidden Comp-B Draft",
          value: "$80,000.00",
          proposalId: "prop-b-9",
        },
      ];
    }
    return [
      { companyId: "comp-a", label: "Active Jobs", value: "2 running", jobId: "job-88" },
    ];
  },
};

describe("Step 38 — Generative UI (Approved Parts Only)", () => {
  it("refuses unapproved parts and unapproved data queries", () => {
    expect(
      showDashboard(compA, [{ part: "open_html_widget", query: "currency_quote_totals" }], mixedDataSource)
    ).toMatchObject({ ok: false, reason: "UNAPPROVED_PART" });

    expect(
      showDashboard(compA, [{ part: "comparison", query: "SELECT * FROM proposals" }], mixedDataSource)
    ).toMatchObject({ ok: false, reason: "UNAPPROVED_DATA_QUERY" });
  });

  it("isolates Company A from Company B, escapes XSS, links to Step 22 review screen, fits 32 KB, and stays accessible", () => {
    const res = showDashboard(
      compA,
      [
        { part: "comparison", query: "currency_quote_totals", title: "Quote Totals" },
        { part: "action_list", query: "proposals_awaiting_review", title: "Awaiting Review" },
        { part: "status_board", query: "active_job_statuses", title: "Active Jobs" },
      ],
      mixedDataSource
    );

    expect(res.ok).toBe(true);
    if (!res.ok) return;

    // Cross-tenant isolation (zero Company B figures)
    expect(res.html).not.toContain("Secret Comp-B USD");
    expect(res.html).not.toContain("$999,999.00");
    expect(res.html).not.toContain("Hidden Comp-B Draft");
    expect(res.textAnswer).not.toContain("999,999");

    // XSS escaped as plain text
    expect(res.html).not.toContain("<script>alert(1)</script>");
    expect(res.html).toContain("&lt;script&gt;alert(1)&lt;/script&gt;");

    // Links to Step 22 review screen & Step 23 job status (zero inline approve buttons!)
    expect(res.html).toContain(`${REVIEW_SCREEN_URI}?proposalId=prop-123`);
    expect(res.html).toContain("data-job=\"job-88\"");
    expect(res.html).not.toContain("<button");

    // Payload budget + accessibility (aria-live only on dynamic status notice) + responsive viewport + complete text fallback
    expect(res.payloadBytes).toBeLessThanOrEqual(MAX_DASHBOARD_BYTES);
    expect(res.html).toContain("role=\"status\" aria-live=\"polite\"");
    expect(res.html).not.toContain("<main aria-live=");
    expect(res.html).toContain("aria-label=");
    expect(res.html).toContain(":focus-visible");
    expect(res.html).toContain("width=device-width,initial-scale=1");
    expect(res.textAnswer).toContain("$3,300.00");
  });

  it("evals/intents.jsonl has 20 valid intents (including 3 no-screen) referencing approved parts only", () => {
    const raw = readFileSync(resolve(process.cwd(), "evals/intents.jsonl"), "utf8");
    const rows = raw
      .split(/\r?\n/)
      .filter((l) => l.trim().length > 0)
      .map((l) => JSON.parse(l) as { id: string; expectedParts: string[] });

    expect(rows).toHaveLength(20);
    expect(rows.filter((r) => r.expectedParts.length === 0)).toHaveLength(3);
    const allowed = new Set<string>(APPROVED_PARTS);
    for (const row of rows) {
      for (const p of row.expectedParts) {
        expect(allowed.has(p)).toBe(true);
      }
    }
  });
});
