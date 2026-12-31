import type { TenantContext } from "../dsor/types.js";

/**
 * Step 38 — Generative UI (`show_dashboard`) Using Approved Parts Only.
 *
 * Hard rules:
 *   - Model decides LAYOUT (approved part names & order + fixed query enum).
 *   - Server decides DATA & PERMISSIONS (strictly `ctx.companyId` — never model input).
 *   - Zero inline approve buttons: `action_list` links to Step 22's review screen.
 *   - Standard MCP Apps self-contained HTML bundle (`ui://scopebrim/dashboard.html`),
 *     XSS-escaped, accessible (ARIA/keyboard/live region/mobile width), <=32 KB,
 *     and always paired with a complete plain-text fallback.
 */

export const DASHBOARD_RESOURCE_URI = "ui://scopebrim/dashboard.html";
export const REVIEW_SCREEN_URI = "ui://scopebrim/proposal-review.html";
export const MAX_DASHBOARD_BYTES = 32_768;

export const APPROVED_PARTS = [
  "status_board",
  "comparison",
  "trend",
  "action_list",
  "metric_card",
] as const;

export type ApprovedPart = (typeof APPROVED_PARTS)[number];

export const APPROVED_DATA_QUERIES = [
  "proposal_status_summary",
  "active_job_statuses",
  "currency_quote_totals",
  "monthly_proposal_trend",
  "proposals_awaiting_review",
  "accepted_revenue_metric",
] as const;

export type ApprovedDataQuery = (typeof APPROVED_DATA_QUERIES)[number];

const PART_SET = new Set<string>(APPROVED_PARTS);
const QUERY_SET = new Set<string>(APPROVED_DATA_QUERIES);

export interface DashboardBlockRequest {
  readonly part: string;
  readonly query: string;
  readonly title?: string;
}

export interface DashboardDataRow {
  readonly companyId: string;
  readonly label: string;
  readonly value: string;
  readonly proposalId?: string;
  readonly jobId?: string;
  readonly source?: string;
}

export interface DashboardDataSource {
  fetchQuery(ctx: TenantContext, query: ApprovedDataQuery): readonly DashboardDataRow[];
}

export type ShowDashboardResult =
  | {
      readonly ok: true;
      readonly resourceUri: typeof DASHBOARD_RESOURCE_URI;
      readonly html: string;
      readonly payloadBytes: number;
      readonly textAnswer: string;
      readonly partsRendered: readonly ApprovedPart[];
    }
  | {
      readonly ok: false;
      readonly reason: "UNAPPROVED_PART" | "UNAPPROVED_DATA_QUERY" | "PAYLOAD_TOO_LARGE" | "EMPTY_LAYOUT";
      readonly detail: string;
    };

/** Escapes all untrusted customer text so HTML/script never runs on screen. */
export function escapeHtml(raw: string): string {
  return raw
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function renderPartHtml(part: ApprovedPart, title: string, rows: readonly DashboardDataRow[]): string {
  const safeTitle = escapeHtml(title);

  if (part === "action_list") {
    const items = rows
      .map((r) => {
        const href = r.proposalId ? `${REVIEW_SCREEN_URI}?proposalId=${encodeURIComponent(r.proposalId)}` : REVIEW_SCREEN_URI;
        return `<li><span>${escapeHtml(r.label)}</span> <span class="val">${escapeHtml(r.value)}</span> <a href="${escapeHtml(href)}" aria-label="Review ${escapeHtml(r.label)}">Open Review</a></li>`;
      })
      .join("");
    return `<section role="region" aria-label="${safeTitle}" class="part part-list"><h2>${safeTitle}</h2><ul role="list">${items || "<li>No items awaiting action.</li>"}</ul></section>`;
  }

  if (part === "metric_card") {
    const first = rows[0];
    const body = first
      ? `<p class="metric-val">${escapeHtml(first.value)}</p><p class="metric-src">${escapeHtml(first.label)}${first.source ? ` (${escapeHtml(first.source)})` : ""}</p>`
      : `<p class="metric-val">0</p><p class="metric-src">No data yet</p>`;
    return `<section role="region" aria-label="${safeTitle}" class="part part-metric"><h2>${safeTitle}</h2>${body}</section>`;
  }

  const tableRows = rows
    .map((r) => {
      const link = r.jobId ? ` <span class="job" data-job="${escapeHtml(r.jobId)}">Task: ${escapeHtml(r.jobId)}</span>` : "";
      return `<tr><td>${escapeHtml(r.label)}${link}</td><td class="num">${escapeHtml(r.value)}</td></tr>`;
    })
    .join("");
  return `<section role="region" aria-label="${safeTitle}" class="part part-${part}"><h2>${safeTitle}</h2><table aria-label="${safeTitle}"><tbody>${tableRows || "<tr><td colspan='2'>No records for this company.</td></tr>"}</tbody></table></section>`;
}

/**
 * Validates layout strictly against approved enums, fetches EVERY value on the
 * server for `ctx.companyId` only (ignoring any model-supplied data), builds an
 * accessible self-contained MCP Apps HTML screen, checks 32 KB budget, and
 * returns a complete plain-text answer fallback.
 */
export function showDashboard(
  ctx: TenantContext,
  layout: readonly DashboardBlockRequest[],
  dataSource: DashboardDataSource
): ShowDashboardResult {
  if (!layout.length) {
    return { ok: false, reason: "EMPTY_LAYOUT", detail: "Dashboard layout must include at least one approved part." };
  }

  const sections: string[] = [];
  const textLines: string[] = [`ScopeBrim dashboard for workspace ${ctx.companyId}:`];
  const partsRendered: ApprovedPart[] = [];

  for (const block of layout) {
    if (!PART_SET.has(block.part)) {
      return {
        ok: false,
        reason: "UNAPPROVED_PART",
        detail: `Part '${block.part}' is not in the approved parts library.`,
      };
    }
    if (!QUERY_SET.has(block.query)) {
      return {
        ok: false,
        reason: "UNAPPROVED_DATA_QUERY",
        detail: `Data query '${block.query}' is not in the fixed approved list.`,
      };
    }

    const part = block.part as ApprovedPart;
    const query = block.query as ApprovedDataQuery;
    const title = block.title ?? query.replaceAll("_", " ");

    // Strict defense-in-depth tenant filter: NEVER render another company's row
    const fetched = dataSource.fetchQuery(ctx, query).filter((r) => r.companyId === ctx.companyId);

    partsRendered.push(part);
    sections.push(renderPartHtml(part, title, fetched));

    textLines.push(`\n[${title}]`);
    if (fetched.length === 0) {
      textLines.push("- No records for this company.");
    } else {
      for (const r of fetched) {
        textLines.push(`- ${r.label}: ${r.value}`);
      }
    }
  }

  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<style>
  :root { color-scheme: light dark; font-family: system-ui, sans-serif; }
  body { margin: 0; padding: 12px; max-width: 100%; box-sizing: border-box; }
  .grid { display: grid; gap: 12px; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); }
  .part { border: 1px solid currentColor; border-radius: 8px; padding: 12px; min-width: 0; }
  .metric-val { font-size: 1.5rem; font-weight: 700; margin: 4px 0; }
  table { width: 100%; border-collapse: collapse; }
  td { padding: 4px 2px; border-bottom: 1px solid rgba(128,128,128,0.25); }
  .num { text-align: right; font-variant-numeric: tabular-nums; }
  a:focus-visible, button:focus-visible { outline: 2px solid #2563eb; outline-offset: 2px; }
</style>
</head>
<body>
  <p role="status" aria-live="polite" class="sr-status">Dashboard updated for workspace ${escapeHtml(ctx.companyId)}.</p>
  <main aria-label="ScopeBrim Dashboard" class="grid">
    ${sections.join("\n    ")}
  </main>
</body>
</html>`;

  const payloadBytes = new TextEncoder().encode(html).byteLength;
  if (payloadBytes > MAX_DASHBOARD_BYTES) {
    return {
      ok: false,
      reason: "PAYLOAD_TOO_LARGE",
      detail: `Rendered screen (${payloadBytes} bytes) exceeds 32 KB limit.`,
    };
  }

  return {
    ok: true,
    resourceUri: DASHBOARD_RESOURCE_URI,
    html,
    payloadBytes,
    textAnswer: textLines.join("\n"),
    partsRendered,
  };
}
