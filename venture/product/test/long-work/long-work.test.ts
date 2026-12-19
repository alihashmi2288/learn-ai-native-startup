import { describe, expect, it } from "vitest";
import { InMemoryOrgStore } from "../../src/auth/tenant.js";
import { FakeProposalAdapter } from "../../src/dsor/adapters/fake.js";
import { DsorDoor } from "../../src/dsor/door.js";
import { LongWorkController, ScopedEventQueue, type LongWorkEvent } from "../../src/mcp/long-work.js";
import { CaseFileStore } from "../../src/ssor/case-file.js";
import { ProposalLifecycleWorkflowEngine, WorkerCoordinatorDO } from "../../src/workflow/proposal-workflow.js";

const SEAL_SECRET = "test-only-seal-secret-not-for-prod";
const WH_SECRET = "test-only-wh-secret-not-for-prod";

function setup() {
  const orgs = new InMemoryOrgStore();
  orgs.addMember("company-a", "u-rev-a", "reviewer");
  orgs.addMember("company-a", "u-other-a", "reviewer");
  orgs.addMember("company-a", "u-view-a", "viewer");
  orgs.addMember("company-b", "u-rev-b", "reviewer");

  const port = new FakeProposalAdapter();
  const door = new DsorDoor(port);
  const events = new ScopedEventQueue();
  const engine = new ProposalLifecycleWorkflowEngine(new CaseFileStore(), new WorkerCoordinatorDO(1.0), WH_SECRET);
  const ctrl = new LongWorkController(engine, events, orgs, door, SEAL_SECRET);

  return { orgs, port, door, events, ctrl };
}

describe("Step 23 — Tasks, Events, Sealed Confirmations & Runtime Authority", () => {
  it("starts a task handle backed by Workflow and isolates get_job_status per company", async () => {
    const { ctrl } = setup();
    const started = await ctrl.startProposalTask(
      { userId: "u-rev-a", activeOrganizationId: "company-a" },
      { period: "2026-12", slug: "acme-mvp", title: "Confidential raw client secret text" }
    );
    expect(started.ok).toBe(true);
    if (!started.ok) return;

    const statusA = await ctrl.getJobStatus({ userId: "u-rev-a", activeOrganizationId: "company-a" }, started.taskHandle);
    expect(statusA.ok).toBe(true);
    if (statusA.ok) expect(statusA.status).toBe("waiting_review");

    // Company B cannot inspect Company A's task handle
    const statusB = await ctrl.getJobStatus({ userId: "u-rev-b", activeOrganizationId: "company-b" }, started.taskHandle);
    expect(statusB.ok).toBe(false);
    if (!statusB.ok) expect(statusB.statusCode).toBe(404);
  });

  it("delivers events strictly to same-company subscribers with zero record contents", async () => {
    const { ctrl, events } = setup();
    const seenA: LongWorkEvent[] = [];
    const seenB: LongWorkEvent[] = [];
    events.subscribe({ subscriberId: "sub-a", companyId: "company-a", onEvent: (e) => seenA.push(e) });
    events.subscribe({ subscriberId: "sub-b", companyId: "company-b", onEvent: (e) => seenB.push(e) });

    await ctrl.startProposalTask(
      { userId: "u-rev-a", activeOrganizationId: "company-a" },
      { period: "2026-12", slug: "site-1", title: "SUPER SECRET CLIENT BRIEF CONTENT" }
    );

    expect(seenA.length).toBe(1);
    expect(seenB.length).toBe(0);
    expect(JSON.stringify(seenA[0])).not.toContain("SUPER SECRET CLIENT BRIEF CONTENT");
  });

  it("two-call fallback seals state and blocks replay by wrong user, wrong company, changed args, or expiry", async () => {
    const { ctrl, door } = setup();
    const created = await door.createProposalDraft(
      { companyId: "company-a", userId: "u-rev-a", role: "estimator", verifiedToken: true },
      {
        clientRef: "acme",
        title: "Storefront",
        summary: "Test",
        proposalDate: "2026-12-19",
        total: { amountMinor: "120000", currency: "USD" },
        exclusions: ["Hosting"],
        ksorRulesCited: [],
        idempotencyKey: "lw-1",
      }
    );
    const args = { proposalId: created.data!.proposalId, decision: "approved" as const, reason: "Checked" };
    const t0 = Date.UTC(2026, 11, 19, 10, 0, 0);

    const req = await ctrl.beginApproveConfirmation({ userId: "u-rev-a", activeOrganizationId: "company-a" }, args, t0);
    expect(req.ok).toBe(true);
    if (!req.ok) return;

    // Wrong user replay refused
    const wrongUser = await ctrl.confirmApproveAction(
      { userId: "u-other-a", activeOrganizationId: "company-a" },
      args,
      req.requestState,
      "k-1",
      t0 + 1000
    );
    expect(wrongUser.ok).toBe(false);
    expect(wrongUser.reason).toBe("WRONG_USER");

    // Wrong company replay refused
    const wrongCompany = await ctrl.confirmApproveAction(
      { userId: "u-rev-b", activeOrganizationId: "company-b" },
      args,
      req.requestState,
      "k-2",
      t0 + 1000
    );
    expect(wrongCompany.ok).toBe(false);

    // Changed arguments refused
    const changedArgs = await ctrl.confirmApproveAction(
      { userId: "u-rev-a", activeOrganizationId: "company-a" },
      { ...args, reason: "Tampered reason" },
      req.requestState,
      "k-3",
      t0 + 1000
    );
    expect(changedArgs.ok).toBe(false);
    expect(changedArgs.reason).toBe("ARGS_CHANGED");

    // Expired confirmation refused (20 min > 15 min TTL)
    const expired = await ctrl.confirmApproveAction(
      { userId: "u-rev-a", activeOrganizationId: "company-a" },
      args,
      req.requestState,
      "k-4",
      t0 + 20 * 60 * 1000
    );
    expect(expired.ok).toBe(false);
    expect(expired.reason).toBe("STATE_EXPIRED");

    // Valid confirmation succeeds
    const valid = await ctrl.confirmApproveAction(
      { userId: "u-rev-a", activeOrganizationId: "company-a" },
      args,
      req.requestState,
      "k-5",
      t0 + 5000
    );
    expect(valid.ok).toBe(true);
    expect(valid.statusCode).toBe(200);
  });

  it("stops consequential step immediately when reviewer is removed mid-run", async () => {
    const { ctrl, orgs } = setup();
    expect(await ctrl.checkRuntimeAuthorityBeforeStep("company-a", "u-rev-a")).toEqual({ allowed: true });

    orgs.removeMember("company-a", "u-rev-a");
    const after = await ctrl.checkRuntimeAuthorityBeforeStep("company-a", "u-rev-a");
    expect(after.allowed).toBe(false);
    if (!after.allowed) expect(after.reason).toContain("AUTHORITY_REVOKED_MID_RUN");
  });
});
