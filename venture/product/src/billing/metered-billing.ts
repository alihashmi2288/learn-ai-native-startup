import { randomUUID } from "node:crypto";
import type { TenantContext } from "../dsor/types.js";

/**
 * Step 37 — Metered Billing by Accepted Result, Server-Side Paid Check,
 * Disputes & Append-Only Credits (Test Mode / Offline Adapter).
 *
 * Hard rules:
 *   - Only results a person ACCEPTED are charged (rejected drafts = $0).
 *   - Idempotency keys guarantee a repeated usage report charges ONCE.
 *   - Disputes NEVER delete usage rows — upheld disputes append a credit record.
 *   - Paid check runs on the SERVER on every API call, MCP call, & Workflow start.
 *   - Unpaid companies may READ, never start new work.
 *   - Payment ALWAYS happens outside the AI via URL-mode elicitation / link.
 */

export type PlanId = "unpaid_read_only" | "solo_starter" | "agency_team";

export interface BillingPlan {
  readonly id: PlanId;
  readonly name: string;
  readonly monthlyBaseCents: number;
  readonly includedAcceptedResults: number;
  readonly overagePerResultCents: number;
}

export const PLANS: Readonly<Record<PlanId, BillingPlan>> = Object.freeze({
  unpaid_read_only: {
    id: "unpaid_read_only",
    name: "Unpaid / Read-Only",
    monthlyBaseCents: 0,
    includedAcceptedResults: 0,
    overagePerResultCents: 0,
  },
  solo_starter: {
    id: "solo_starter",
    name: "Solo Starter (Self-Serve)",
    monthlyBaseCents: 2000, // $20/mo
    includedAcceptedResults: 5,
    overagePerResultCents: 400, // $4.00 per accepted proposal
  },
  agency_team: {
    id: "agency_team",
    name: "Agency Team (Self-Serve)",
    monthlyBaseCents: 8900, // $89/mo
    includedAcceptedResults: 30,
    overagePerResultCents: 350, // $3.50 per accepted proposal
  },
});

export interface UsageMeterRow {
  readonly meterId: string;
  readonly companyId: string;
  readonly resultId: string;
  readonly idempotencyKey: string;
  readonly accepted: boolean;
  readonly disputed: boolean;
  readonly status: "charged" | "not_charged_rejected" | "credited";
  readonly recordedAt: string;
}

export interface CreditEntry {
  readonly creditId: string;
  readonly companyId: string;
  readonly resultId: string;
  readonly amountCents: number;
  readonly reason: string;
  readonly issuedAt: string;
}

export interface InvoiceSummary {
  readonly companyId: string;
  readonly planId: PlanId;
  readonly acceptedCount: number;
  readonly overageCount: number;
  readonly baseFeeCents: number;
  readonly overageFeeCents: number;
  readonly creditsCents: number;
  readonly totalDueCents: number;
}

export interface PaidCheckBlocked {
  readonly allowed: false;
  readonly status: "PAYMENT_REQUIRED";
  readonly message: string;
  readonly paymentUrl: string;
  /** Standard MCP URL-mode elicitation payload (opens external checkout page). */
  readonly mcpElicitation: {
    readonly mode: "url";
    readonly url: string;
    readonly message: string;
  };
}

export class BillingLedger {
  private readonly subscriptions = new Map<string, BillingPlan>();
  private readonly meterRows: UsageMeterRow[] = [];
  private readonly idempotencySeen = new Set<string>();
  private readonly credits: CreditEntry[] = [];

  setPlan(companyId: string, plan: BillingPlan): void {
    this.subscriptions.set(companyId, plan);
  }

  getPlan(companyId: string): BillingPlan {
    return this.subscriptions.get(companyId) ?? PLANS.unpaid_read_only;
  }

  /**
   * Server-side paid check on every API call, MCP call, and Workflow start.
   * Unpaid companies may READ, never start new work.
   * Returns a URL-mode elicitation link outside the AI when blocked.
   */
  checkPaidAccess(
    ctx: TenantContext,
    options: { readonly isReadOnly: boolean; readonly billingBaseUrl?: string }
  ): { readonly allowed: true } | PaidCheckBlocked {
    if (options.isReadOnly) {
      return { allowed: true };
    }
    const plan = this.getPlan(ctx.companyId);
    if (plan.id !== "unpaid_read_only") {
      return { allowed: true };
    }
    const base = options.billingBaseUrl ?? "https://app.scopebrim.example/billing";
    const paymentUrl = `${base}?company=${encodeURIComponent(ctx.companyId)}`;
    const message =
      "Your workspace needs an active plan to start new work. Complete payment securely on our website (never in chat).";
    return {
      allowed: false,
      status: "PAYMENT_REQUIRED",
      message,
      paymentUrl,
      mcpElicitation: {
        mode: "url",
        url: paymentUrl,
        message,
      },
    };
  }

  /**
   * Reports one result from usage rows.
   * - Rejected drafts are logged with status `not_charged_rejected` ($0).
   * - Duplicate `(companyId, idempotencyKey)` reports are ignored (charges ONCE).
   */
  reportResult(
    ctx: TenantContext,
    input: { readonly resultId: string; readonly accepted: boolean; readonly idempotencyKey: string }
  ): { readonly status: "RECORDED" | "DUPLICATE_IGNORED"; readonly row?: UsageMeterRow } {
    const scopedKey = `${ctx.companyId}:${input.idempotencyKey}`;
    if (this.idempotencySeen.has(scopedKey)) {
      return { status: "DUPLICATE_IGNORED" };
    }
    this.idempotencySeen.add(scopedKey);

    const row: UsageMeterRow = {
      meterId: `mtr-${randomUUID()}`,
      companyId: ctx.companyId,
      resultId: input.resultId,
      idempotencyKey: input.idempotencyKey,
      accepted: input.accepted,
      disputed: false,
      status: input.accepted ? "charged" : "not_charged_rejected",
      recordedAt: new Date().toISOString(),
    };
    this.meterRows.push(row);
    return { status: "RECORDED", row };
  }

  /**
   * Upholds a dispute against a charged result.
   * NEVER deletes the usage row — marks disputed/credited and appends a credit entry.
   */
  upholdDisputeAndIssueCredit(
    ctx: TenantContext,
    input: { readonly resultId: string; readonly reason: string; readonly creditCents?: number }
  ): { readonly ok: true; readonly credit: CreditEntry } | { readonly ok: false; readonly reason: "RESULT_NOT_FOUND" } {
    const idx = this.meterRows.findIndex(
      (r) => r.companyId === ctx.companyId && r.resultId === input.resultId && r.status === "charged"
    );
    if (idx === -1) {
      return { ok: false, reason: "RESULT_NOT_FOUND" };
    }
    const existing = this.meterRows[idx]!;
    this.meterRows[idx] = { ...existing, disputed: true, status: "credited" };

    const plan = this.getPlan(ctx.companyId);
    const amountCents = input.creditCents ?? plan.overagePerResultCents;
    const credit: CreditEntry = Object.freeze({
      creditId: `crd-${randomUUID()}`,
      companyId: ctx.companyId,
      resultId: input.resultId,
      amountCents,
      reason: input.reason,
      issuedAt: new Date().toISOString(),
    });
    this.credits.push(credit);
    return { ok: true, credit };
  }

  /** Builds one company's monthly invoice strictly from its own rows & credits. */
  calculateInvoice(ctx: TenantContext): InvoiceSummary {
    const plan = this.getPlan(ctx.companyId);
    const companyRows = this.meterRows.filter((r) => r.companyId === ctx.companyId);
    const acceptedCharged = companyRows.filter((r) => r.accepted && r.status !== "not_charged_rejected").length;
    const overageCount = Math.max(0, acceptedCharged - plan.includedAcceptedResults);
    const overageFeeCents = overageCount * plan.overagePerResultCents;
    const creditsCents = this.credits
      .filter((c) => c.companyId === ctx.companyId)
      .reduce((acc, c) => acc + c.amountCents, 0);

    const totalDueCents = Math.max(0, plan.monthlyBaseCents + overageFeeCents - creditsCents);
    return {
      companyId: ctx.companyId,
      planId: plan.id,
      acceptedCount: acceptedCharged,
      overageCount,
      baseFeeCents: plan.monthlyBaseCents,
      overageFeeCents,
      creditsCents,
      totalDueCents,
    };
  }

  getAllMeterRowsForCompany(companyId: string): readonly UsageMeterRow[] {
    return this.meterRows.filter((r) => r.companyId === companyId);
  }
}
