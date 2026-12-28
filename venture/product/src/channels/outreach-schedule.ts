/**
 * Step 41 — Scheduled Outreach Batch Drafter (Human-Approved Only).
 *
 * Hard rules:
 *   - Tracker rows carry anonymized `leadId` ONLY (zero emails, phones, or names in Git).
 *   - At most 2 follow-ups per lead (`MAX_FOLLOW_UPS = 2`).
 *   - NO message may ever transition to `ready_to_send` without explicit founder approval.
 */

export const MAX_FOLLOW_UPS = 2;

export interface OutreachLeadRow {
  readonly leadId: string;
  readonly segment: "agency_2_10" | "solo_web_dev";
  readonly experimentId: string;
  readonly source?: string; // GDPR Art. 14 provenance (no PII)
  readonly suppressed?: boolean; // Global opt-out across ALL experiments
  readonly followUpsSent: number;
  readonly status: "queued" | "contacted" | "replied" | "closed_no_reply" | "opted_out";
}

export interface DraftedOutreachMessage {
  readonly leadId: string;
  readonly touchNumber: 1 | 2 | 3;
  readonly approvedByFounder: boolean;
  readonly subject: string;
  readonly bodyPreview: string;
}

const PII_PATTERN = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/;

/** Drafts the next scheduled outreach batch while enforcing zero-PII & <=2 follow-ups. */
export function draftScheduledOutreachBatch(
  leads: readonly OutreachLeadRow[]
): { readonly drafted: DraftedOutreachMessage[]; readonly skipped: readonly { leadId: string; reason: string }[] } {
  const drafted: DraftedOutreachMessage[] = [];
  const skipped: { leadId: string; reason: string }[] = [];

  for (const lead of leads) {
    if (PII_PATTERN.test(lead.leadId)) {
      skipped.push({ leadId: "[REDACTED_PII]", reason: "PII_NOT_ALLOWED_IN_TRACKER" });
      continue;
    }
    if (lead.suppressed || lead.status === "opted_out") {
      skipped.push({ leadId: lead.leadId, reason: "LEAD_SUPPRESSED_OPTED_OUT" });
      continue;
    }
    if (lead.status === "replied" || lead.status === "closed_no_reply") {
      skipped.push({ leadId: lead.leadId, reason: `STATUS_${lead.status.toUpperCase()}` });
      continue;
    }
    if (lead.followUpsSent >= MAX_FOLLOW_UPS && lead.status === "contacted") {
      skipped.push({ leadId: lead.leadId, reason: "MAX_FOLLOW_UPS_REACHED" });
      continue;
    }

    const touchNumber = (lead.status === "queued" ? 1 : Math.min(3, lead.followUpsSent + 2)) as 1 | 2 | 3;
    drafted.push({
      leadId: lead.leadId,
      touchNumber,
      approvedByFounder: false, // ALWAYS requires explicit human approval!
      subject:
        touchNumber === 1
          ? "Quick question on how your team handles scope exclusions"
          : `Following up (touch ${touchNumber}/3) — ScopeBrim risk checklist`,
      bodyPreview: `[Draft for ${lead.leadId} — segment ${lead.segment}, exp ${lead.experimentId}. Edit & approve before sending.]`,
    });
  }

  return { drafted, skipped };
}

/** Releases a batch strictly when founder approval is true. */
export function releaseApprovedBatch(
  messages: readonly DraftedOutreachMessage[],
  approvedBy: string
): { readonly ok: true; readonly readyCount: number; readonly approvedBy: string } | { readonly ok: false; readonly reason: "HUMAN_APPROVAL_REQUIRED" } {
  if (!approvedBy.trim() || messages.some((m) => !m.approvedByFounder)) {
    return { ok: false, reason: "HUMAN_APPROVAL_REQUIRED" };
  }
  return { ok: true, readyCount: messages.length, approvedBy };
}
