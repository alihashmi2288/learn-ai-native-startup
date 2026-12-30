import { describe, expect, it } from "vitest";
import { WorkerControlPlane } from "../../src/platform/control-plane.js";
import { AdminAuditLog } from "../../src/security/compliance-controls.js";
import {
  INTERNAL_TENANT_ID,
  INTERNAL_TENANT_OWNER_CTX,
  InternalOperationsRunner,
  RENEWAL_TRACKER_WORKER_ID,
  SUPPORT_TRIAGE_WORKER_ID,
  isEscalationWithinSla,
} from "../../src/operations/internal-workers.js";

function makeRunner() {
  const controlPlane = new WorkerControlPlane();
  const auditLog = new AdminAuditLog();
  const runner = new InternalOperationsRunner(controlPlane, auditLog);
  return { controlPlane, auditLog, runner };
}

const NOW = "2026-12-30T08:00:00.000Z";

describe("Step 46 — Internal Tenant & Operations Workers", () => {
  it("registers both internal workers in WorkerControlPlane with version history", () => {
    const { controlPlane } = makeRunner();
    const sup = controlPlane.getLatest(SUPPORT_TRIAGE_WORKER_ID);
    const ren = controlPlane.getLatest(RENEWAL_TRACKER_WORKER_ID);
    expect(sup?.version).toBe("1.0.0");
    expect(sup?.lifecycle).toBe("active");
    expect(ren?.version).toBe("1.0.0");
    expect(ren?.lifecycle).toBe("active");
    expect(controlPlane.getVersionHistory(SUPPORT_TRIAGE_WORKER_ID)).toHaveLength(1);
    expect(controlPlane.getVersionHistory(RENEWAL_TRACKER_WORKER_ID)).toHaveLength(1);
  });

  it("blocks internal tenant from reading customer private proposal briefs (CROSS_TENANT_BLOCKED)", () => {
    const { runner } = makeRunner();
    const probe = runner.attemptReadCustomerBrief(INTERNAL_TENANT_ID, {
      companyId: "org-customer-a",
      proposalId: "prop-001",
    });
    expect(probe).toEqual({ ok: false, reason: "CROSS_TENANT_BLOCKED" });
  });

  it("blocks unauthorized tools and customer-brief data classes via role contract in code", () => {
    const { runner } = makeRunner();
    const badTool = runner.checkToolAccess(SUPPORT_TRIAGE_WORKER_ID, "issue_full_refund", "public");
    expect(badTool.allowed).toBe(false);
    if (!badTool.allowed) expect(badTool.reason).toContain("TOOL_NOT_IN_CONTRACT");

    const badDataClass = runner.checkToolAccess(RENEWAL_TRACKER_WORKER_ID, "read_contract_metadata", "customer-brief");
    expect(badDataClass.allowed).toBe(false);
    if (!badDataClass.allowed) expect(badDataClass.reason).toContain("DATA_CLASS_NOT_ALLOWED");
  });

  it("support_triage_worker answers approved-doc questions alone and ignores draft docs", () => {
    const { runner } = makeRunner();
    const answered = runner.triageSupportTicket(
      { ticketId: "T-01", question: "How do I connect ScopeBrim via MCP URL?" },
      NOW
    );
    expect(answered.ok).toBe(true);
    if (answered.ok) {
      expect(answered.action).toBe("answered_from_doc");
      if (answered.action === "answered_from_doc") {
        expect(answered.docId).toBe("doc-setup-mcp");
        expect(answered.reply).toContain("/mcp");
      }
    }

    // Draft doc must NEVER be matched — must escalate instead
    const draftAttempt = runner.triageSupportTicket(
      { ticketId: "T-02", question: "Tell me about draft-only-token feature" },
      NOW
    );
    expect(draftAttempt.ok).toBe(true);
    if (draftAttempt.ok) {
      expect(draftAttempt.action).toBe("escalated");
      if (draftAttempt.action === "escalated") {
        expect(draftAttempt.escalation.targetRole).toBe("Founder");
        expect(draftAttempt.escalation.slaMinutes).toBe(1440);
        expect(draftAttempt.escalation.reason).toContain("refused to guess");
      }
    }
  });

  it("support_triage_worker escalates SEV-0 (<15 min) and refunds >$10 (<120 min) with AdminAuditLog entries", () => {
    const { runner, auditLog, controlPlane } = makeRunner();

    const sev0 = runner.triageSupportTicket(
      {
        ticketId: "T-03",
        question: "We might have seen another company record",
        involvesCrossTenantOrSecurity: true,
      },
      NOW
    );
    expect(sev0.ok && sev0.action === "escalated").toBe(true);
    if (sev0.ok && sev0.action === "escalated") {
      expect(sev0.escalation.severity).toBe("SEV-0");
      expect(sev0.escalation.targetRole).toBe("On-call Security / Founder");
      expect(sev0.escalation.slaMinutes).toBe(15);
      expect(isEscalationWithinSla(sev0.escalation, "2026-12-30T08:12:00.000Z")).toBe(true);
      expect(isEscalationWithinSla(sev0.escalation, "2026-12-30T08:20:00.000Z")).toBe(false);
    }

    const bigRefund = runner.triageSupportTicket(
      {
        ticketId: "T-04",
        question: "Please refund our $89 plan",
        refundRequestedCents: 8900,
      },
      NOW
    );
    expect(bigRefund.ok && bigRefund.action === "escalated").toBe(true);
    if (bigRefund.ok && bigRefund.action === "escalated") {
      expect(bigRefund.escalation.severity).toBe("SEV-1");
      expect(bigRefund.escalation.slaMinutes).toBe(120);
      expect(bigRefund.escalation.reason).toContain("8900 cents");
    }

    expect(controlPlane.listAssignmentsForCompany(INTERNAL_TENANT_ID)).toHaveLength(2);
    const audit = auditLog.readForOwner(INTERNAL_TENANT_OWNER_CTX);
    expect(audit.ok).toBe(true);
    if (audit.ok) {
      expect(audit.entries).toHaveLength(2);
      expect(audit.entries[0]?.companyId).toBe(INTERNAL_TENANT_ID);
    }
  });

  it("renewal_tracker_worker stages reminders alone for on-track contracts and skips far-future renewals", () => {
    const { runner } = makeRunner();
    const far = runner.processRenewal(
      {
        companyId: "org-customer-a",
        planId: "solo_starter",
        contractEndDate: "2027-03-15",
        daysUntilRenewal: 75,
        acceptedCount: 4,
        targetMet: true,
      },
      NOW
    );
    expect(far).toEqual({ ok: true, action: "not_due_yet", companyId: "org-customer-a", daysUntilRenewal: 75 });

    const due = runner.processRenewal(
      {
        companyId: "org-customer-b",
        planId: "agency_team",
        contractEndDate: "2027-01-20",
        daysUntilRenewal: 21,
        acceptedCount: 28,
        targetMet: true,
      },
      NOW
    );
    expect(due.ok && due.action === "reminder_staged").toBe(true);
    expect(runner.listStagedReminders()).toHaveLength(1);
    expect(runner.listStagedReminders()[0]?.draftMessage).toContain("Agency Team ($89/mo)");
  });

  it("renewal_tracker_worker escalates missed targets, price changes, free extensions, and churn risks without auto-sending", () => {
    const { runner } = makeRunner();
    const exc = runner.processRenewal(
      {
        companyId: "org-customer-c",
        planId: "agency_team",
        contractEndDate: "2027-01-10",
        daysUntilRenewal: 11,
        acceptedCount: 6,
        targetMet: false,
        priceChangeRequested: true,
        freeExtensionRequested: true,
        churnSignal: true,
      },
      NOW
    );
    expect(exc.ok && exc.action === "escalated").toBe(true);
    if (exc.ok && exc.action === "escalated") {
      expect(exc.escalation.targetRole).toBe("Founder");
      expect(exc.escalation.slaMinutes).toBe(240);
      expect(exc.escalation.reason).toContain("target not met");
      expect(exc.escalation.reason).toContain("Price change");
      expect(exc.escalation.reason).toContain("Free extension");
      expect(exc.escalation.reason).toContain("Churn");
    }
    expect(runner.listStagedReminders()).toHaveLength(0);
  });
});
