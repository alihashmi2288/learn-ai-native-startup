import {
  resolveTenantContext,
  type MembershipLookup,
  type VerifiedSession,
} from "../auth/tenant.js";
import type { DsorDoor } from "../dsor/door.js";
import type { Currency } from "../dsor/types.js";

/**
 * Step 22 — Standard MCP App Review Screen (`ui://scopebrim/proposal-review.html`)
 *  - Standard MCP Apps API only (zero Claude-only or ChatGPT-only calls).
 *  - One screen, two faces: renders both the MCP App sandbox bundle AND Step 20's signed approval page.
 *  - Complete text answer behind every screen (`formatReviewTextAnswer`).
 *  - Strict 32 KB payload budget (`MAX_SCREEN_PAYLOAD_BYTES`).
 *  - Customer data ALWAYS escaped as text — never HTML or script.
 */

export const REVIEW_SCREEN_URI = "ui://scopebrim/proposal-review.html";
export const MAX_SCREEN_PAYLOAD_BYTES = 32_768; // 32 KB

export interface ReviewItem {
  readonly id: string;
  readonly label: string;
  readonly suggestion: string;
  readonly riskReason: string;
  readonly ksorRef: string;
}

export interface ReviewScreenPayload {
  readonly proposalId: string;
  readonly title: string;
  readonly currency: Currency;
  readonly totalMinor: string;
  readonly exclusions: readonly string[];
  readonly items: readonly ReviewItem[];
  readonly canApprove: boolean;
}

export function escapeHtmlText(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function formatMinorMoney(amountMinor: string, currency: Currency): string {
  const neg = amountMinor.startsWith("-");
  const digits = neg ? amountMinor.slice(1) : amountMinor;
  const padded = digits.padStart(3, "0");
  const whole = padded.slice(0, -2);
  const frac = padded.slice(-2);
  return `${neg ? "-" : ""}${whole}.${frac} ${currency}`;
}

const utf8Encoder = new TextEncoder();

export function enforcePayloadBudget(payload: ReviewScreenPayload): void {
  const bytes = utf8Encoder.encode(JSON.stringify(payload)).byteLength;
  if (bytes > MAX_SCREEN_PAYLOAD_BYTES) {
    throw new Error(
      `PAYLOAD_BUDGET_EXCEEDED: screen payload is ${bytes} bytes (max ${MAX_SCREEN_PAYLOAD_BYTES}). Send summary items only and fetch details on demand.`
    );
  }
}

/** Complete text answer parity for apps/users with no screen rendering. */
export function formatReviewTextAnswer(payload: ReviewScreenPayload): string {
  enforcePayloadBudget(payload);
  const lines: string[] = [
    `Proposal Review: ${payload.title} (${payload.proposalId})`,
    `Total: ${formatMinorMoney(payload.totalMinor, payload.currency)}`,
    "",
    "Items to review:",
    ...payload.items.map(
      (item, idx) =>
        `  ${idx + 1}. [${item.id}] ${item.label} — Suggestion: ${item.suggestion} (${item.riskReason}; ref: ${item.ksorRef})`
    ),
    "",
    `Exclusions: ${payload.exclusions.join(", ")}`,
    payload.canApprove
      ? "Next step: Reply with accept/corrections or open your signed approval link to approve."
      : "Next step: Read-only preview (viewer role cannot approve). Ask a reviewer or owner to approve.",
  ];
  return lines.join("\n");
}

/**
 * Self-contained HTML/CSS bundle (`ui://` resource AND signed-link approval page).
 * Follows host theme (`color-scheme: light dark`), keyboard accessible, phone-width responsive,
 * and escapes EVERY customer string strictly as text.
 */
export function renderProposalReviewHtml(payload: ReviewScreenPayload): string {
  enforcePayloadBudget(payload);

  const itemsHtml = payload.items
    .map(
      (item) => `
      <li class="card" tabindex="0" aria-label="Review item ${escapeHtmlText(item.label)}">
        <div class="row">
          <strong>${escapeHtmlText(item.label)}</strong>
          <span class="badge">${escapeHtmlText(item.ksorRef)}</span>
        </div>
        <p class="muted">Suggestion: ${escapeHtmlText(item.suggestion)}</p>
        <p class="muted">Reason: ${escapeHtmlText(item.riskReason)}</p>
        ${
          payload.canApprove
            ? `<div class="actions">
                 <button type="button" data-action="accept" data-item-id="${escapeHtmlText(item.id)}" aria-label="Accept ${escapeHtmlText(item.label)}">Accept</button>
                 <button type="button" data-action="correct" data-item-id="${escapeHtmlText(item.id)}" aria-label="Correct ${escapeHtmlText(item.label)}">Request Change</button>
               </div>`
            : ""
        }
      </li>`
    )
    .join("\n");

  const approveControl = payload.canApprove
    ? `<button type="button" class="primary" data-action="approve" aria-label="Approve proposal ${escapeHtmlText(payload.proposalId)}">Approve Proposal</button>`
    : `<p class="muted">Read-only view: reviewer or owner role is required to approve.</p>`;

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtmlText(payload.title)} — ScopeBrim Review</title>
  <style>
    :root { color-scheme: light dark; font-family: system-ui, sans-serif; }
    body { margin: 0; padding: 16px; background: Canvas; color: CanvasText; }
    main { max-width: 680px; margin: 0 auto; }
    .card { border: 1px solid GrayText; border-radius: 8px; padding: 12px; margin-bottom: 10px; list-style: none; }
    .row { display: flex; justify-content: space-between; gap: 8px; flex-wrap: wrap; }
    .badge { font-size: 12px; opacity: 0.85; }
    .muted { opacity: 0.8; margin: 4px 0; }
    .actions { display: flex; gap: 8px; margin-top: 8px; flex-wrap: wrap; }
    button { padding: 8px 12px; border-radius: 6px; border: 1px solid GrayText; cursor: pointer; background: ButtonFace; color: ButtonText; }
    button:focus-visible, .card:focus-visible { outline: 2px solid Highlight; outline-offset: 2px; }
    @media (max-width: 600px) { body { padding: 10px; } .actions button { width: 100%; } }
  </style>
</head>
<body>
  <main role="region" aria-label="ScopeBrim proposal review">
    <h1>${escapeHtmlText(payload.title)}</h1>
    <p><strong>Total:</strong> ${escapeHtmlText(formatMinorMoney(payload.totalMinor, payload.currency))}</p>
    <ul>${itemsHtml}</ul>
    <p><strong>Exclusions:</strong> ${escapeHtmlText(payload.exclusions.join(", "))}</p>
    ${approveControl}
  </main>
</body>
</html>`;
}

/**
 * Per-user half-finished review draft store (mirrors Durable Object named
 * `org:<orgId>:user:<userId>` from verified session — never from tool input).
 */
export function reviewDraftDoKey(orgId: string, userId: string): string {
  if (!orgId.trim() || !userId.trim()) {
    throw new Error("INVALID_DRAFT_KEY");
  }
  return `org:${orgId}:user:${userId}`;
}

export class ReviewDraftStore {
  private readonly drafts = new Map<string, Record<string, "accept" | "correct">>();

  saveDecision(ctx: { orgId: string; userId: string }, proposalId: string, itemId: string, choice: "accept" | "correct"): void {
    const key = `${reviewDraftDoKey(ctx.orgId, ctx.userId)}:${proposalId}`;
    const existing = this.drafts.get(key) ?? {};
    this.drafts.set(key, { ...existing, [itemId]: choice });
  }

  getDraft(ctx: { orgId: string; userId: string }, proposalId: string): Readonly<Record<string, "accept" | "correct">> {
    const key = `${reviewDraftDoKey(ctx.orgId, ctx.userId)}:${proposalId}`;
    return { ...(this.drafts.get(key) ?? {}) };
  }
}

/**
 * Hidden screen-only tool (`submit_proposal_review`).
 * Hidden from the model, YET STILL fully checked on the server via `resolveTenantContext()`.
 */
export async function callHiddenSubmitReviewTool(deps: {
  session: VerifiedSession | null;
  membershipLookup: MembershipLookup;
  door: DsorDoor;
  proposalId: string;
  decision: "approved" | "changes_requested";
  reason: string;
  idempotencyKey: string;
}): Promise<{ ok: boolean; statusCode: 200 | 401 | 403; reason: string }> {
  const resolved = await resolveTenantContext(deps.session, deps.membershipLookup, "proposal:approve");
  if (!resolved.ok) {
    return { ok: false, statusCode: resolved.status, reason: resolved.reason };
  }
  const out = await deps.door.recordApprovalDecision(resolved.ctx, {
    proposalId: deps.proposalId,
    decision: deps.decision,
    reason: deps.reason,
    idempotencyKey: deps.idempotencyKey,
  });
  return {
    ok: out.status === "APPLIED",
    statusCode: out.status === "APPLIED" ? 200 : 403,
    reason: out.reason,
  };
}
