import type { TenantContext } from "../dsor/types.js";
import { signApiWebhook } from "./public-api.js";

/**
 * Step 45 — Deep Customer-Built Integration:
 * Signed, versioned, company-scoped `proposal.ready_for_signoff` webhook.
 */

export interface ProposalReadyWebhookEvent {
  readonly eventId: string;
  readonly eventType: "proposal.ready_for_signoff";
  readonly schemaVersion: "1.0";
  readonly companyId: string;
  readonly proposalId: string;
  readonly totalMinor: string;
  readonly currency: string;
  readonly occurredAt: string;
}

export interface SignedWebhookDelivery {
  readonly targetCompanyId: string;
  readonly event: ProposalReadyWebhookEvent;
  readonly signatureHeader: string;
}

export function buildSignedProposalReadyWebhook(
  ctx: TenantContext,
  input: {
    readonly eventId: string;
    readonly proposalId: string;
    readonly totalMinor: string;
    readonly currency: string;
    readonly subscriberCompanyId: string;
    readonly signingSecret: string;
  }
): { readonly ok: true; readonly delivery: SignedWebhookDelivery } | { readonly ok: false; readonly reason: "CROSS_TENANT_WEBHOOK_BLOCKED" } {
  if (input.subscriberCompanyId !== ctx.companyId) {
    return { ok: false, reason: "CROSS_TENANT_WEBHOOK_BLOCKED" };
  }
  const event: ProposalReadyWebhookEvent = Object.freeze({
    eventId: input.eventId,
    eventType: "proposal.ready_for_signoff",
    schemaVersion: "1.0",
    companyId: ctx.companyId,
    proposalId: input.proposalId,
    totalMinor: input.totalMinor,
    currency: input.currency,
    occurredAt: new Date().toISOString(),
  });
  const sig = signApiWebhook(JSON.stringify(event), input.signingSecret);
  return {
    ok: true,
    delivery: Object.freeze({
      targetCompanyId: input.subscriberCompanyId,
      event,
      signatureHeader: `sha256=${sig}`,
    }),
  };
}
