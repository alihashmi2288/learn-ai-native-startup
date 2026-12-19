import { createHash } from "node:crypto";
import { buildApprovalLink, signApprovalToken } from "../approval.js";
import type { DsorDoor } from "../dsor/door.js";
import type { Currency, Role, TenantContext } from "../dsor/types.js";

/**
 * Single Tool Registry for ScopeBrim.
 * Every tool is defined ONCE here and reused by:
 *   - Face 1: Standalone Durable Worker (Step 18)
 *   - Face 2: MCP Connector & Apps (Step 21)
 *
 * HARD RULE: Zero direct database or vendor SDK imports inside src/tools/.
 * Every customer record read/write flows strictly through DsorDoor.
 */

export interface ToolDefinition<TInput = unknown, TOutput = unknown> {
  readonly name: string;
  readonly description: string;
  readonly annotation: "readOnly" | "destructive";
  readonly requiredRole: Role;
  readonly inputSchema: Record<string, unknown>;
  execute(
    ctx: TenantContext,
    deps: { door: DsorDoor; approvalSecret: string; baseUrl?: string | undefined; nowMs?: number | undefined },
    input: TInput
  ): Promise<TOutput>;
}

export interface KsorRuleRef {
  readonly id: string;
  readonly version: string;
  readonly status: "approved" | "draft";
  readonly summary: string;
}

export interface QuoteCalcInput {
  readonly currency: Currency;
  readonly lineItems: readonly { label: string; days: number; dayRate: number; currency: Currency }[];
  readonly discountAmount?: number;
  readonly taxRatePct?: number;
}

export interface QuoteCalcOutput {
  readonly currency: Currency;
  readonly subtotalMinor: string;
  readonly discountMinor: string;
  readonly taxableMinor: string;
  readonly taxMinor: string;
  readonly totalMinor: string;
}

/** Deterministic exact-decimal money calculation (discount before tax, single currency). */
export function calculateDeterministicQuote(input: QuoteCalcInput): QuoteCalcOutput {
  if (!input.lineItems.length) {
    throw new Error("EMPTY_LINE_ITEMS");
  }
  let subtotalMinor = 0n;
  for (const item of input.lineItems) {
    if (item.currency !== input.currency) {
      throw new Error("MIXED_CURRENCY");
    }
    if (!Number.isFinite(item.days) || item.days <= 0) {
      throw new Error("INVALID_DAYS");
    }
    if (!Number.isFinite(item.dayRate) || item.dayRate < 0) {
      throw new Error("INVALID_DAY_RATE");
    }
    const lineCents = BigInt(Math.round(item.days * item.dayRate * 100));
    subtotalMinor += lineCents;
  }

  const discount = input.discountAmount ?? 0;
  if (!Number.isFinite(discount) || discount < 0) {
    throw new Error("INVALID_DISCOUNT");
  }
  const discountMinor = BigInt(Math.round(discount * 100));
  if (discountMinor > subtotalMinor) {
    throw new Error("DISCOUNT_EXCEEDS_SUBTOTAL");
  }

  const taxPct = input.taxRatePct ?? 0;
  if (!Number.isFinite(taxPct) || taxPct < 0 || taxPct > 100) {
    throw new Error("INVALID_TAX_RATE");
  }

  const taxableMinor = subtotalMinor - discountMinor;
  const taxMinor = (taxableMinor * BigInt(Math.round(taxPct * 100)) + 5_000n) / 10_000n;
  const totalMinor = taxableMinor + taxMinor;

  return {
    currency: input.currency,
    subtotalMinor: subtotalMinor.toString(),
    discountMinor: discountMinor.toString(),
    taxableMinor: taxableMinor.toString(),
    taxMinor: taxMinor.toString(),
    totalMinor: totalMinor.toString(),
  };
}

export interface RecordBriefInput {
  readonly clientRef?: string;
  readonly title?: string;
  readonly rawBrief?: string;
  readonly attachmentBytes?: string;
  readonly readable?: boolean;
  readonly proposalDate?: string;
  readonly currency?: Currency;
  readonly totalMinor?: string;
  readonly exclusions?: readonly string[];
  readonly ksorRulesCited?: readonly { id: string; version: string; status: "approved" | "draft" }[];
  readonly idempotencyKey: string;
}

export const listProposalsTool: ToolDefinition<Record<string, never>> = {
  name: "list_proposals",
  description: "List proposals belonging to the signed-in company.",
  annotation: "readOnly",
  requiredRole: "viewer",
  inputSchema: { type: "object", properties: {}, additionalProperties: false },
  async execute(ctx, { door }) {
    return door.listProposals(ctx);
  },
};

export const getProposalTool: ToolDefinition<{ proposalId: string }> = {
  name: "get_proposal",
  description: "Fetch one proposal by ID for the signed-in company.",
  annotation: "readOnly",
  requiredRole: "viewer",
  inputSchema: {
    type: "object",
    required: ["proposalId"],
    properties: { proposalId: { type: "string" } },
    additionalProperties: false,
  },
  async execute(ctx, { door }, input) {
    return door.getProposal(ctx, input.proposalId);
  },
};

export const triageScopeTool: ToolDefinition<{ brief: string; rules: readonly KsorRuleRef[] }> = {
  name: "triage_scope",
  description: "Flag scope risks citing admitted KSoR rule IDs and versions; abstains when uncovered.",
  annotation: "readOnly",
  requiredRole: "viewer",
  inputSchema: {
    type: "object",
    required: ["brief", "rules"],
    properties: { brief: { type: "string" }, rules: { type: "array" } },
    additionalProperties: false,
  },
  async execute(_ctx, _deps, input) {
    const lower = input.brief.toLowerCase();
    const flags: { ruleId: string; version: string; status: string; risk: string }[] = [];
    const admitted = input.rules.filter((r) => r.status === "approved");

    const findRule = (id: string) => admitted.find((r) => r.id === id);

    if (lower.includes("unlimited revision")) {
      const r = findRule("rule-04");
      flags.push(
        r
          ? { ruleId: r.id, version: r.version, status: r.status, risk: "Uncapped revision rounds requested" }
          : { ruleId: "abstain", version: "n/a", status: "no_approved_rule", risk: "No approved rule for revision cap — ask human expert" }
      );
    }
    if (lower.includes("hosting") || lower.includes("domain")) {
      const r = findRule("rule-02");
      flags.push(
        r
          ? { ruleId: r.id, version: r.version, status: r.status, risk: "Pass-through hosting/domain cost detected" }
          : { ruleId: "abstain", version: "n/a", status: "no_approved_rule", risk: "No approved rule for hosting exclusion — ask human expert" }
      );
    }

    return {
      admittedRulesUsed: admitted.map((r) => `${r.id}@${r.version}`),
      draftRulesIgnored: input.rules.filter((r) => r.status === "draft").length,
      flags,
    };
  },
};

export const calculateScopeQuoteTool: ToolDefinition<QuoteCalcInput, QuoteCalcOutput> = {
  name: "calculate_scope_quote",
  description: "Compute deterministic single-currency quote totals (discount before tax, exact integer minor units).",
  annotation: "readOnly",
  requiredRole: "viewer",
  inputSchema: {
    type: "object",
    required: ["currency", "lineItems"],
    properties: {
      currency: { type: "string", enum: ["USD", "AED", "PKR"] },
      lineItems: { type: "array" },
      discountAmount: { type: "number" },
      taxRatePct: { type: "number" },
    },
    additionalProperties: false,
  },
  async execute(_ctx, _deps, input) {
    return calculateDeterministicQuote(input);
  },
};

export const recordBriefProposalTool: ToolDefinition<RecordBriefInput> = {
  name: "record_brief_proposal",
  description:
    "Record a client brief (with optional attachment) into a proposal draft via DSoR. Asks instead of guessing on unreadable/missing fields, flags duplicates, and pauses over-threshold amounts for approval.",
  annotation: "destructive",
  requiredRole: "estimator",
  inputSchema: {
    type: "object",
    required: ["idempotencyKey"],
    properties: {
      clientRef: { type: "string" },
      title: { type: "string" },
      rawBrief: { type: "string" },
      attachmentBytes: { type: "string" },
      readable: { type: "boolean" },
      proposalDate: { type: "string" },
      currency: { type: "string", enum: ["USD", "AED", "PKR"] },
      totalMinor: { type: "string" },
      exclusions: { type: "array", items: { type: "string" } },
      ksorRulesCited: { type: "array" },
      idempotencyKey: { type: "string" },
    },
    additionalProperties: false,
  },
  async execute(ctx, { door }, input) {
    // Never guess unreadable or missing required fields — ask the user first.
    if (input.readable === false) {
      return {
        status: "NEEDS_CLARIFICATION" as const,
        questions: ["The attached brief/receipt could not be read cleanly. Please upload a sharper copy or paste the scope text and total."],
      };
    }
    const missing: string[] = [];
    if (!input.clientRef?.trim()) missing.push("clientRef");
    if (!input.title?.trim()) missing.push("title");
    if (!input.rawBrief?.trim()) missing.push("rawBrief");
    if (!input.currency) missing.push("currency");
    if (!input.totalMinor) missing.push("totalMinor");
    if (!input.proposalDate?.trim()) missing.push("proposalDate");
    if (missing.length > 0) {
      return {
        status: "NEEDS_CLARIFICATION" as const,
        questions: [`Missing required field(s): ${missing.join(", ")}. Please supply them before recording.`],
      };
    }

    const attachmentHash = input.attachmentBytes
      ? createHash("sha256").update(input.attachmentBytes, "utf8").digest("hex")
      : undefined;

    return door.createProposalDraft(ctx, {
      clientRef: input.clientRef!,
      title: input.title!,
      summary: input.rawBrief!,
      attachmentHash,
      proposalDate: input.proposalDate!,
      total: { amountMinor: input.totalMinor!, currency: input.currency! },
      exclusions: input.exclusions ?? ["Hosting & domains", "Third-party API/LLM usage", "Payment gateway fees"],
      ksorRulesCited: input.ksorRulesCited ?? [],
      idempotencyKey: input.idempotencyKey,
    });
  },
};

export const requestApprovalTool: ToolDefinition<{
  proposalId: string;
  reviewerId: string;
  ttlSeconds?: number;
}> = {
  name: "request_approval",
  description: "Issue a signed, expiring approval link for a named reviewer and hibernate with zero polling.",
  annotation: "destructive",
  requiredRole: "estimator",
  inputSchema: {
    type: "object",
    required: ["proposalId", "reviewerId"],
    properties: {
      proposalId: { type: "string" },
      reviewerId: { type: "string" },
      ttlSeconds: { type: "number" },
    },
    additionalProperties: false,
  },
  async execute(ctx, { door, approvalSecret, baseUrl, nowMs }, input) {
    const found = await door.getProposal(ctx, input.proposalId);
    if (!found.data) {
      return { status: "DENIED" as const, reason: "NOT_FOUND" };
    }
    const ttlMs = (input.ttlSeconds ?? 7 * 24 * 60 * 60) * 1000;
    const expiresAtMs = (nowMs ?? Date.now()) + ttlMs;
    const actionHash = createHash("sha256")
      .update(`${found.data.proposalId}:${found.data.version}:${found.data.total.amountMinor}:${found.data.total.currency}`)
      .digest("hex");
    const token = signApprovalToken(
      {
        companyId: ctx.companyId,
        proposalId: found.data.proposalId,
        reviewerId: input.reviewerId,
        actionHash,
        expiresAtMs,
      },
      approvalSecret
    );
    return {
      status: "AWAITING_APPROVAL" as const,
      proposalId: found.data.proposalId,
      reviewerId: input.reviewerId,
      expiresAtMs,
      approvalLink: buildApprovalLink(baseUrl ?? "https://app.scopebrim.example", token),
      token,
      activeLoops: 0, // Hibernated: zero polling/cost while waiting
    };
  },
};

export const TOOL_REGISTRY = [
  listProposalsTool,
  getProposalTool,
  triageScopeTool,
  calculateScopeQuoteTool,
  recordBriefProposalTool,
  requestApprovalTool,
] as const;
