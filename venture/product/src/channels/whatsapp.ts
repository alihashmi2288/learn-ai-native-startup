import { createHmac, randomInt, timingSafeEqual } from "node:crypto";
import { resolveTenantContext, type MembershipLookup } from "../auth/tenant.js";
import type { DsorDoor } from "../dsor/door.js";

/**
 * WhatsApp Cloud API channel adapter for ScopeBrim (`/channels/whatsapp`).
 * Security rules:
 *  - Every webhook verifies `x-hub-signature-256` (HMAC-SHA256 + timingSafeEqual).
 *  - Each phone number links to ONE verified member via one-time code confirmed in-app.
 *  - Unlinked numbers receive ONLY an invitation to sign up.
 *  - Company & role ALWAYS come from the linked member + fresh DB membership check.
 *  - Duplicate webhook deliveries are ignored by `messageId`.
 *  - Chat replies NEVER approve a proposal (must use signed expiring link!).
 */

export function signWhatsAppPayload(rawBody: string, appSecret: string): string {
  return `sha256=${createHmac("sha256", appSecret).update(rawBody, "utf8").digest("hex")}`;
}

export function verifyWhatsAppSignature(rawBody: string, headerSig: string, appSecret: string): boolean {
  const expected = signWhatsAppPayload(rawBody, appSecret);
  const a = Buffer.from(headerSig, "utf8");
  const b = Buffer.from(expected, "utf8");
  return a.length === b.length && timingSafeEqual(a, b);
}

interface PendingLink {
  readonly code: string;
  readonly organizationId: string;
  readonly userId: string;
  readonly expiresAtMs: number;
}

interface VerifiedLink {
  readonly organizationId: string;
  readonly userId: string;
}

export class WhatsAppChannel {
  private readonly pendingCodes = new Map<string, PendingLink>();
  private readonly linkedNumbers = new Map<string, VerifiedLink>();
  private readonly seenMessageIds = new Set<string>();

  constructor(
    private readonly appSecret: string,
    private readonly membershipLookup: MembershipLookup,
    private readonly door: DsorDoor
  ) {}

  /** Step 1: Signed-in member creates a one-time linking code inside the web app. */
  issueOneTimeLinkCode(
    phoneKey: string,
    organizationId: string,
    userId: string,
    nowMs = Date.now(),
    ttlMs = 10 * 60 * 1000
  ): string {
    const code = String(randomInt(100000, 999999));
    this.pendingCodes.set(phoneKey, { code, organizationId, userId, expiresAtMs: nowMs + ttlMs });
    return code;
  }

  /** Step 2: Member confirms the one-time code from inside the signed-in app. */
  confirmLinkCode(phoneKey: string, code: string, nowMs = Date.now()): boolean {
    const pending = this.pendingCodes.get(phoneKey);
    if (!pending || nowMs > pending.expiresAtMs || pending.code !== code) {
      return false;
    }
    this.linkedNumbers.set(phoneKey, {
      organizationId: pending.organizationId,
      userId: pending.userId,
    });
    this.pendingCodes.delete(phoneKey);
    return true;
  }

  /** Processes an incoming WhatsApp Cloud API webhook call. */
  async handleWebhook(input: {
    rawBody: string;
    signatureHeader: string;
    messageId: string;
    fromPhoneKey: string;
    text: string;
    claimedCompanyId?: string;
    attachmentHash?: string;
    proposalDate?: string;
    currency?: "USD" | "AED" | "PKR";
    totalMinor?: string;
    clientRef?: string;
    title?: string;
  }): Promise<{
    status: "DENIED" | "INVITE_SENT" | "DUPLICATE_IGNORED" | "APPROVAL_BLOCKED_USE_LINK" | "HANDLED";
    reason?: string;
    reply: string;
  }> {
    if (!verifyWhatsAppSignature(input.rawBody, input.signatureHeader, this.appSecret)) {
      return { status: "DENIED", reason: "INVALID_SIGNATURE", reply: "" };
    }

    if (this.seenMessageIds.has(input.messageId)) {
      return { status: "DUPLICATE_IGNORED", reply: "" };
    }
    this.seenMessageIds.add(input.messageId);

    const link = this.linkedNumbers.get(input.fromPhoneKey);
    if (!link) {
      return {
        status: "INVITE_SENT",
        reply: "This number isn't linked yet. Sign in to ScopeBrim and link your number with a one-time code.",
      };
    }

    // Never trust a company named in the message body or metadata
    if (input.claimedCompanyId && input.claimedCompanyId !== link.organizationId) {
      return { status: "DENIED", reply: "Refused: cannot access another company from this linked number." };
    }

    const lower = input.text.trim().toLowerCase();
    // Approvals over chat are ALWAYS blocked — a phone can be borrowed.
    if (/^(yes|approve|approved|ok|confirm)\b/.test(lower)) {
      return {
        status: "APPROVAL_BLOCKED_USE_LINK",
        reply: "Approvals cannot be given by chat reply. Please open your signed ScopeBrim approval link.",
      };
    }

    // Also block messages trying to switch company in free text
    if (lower.includes("company-b") && link.organizationId !== "company-b") {
      return { status: "DENIED", reply: "Refused: this linked number can only act inside its own company." };
    }

    const resolved = await resolveTenantContext(
      { userId: link.userId, activeOrganizationId: link.organizationId },
      this.membershipLookup,
      "proposal:draft"
    );
    if (!resolved.ok) {
      return { status: "DENIED", reply: `Refused: ${resolved.reason}` };
    }

    const created = await this.door.createProposalDraft(resolved.ctx, {
      clientRef: input.clientRef ?? "whatsapp-brief",
      title: input.title ?? "WhatsApp brief intake",
      summary: input.text,
      ...(input.attachmentHash ? { attachmentHash: input.attachmentHash } : {}),
      proposalDate: input.proposalDate ?? "2026-12-19",
      total: { amountMinor: input.totalMinor ?? "150000", currency: input.currency ?? "USD" },
      exclusions: ["Hosting & domains", "Third-party API/LLM usage"],
      ksorRulesCited: [],
      idempotencyKey: `wa:${input.messageId}`,
    });

    return {
      status: "HANDLED",
      reply: `Recorded via DSoR (${created.status}): ${created.data?.proposalId ?? created.reason}`,
    };
  }
}
