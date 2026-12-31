import { REVIEW_SCREEN_URI, type ReviewScreenPayload } from "../screens/review-app.js";
import { DASHBOARD_RESOURCE_URI } from "../dashboard/generative-ui.js";

/**
 * Interactive MCP Apps HTML resources (`RESOURCE_MIME_TYPE = "text/html;profile=mcp-app"`).
 *
 * Implements the standard MCP Apps JSON-RPC 2.0 `window.parent.postMessage` lifecycle:
 *   1. Sends `ui/initialize` to the host (Claude Web, Claude Desktop, ChatGPT, MCP Inspector).
 *   2. Receives `ui/notifications/tool-result` containing server-verified `structuredContent`.
 *   3. Renders EVERY customer field exclusively via DOM `textContent` (zero `innerHTML` -> XSS-safe).
 *   4. For reviewers/owners, triggers the server-checked hidden tool `submit_proposal_review`
 *      via `tools/call` postMessage so approval decisions persist through DSoR.
 *   5. Uses `color-scheme: light dark`, keyboard focus rings, ARIA labels, and `< 12 KB` budget.
 */

export function buildInteractiveReviewAppHtml(initialPayload?: Partial<ReviewScreenPayload>): string {
  const fallbackJson = JSON.stringify(initialPayload ?? {}).replace(/</g, "\\u003c");
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>ScopeBrim Proposal Review</title>
<style>
  :root { color-scheme: light dark; font-family: system-ui, -apple-system, sans-serif; }
  body { margin: 0; padding: 14px; background: Canvas; color: CanvasText; }
  .card { max-width: 680px; margin: 0 auto; border: 1px solid color-mix(in srgb, CanvasText 18%, transparent); border-radius: 10px; padding: 16px; }
  .head { display: flex; justify-content: space-between; align-items: center; gap: 10px; flex-wrap: wrap; }
  h1 { margin: 0; font-size: 18px; }
  .total { font-size: 20px; font-weight: 700; margin: 10px 0; font-variant-numeric: tabular-nums; }
  .badge { font-size: 11px; font-weight: 700; padding: 3px 9px; border-radius: 999px; border: 1px solid currentColor; }
  ul { list-style: none; padding: 0; margin: 12px 0; display: grid; gap: 8px; }
  li { border: 1px solid color-mix(in srgb, CanvasText 15%, transparent); border-radius: 8px; padding: 10px; }
  .muted { opacity: 0.78; font-size: 13px; margin: 4px 0 0; }
  .actions { display: flex; gap: 8px; margin-top: 14px; flex-wrap: wrap; }
  button { padding: 8px 14px; border-radius: 7px; border: 1px solid color-mix(in srgb, CanvasText 30%, transparent); background: ButtonFace; color: ButtonText; font-weight: 600; cursor: pointer; }
  button.primary { background: #111827; color: #ffffff; border-color: #111827; }
  button:focus-visible { outline: 2px solid Highlight; outline-offset: 2px; }
  .status { margin-top: 10px; font-size: 13px; min-height: 18px; }
  @media (max-width: 600px) { body { padding: 8px; } .actions button { width: 100%; } }
</style>
</head>
<body>
<main class="card" role="region" aria-label="ScopeBrim Proposal Review">
  <div class="head">
    <h1 id="sb-title">ScopeBrim Proposal Review</h1>
    <span class="badge" id="sb-badge">MCP APP</span>
  </div>
  <div class="total" id="sb-total">Loading proposal...</div>
  <ul id="sb-items" aria-label="Review items"></ul>
  <p class="muted" id="sb-exclusions"></p>
  <div class="actions" id="sb-actions"></div>
  <p class="status" id="sb-status" role="status" aria-live="polite"></p>
</main>
<script type="module">
const INITIAL = ${fallbackJson};
const titleEl = document.getElementById("sb-title");
const badgeEl = document.getElementById("sb-badge");
const totalEl = document.getElementById("sb-total");
const itemsEl = document.getElementById("sb-items");
const exclEl = document.getElementById("sb-exclusions");
const actionsEl = document.getElementById("sb-actions");
const statusEl = document.getElementById("sb-status");
let nextId = 1;
let current = INITIAL;

function fmtMinor(minor, cur) {
  const s = String(minor || "0");
  const pad = s.padStart(3, "0");
  return pad.slice(0, -2) + "." + pad.slice(-2) + " " + (cur || "USD");
}

function sendRpc(method, params) {
  const id = nextId++;
  window.parent.postMessage({ jsonrpc: "2.0", id, method, params }, "*");
  return id;
}

function render(data) {
  if (!data || typeof data !== "object") return;
  current = data;
  titleEl.textContent = data.title || "ScopeBrim Proposal Review";
  badgeEl.textContent = data.proposalId ? String(data.proposalId) : "REVIEW";
  totalEl.textContent = fmtMinor(data.totalMinor, data.currency);
  itemsEl.replaceChildren();
  const list = Array.isArray(data.items) ? data.items : [];
  for (const item of list) {
    const li = document.createElement("li");
    const strong = document.createElement("strong");
    strong.textContent = String(item.label || "Scope item") + " [" + String(item.ksorRef || "rule") + "]";
    const p1 = document.createElement("p");
    p1.className = "muted";
    p1.textContent = "Suggestion: " + String(item.suggestion || "");
    const p2 = document.createElement("p");
    p2.className = "muted";
    p2.textContent = "Reason: " + String(item.riskReason || "");
    li.append(strong, p1, p2);
    itemsEl.appendChild(li);
  }
  const ex = Array.isArray(data.exclusions) ? data.exclusions.join(", ") : "";
  exclEl.textContent = ex ? "Exclusions: " + ex : "";
  actionsEl.replaceChildren();
  if (data.canApprove && data.proposalId) {
    const okBtn = document.createElement("button");
    okBtn.type = "button";
    okBtn.className = "primary";
    okBtn.textContent = "Approve Proposal";
    okBtn.onclick = () => submitDecision("approved");
    const chgBtn = document.createElement("button");
    chgBtn.type = "button";
    chgBtn.textContent = "Request Changes";
    chgBtn.onclick = () => submitDecision("changes_requested");
    actionsEl.append(okBtn, chgBtn);
  } else {
    const note = document.createElement("span");
    note.className = "muted";
    note.textContent = "Read-only preview (reviewer or owner role required to approve).";
    actionsEl.appendChild(note);
  }
}

function submitDecision(decision) {
  statusEl.textContent = "Submitting " + decision + " through DSoR...";
  sendRpc("tools/call", {
    name: "submit_proposal_review",
    arguments: {
      proposalId: String(current.proposalId || ""),
      decision,
      reason: "Submitted from ScopeBrim MCP App review screen",
      idempotencyKey: "ui-" + String(current.proposalId || "p") + "-" + decision + "-" + Date.now()
    }
  });
}

let initId = 0;
window.addEventListener("message", (ev) => {
  const msg = ev.data;
  if (!msg || typeof msg !== "object") return;
  if (msg.id && msg.id === initId && msg.result) {
    window.parent.postMessage({ jsonrpc: "2.0", method: "ui/notifications/initialized", params: {} }, "*");
  } else if (msg.method === "ui/notifications/tool-result" && msg.params) {
    const sc = msg.params.structuredContent || msg.params;
    if (sc && sc.reviewPayload) render(sc.reviewPayload);
    else if (sc && sc.proposalId) render(sc);
  } else if (msg.result && msg.result.content) {
    statusEl.textContent = msg.result.content[0]?.text || "Decision recorded.";
  } else if (msg.error) {
    statusEl.textContent = "Action refused: " + (msg.error.message || "unauthorized");
  }
});

render(INITIAL);
initId = sendRpc("ui/initialize", {
  appInfo: { name: "scopebrim-review-app", version: "0.2.1" },
  appCapabilities: {},
  protocolVersion: "2026-01-26"
});
</script>
</body>
</html>`;
}

export function buildInteractiveDashboardAppHtml(initialCompanyId?: string): string {
  const safeOrg = JSON.stringify(initialCompanyId ?? "workspace").replace(/</g, "\\u003c");
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>ScopeBrim Generative Dashboard</title>
<style>
  :root { color-scheme: light dark; font-family: system-ui, -apple-system, sans-serif; }
  body { margin: 0; padding: 14px; background: Canvas; color: CanvasText; }
  .grid { display: grid; gap: 12px; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); max-width: 900px; margin: 0 auto; }
  section { border: 1px solid color-mix(in srgb, CanvasText 20%, transparent); border-radius: 10px; padding: 12px; min-width: 0; }
  h2 { margin: 0 0 8px; font-size: 14px; text-transform: uppercase; letter-spacing: 0.04em; opacity: 0.8; }
  .metric { font-size: 24px; font-weight: 700; margin: 4px 0; font-variant-numeric: tabular-nums; }
  table { width: 100%; border-collapse: collapse; font-size: 13px; }
  td { padding: 5px 2px; border-bottom: 1px solid color-mix(in srgb, CanvasText 12%, transparent); }
  td.num { text-align: right; font-variant-numeric: tabular-nums; font-weight: 600; }
  .status { max-width: 900px; margin: 0 auto 10px; font-size: 12px; opacity: 0.78; }
  a:focus-visible { outline: 2px solid Highlight; outline-offset: 2px; }
</style>
</head>
<body>
<p class="status" id="sb-dash-status" role="status" aria-live="polite">ScopeBrim dashboard ready.</p>
<main class="grid" id="sb-dash-grid" aria-label="ScopeBrim Approved-Parts Dashboard"></main>
<script type="module">
const DEFAULT_ORG = ${safeOrg};
const statusEl = document.getElementById("sb-dash-status");
const gridEl = document.getElementById("sb-dash-grid");
let nextId = 1;

function renderDashboard(payload) {
  gridEl.replaceChildren();
  const org = (payload && payload.companyId) || DEFAULT_ORG;
  statusEl.textContent = "Approved-parts dashboard for workspace " + String(org) + " (server-scoped data only).";
  const blocks = (payload && Array.isArray(payload.blocks)) ? payload.blocks : [];
  for (const b of blocks) {
    const sec = document.createElement("section");
    sec.setAttribute("role", "region");
    sec.setAttribute("aria-label", String(b.title || b.part));
    const h2 = document.createElement("h2");
    h2.textContent = String(b.title || b.part);
    sec.appendChild(h2);
    const rows = Array.isArray(b.rows) ? b.rows : [];
    if (b.part === "metric_card") {
      const first = rows[0];
      const val = document.createElement("div");
      val.className = "metric";
      val.textContent = first ? String(first.value) : "0";
      const lbl = document.createElement("div");
      lbl.textContent = first ? String(first.label) : "No data";
      sec.append(val, lbl);
    } else {
      const tbl = document.createElement("table");
      const tbody = document.createElement("tbody");
      if (!rows.length) {
        const tr = document.createElement("tr");
        const td = document.createElement("td");
        td.textContent = "No records for this company.";
        tr.appendChild(td);
        tbody.appendChild(tr);
      } else {
        for (const r of rows) {
          const tr = document.createElement("tr");
          const td1 = document.createElement("td");
          td1.textContent = String(r.label || "");
          const td2 = document.createElement("td");
          td2.className = "num";
          td2.textContent = String(r.value || "");
          tr.append(td1, td2);
          tbody.appendChild(tr);
        }
      }
      tbl.appendChild(tbody);
      sec.appendChild(tbl);
    }
    gridEl.appendChild(sec);
  }
}

let initId = 0;
window.addEventListener("message", (ev) => {
  const msg = ev.data;
  if (!msg || typeof msg !== "object") return;
  if (msg.id && msg.id === initId && msg.result) {
    window.parent.postMessage({ jsonrpc: "2.0", method: "ui/notifications/initialized", params: {} }, "*");
  } else if (msg.method === "ui/notifications/tool-result" && msg.params) {
    const sc = msg.params.structuredContent || msg.params;
    if (sc && sc.dashboard) renderDashboard(sc.dashboard);
    else if (sc && Array.isArray(sc.blocks)) renderDashboard(sc);
  }
});

initId = nextId++;
window.parent.postMessage({
  jsonrpc: "2.0",
  id: initId,
  method: "ui/initialize",
  params: {
    appInfo: { name: "scopebrim-dashboard-app", version: "0.2.1" },
    appCapabilities: {},
    protocolVersion: "2026-01-26"
  }
}, "*");
</script>
</body>
</html>`;
}

export const MCP_APP_RESOURCE_URIS = {
  review: REVIEW_SCREEN_URI,
  dashboard: DASHBOARD_RESOURCE_URI,
} as const;
