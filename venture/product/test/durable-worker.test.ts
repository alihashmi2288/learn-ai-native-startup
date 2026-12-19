import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { verifyApprovalToken } from "../src/approval.js";
import { FakeProposalAdapter } from "../src/dsor/adapters/fake.js";
import { DsorDoor } from "../src/dsor/door.js";
import type { TenantContext } from "../src/dsor/types.js";
import {
  InMemoryMemoStore,
  ScopeBrimWorkerDO,
  conversationDoName,
} from "../src/durable-worker.js";
import {
  calculateDeterministicQuote,
  recordBriefProposalTool,
  triageScopeTool,
} from "../src/tools/registry.js";

const SECRET = "test-only-hmac-secret-not-for-prod";
const ownerA: TenantContext = { companyId: "company-a", userId: "owner-a", role: "owner", verifiedToken: true };
const estimatorA: TenantContext = { companyId: "company-a", userId: "est-a", role: "estimator", verifiedToken: true };
const wrongReviewer: TenantContext = { companyId: "company-a", userId: "other-user", role: "owner", verifiedToken: true };

describe("Step 18 — ScopeBrim Durable Worker hard tests", () => {
  it("names Durable Objects from verified company and conversation", () => {
    expect(conversationDoName("company-a", "conv-42")).toBe("company:company-a:conversation:conv-42");
  });

  it("crash right after record_brief_proposal never creates a duplicate on replay", async () => {
    const port = new FakeProposalAdapter();
    const door = new DsorDoor(port);
    const memo = new InMemoryMemoStore();
    const worker = new ScopeBrimWorkerDO("company-a", "conv-1", door, memo, SECRET);

    const brief = {
      clientRef: "karachi-studio",
      title: "Next.js storefront",
      rawBrief: "Build storefront with checkout",
      proposalDate: "2026-12-19",
      currency: "AED" as const,
      totalMinor: "880000",
      idempotencyKey: "brief-idem-001",
    };

    // First attempt crashes immediately after the DB write
    await expect(
      worker.handleBriefMessage(estimatorA, brief, { simulateCrashAfterWrite: true, reviewerId: "owner-a" })
    ).rejects.toThrow("SIMULATED_CRASH_AFTER_SIDE_EFFECT");

    // Replay after restart uses same idempotency key — must NOT create a second proposal!
    await worker.handleBriefMessage(estimatorA, brief, { reviewerId: "owner-a" });
    const rows = await port.listProposals(ownerA);
    expect(rows.length).toBe(1);
    expect(rows[0]?.status).toBe("awaiting_approval");
  });

  it("handles two simultaneous messages sequentially without corrupting DO state", async () => {
    const port = new FakeProposalAdapter();
    const door = new DsorDoor(port);
    const worker = new ScopeBrimWorkerDO("company-a", "conv-race", door, new InMemoryMemoStore(), SECRET);

    const [r1, r2] = await Promise.all([
      worker.handleBriefMessage(estimatorA, {
        clientRef: "client-1",
        title: "Site A",
        rawBrief: "Brief A",
        proposalDate: "2026-12-19",
        currency: "USD",
        totalMinor: "120000",
        idempotencyKey: "race-1",
      }),
      worker.handleBriefMessage(estimatorA, {
        clientRef: "client-2",
        title: "Site B",
        rawBrief: "Brief B",
        proposalDate: "2026-12-19",
        currency: "USD",
        totalMinor: "150000",
        idempotencyKey: "race-2",
      }),
    ]);

    expect((r1.recorded as { status: string }).status).toBe("APPLIED");
    expect((r2.recorded as { status: string }).status).toBe("APPLIED");
    expect(worker.getState().handledMessages).toBe(2);
    expect((await port.listProposals(ownerA)).length).toBe(2);
  });

  it("approval lifecycle: hibernates at 0 loops, supports approve, reject, expiry, tamper & wrong reviewer", async () => {
    const port = new FakeProposalAdapter();
    const door = new DsorDoor(port, { approvalThresholdMinor: 100_000n });
    const worker = new ScopeBrimWorkerDO("company-a", "conv-app", door, new InMemoryMemoStore(), SECRET);
    const t0 = Date.UTC(2026, 11, 19, 12, 0, 0);

    const created = await worker.handleBriefMessage(
      estimatorA,
      {
        clientRef: "dubai-retail",
        title: "E-commerce build",
        rawBrief: "Custom catalog + cart",
        proposalDate: "2026-12-19",
        currency: "AED",
        totalMinor: "880000",
        idempotencyKey: "app-001",
      },
      { reviewerId: "owner-a", nowMs: t0 }
    );

    const token = (created.approval as { token: string }).token;
    // Hibernated: zero active polling loops while waiting days
    expect(worker.getState().hibernated).toBe(true);
    expect(worker.getState().activeLoops).toBe(0);

    // Tampered signature refused
    expect(verifyApprovalToken(`${token}x`, SECRET, { companyId: "company-a", reviewerId: "owner-a", nowMs: t0 }).ok).toBe(false);

    // Wrong reviewer refused
    const wrong = await worker.handleApprovalCallback(wrongReviewer, token, "approved", "no", "k-wrong", t0);
    expect(wrong.status).toBe("DENIED");

    // Expired link refused (8 days later > 7 day TTL)
    const eightDaysMs = t0 + 8 * 24 * 60 * 60 * 1000;
    const expired = await worker.handleApprovalCallback(ownerA, token, "approved", "too late", "k-exp", eightDaysMs);
    expect(expired.status).toBe("DENIED");
    expect(expired.reason).toBe("EXPIRED");

    // Reject changes proposal status to changes_requested (never ready_to_send)
    const rejected = await worker.handleApprovalCallback(ownerA, token, "changes_requested", "Add tax note", "k-rej", t0 + 1000);
    expect(rejected.status).toBe("APPLIED");
    const propAfterReject = await port.getProposal(ownerA, (created.recorded as { data: { proposalId: string } }).data.proposalId);
    expect(propAfterReject?.status).toBe("changes_requested");

    // Approve updates state and wakes worker cleanly
    const approved = await worker.handleApprovalCallback(ownerA, token, "approved", "Looks solid", "k-ok", t0 + 2000);
    expect(approved.status).toBe("APPLIED");
    expect(worker.getState().hibernated).toBe(false);
  });

  it("asks instead of guessing on unreadable brief and flags duplicate attachment hash", async () => {
    const port = new FakeProposalAdapter();
    const door = new DsorDoor(port);

    const unreadable = await recordBriefProposalTool.execute(
      estimatorA,
      { door, approvalSecret: SECRET },
      { readable: false, idempotencyKey: "unread-1" }
    );
    expect((unreadable as { status: string }).status).toBe("NEEDS_CLARIFICATION");

    const first = await recordBriefProposalTool.execute(
      estimatorA,
      { door, approvalSecret: SECRET },
      {
        clientRef: "acme",
        title: "Site",
        rawBrief: "5-page marketing site",
        attachmentBytes: "same-pdf-bytes",
        proposalDate: "2026-12-19",
        currency: "USD",
        totalMinor: "120000",
        idempotencyKey: "dup-1",
      }
    );
    expect((first as { status: string }).status).toBe("APPLIED");

    const second = await recordBriefProposalTool.execute(
      estimatorA,
      { door, approvalSecret: SECRET },
      {
        clientRef: "acme",
        title: "Site copy",
        rawBrief: "5-page marketing site",
        attachmentBytes: "same-pdf-bytes",
        proposalDate: "2026-12-19",
        currency: "USD",
        totalMinor: "120000",
        idempotencyKey: "dup-2",
      }
    );
    expect((second as { data: { possibleDuplicateOf?: string } }).data.possibleDuplicateOf).toBe(
      (first as { data: { proposalId: string } }).data.proposalId
    );
  });

  it("deterministic quote rejects mixed currencies and invalid numeric inputs", () => {
    expect(() =>
      calculateDeterministicQuote({
        currency: "USD",
        lineItems: [{ label: "Dev", days: 2, dayRate: 500, currency: "AED" }],
      })
    ).toThrow("MIXED_CURRENCY");

    expect(() =>
      calculateDeterministicQuote({
        currency: "USD",
        lineItems: [{ label: "Dev", days: Number.NaN, dayRate: 500, currency: "USD" }],
      })
    ).toThrow("INVALID_DAYS");

    expect(() =>
      calculateDeterministicQuote({
        currency: "USD",
        lineItems: [{ label: "Dev", days: 2, dayRate: 500, currency: "USD" }],
        taxRatePct: 120,
      })
    ).toThrow("INVALID_TAX_RATE");

    // Happy path: $1,000 - $100 discount = $900 taxable + 10% tax ($90) = $990.00
    const ok = calculateDeterministicQuote({
      currency: "USD",
      lineItems: [{ label: "Build", days: 2, dayRate: 500, currency: "USD" }],
      discountAmount: 100,
      taxRatePct: 10,
    });
    expect(ok.totalMinor).toBe("99000");
  });

  it("triage_scope ignores unapproved draft KSoR rules and abstains honestly", async () => {
    const res = (await triageScopeTool.execute(
      ownerA,
      { door: new DsorDoor(new FakeProposalAdapter()), approvalSecret: SECRET },
      {
        brief: "Need unlimited revisions and hosting included",
        rules: [
          { id: "rule-02", version: "0.1.0", status: "draft", summary: "Separate hosting" },
          { id: "rule-04", version: "0.1.0", status: "draft", summary: "Cap revisions" },
        ],
      }
    )) as { draftRulesIgnored: number; flags: { ruleId: string }[] };
    expect(res.draftRulesIgnored).toBe(2);
    expect(res.flags.every((f) => f.ruleId === "abstain")).toBe(true);
  });

  it("no tool in src/tools/ imports a database driver directly", () => {
    const dir = join(process.cwd(), "src", "tools");
    for (const file of readdirSync(dir)) {
      const text = readFileSync(join(dir, file), "utf8");
      expect(text).not.toMatch(/from\s+["'](@neondatabase|pg|prisma|drizzle-orm)/);
    }
  });
});
