import { describe, expect, it } from "vitest";
import type { TenantContext } from "../../src/dsor/types.js";
import { PlaceholderMappingStore } from "../../src/privacy/filter.js";
import {
  AdminAuditLog,
  RETENTION_POLICIES,
  generateMonthlyAccessReview,
  runScheduledRetentionJob,
  type ExpirableLogRecord,
} from "../../src/security/compliance-controls.js";

const ownerA: TenantContext = { companyId: "comp-a", userId: "owner-a", role: "owner", verifiedToken: true };
const viewerA: TenantContext = { companyId: "comp-a", userId: "view-a", role: "viewer", verifiedToken: true };
const ownerB: TenantContext = { companyId: "comp-b", userId: "owner-b", role: "owner", verifiedToken: true };

describe("Step 33 — Security & Compliance Controls", () => {
  it("append-only AdminAuditLog isolates companies and restricts reads to owner", () => {
    const log = new AdminAuditLog();
    const entryA = log.record({ ctx: ownerA, eventType: "sign_in", summary: "Owner signed in via Better Auth" });
    log.record({ ctx: ownerA, eventType: "role_change", targetId: "rev-a", summary: "Assigned reviewer role" });
    log.record({ ctx: ownerB, eventType: "data_export", summary: "Exported Company B proposals" });

    expect(Object.isFrozen(entryA)).toBe(true);

    // Non-owner rejected
    const forbidden = log.readForOwner(viewerA);
    expect(forbidden).toEqual({ ok: false, reason: "FORBIDDEN_OWNER_ONLY" });

    // Owner A sees ONLY Company A events (zero Company B leakage)
    const readA = log.readForOwner(ownerA);
    expect(readA.ok).toBe(true);
    if (readA.ok) {
      expect(readA.entries).toHaveLength(2);
      expect(readA.entries.every((e) => e.companyId === "comp-a")).toBe(true);
    }

    // Owner B sees ONLY Company B events
    const readB = log.readForOwner(ownerB);
    expect(readB.ok).toBe(true);
    if (readB.ok) {
      expect(readB.entries).toHaveLength(1);
      expect(readB.entries[0]?.eventType).toBe("data_export");
    }
  });

  it("monthly access review lists only the owner's company and blocks non-owners", () => {
    const members = [
      { companyId: "comp-a", userId: "owner-a", role: "owner" as const, lastSignInAt: "2026-12-28T10:00:00Z" },
      { companyId: "comp-a", userId: "rev-a", role: "reviewer" as const, lastSignInAt: "2026-12-20T09:00:00Z" },
      { companyId: "comp-b", userId: "owner-b", role: "owner" as const, lastSignInAt: "2026-12-27T11:00:00Z" },
    ];

    expect(generateMonthlyAccessReview(viewerA, members, "2026-12")).toEqual({
      ok: false,
      reason: "FORBIDDEN_OWNER_ONLY",
    });

    const res = generateMonthlyAccessReview(ownerA, members, "2026-12");
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.report.companyId).toBe("comp-a");
      expect(res.report.members).toHaveLength(2);
      expect(res.report.members.every((m) => m.confirmationRequired)).toBe(true);
    }
  });

  it("retention policies forbid forever retention and scheduled job purges expired rows only", () => {
    expect(RETENTION_POLICIES.every((p) => Number.isFinite(p.maxRetentionDays) && p.maxRetentionDays > 0)).toBe(true);

    const dayMs = 24 * 60 * 60 * 1000;
    const nowMs = Date.UTC(2026, 11, 28);

    const placeholderStore = new PlaceholderMappingStore();
    placeholderStore.save(ownerA, "<<PRIVATE_EMAIL_1>>", "a@example.com", "PRIVATE_EMAIL", nowMs - dayMs); // expired
    placeholderStore.save(ownerA, "<<PRIVATE_EMAIL_2>>", "b@example.com", "PRIVATE_EMAIL", nowMs + 5 * dayMs); // active

    const logs: ExpirableLogRecord[] = [
      { id: "l-old", companyId: "comp-a", dataClass: "prompt_gateway_logs", createdAtMs: nowMs - 45 * dayMs },
      { id: "l-fresh", companyId: "comp-a", dataClass: "prompt_gateway_logs", createdAtMs: nowMs - 5 * dayMs },
      { id: "a-keep", companyId: "comp-a", dataClass: "audit_and_decision_ids", createdAtMs: nowMs - 90 * dayMs },
    ];

    const result = runScheduledRetentionJob({ nowMs, placeholderStore, logs });

    expect(result.placeholdersPurged).toBe(1);
    expect(placeholderStore.countForCompany("comp-a")).toBe(1);
    expect(result.logsPurged).toBe(1);
    expect(result.auditIdsPreserved).toBe(1);
    expect(logs.map((l) => l.id)).toEqual(["l-fresh", "a-keep"]);
  });
});
