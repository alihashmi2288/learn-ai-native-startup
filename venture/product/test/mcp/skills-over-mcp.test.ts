import { describe, expect, it } from "vitest";
import type { TenantContext } from "../../src/dsor/types.js";
import { AdminAuditLog } from "../../src/security/compliance-controls.js";
import { SkillsOverMcpRegistry } from "../../src/mcp/skills-server.js";

const ownerA: TenantContext = { companyId: "comp-a", userId: "owner-a", role: "owner", verifiedToken: true };
const viewerA: TenantContext = { companyId: "comp-a", userId: "viewer-a", role: "viewer", verifiedToken: true };
const ownerB: TenantContext = { companyId: "comp-b", userId: "owner-b", role: "owner", verifiedToken: true };

describe("Step 39 — Skills over MCP", () => {
  it("isolates per-company skills, caches caller-specific responses privately, never serves drafts, and logs approvals", () => {
    const reg = new SkillsOverMcpRegistry();
    const audit = new AdminAuditLog();

    reg.addDraftSkill({
      skillId: "scope-risk-triage",
      scope: "shared",
      companyId: null,
      version: "1.0.0",
      title: "Scope Risk Triage",
      description: "Shared ScopeBrim triage checklist",
      ksorRuleVersion: "ksor-v1.0",
      bodyMarkdown: "# Shared Risk Triage",
    });

    reg.addDraftSkill({
      skillId: "comp-a-rules",
      scope: "company",
      companyId: "comp-a",
      version: "1.0.0",
      title: "Harbor Studio Defaults",
      description: "Min 40% deposit & AED/USD quoting rules",
      ksorRuleVersion: "comp-a-v1",
      bodyMarkdown: "# Secret Company A Rules",
    });

    // Drafts are NEVER listed or served
    expect(reg.listSkills(ownerA)).toMatchObject({ ok: true, cacheControl: "private, no-store", skills: [] });
    expect(reg.readSkill(ownerA, "comp-a-rules")).toEqual({ ok: false, reason: "NOT_FOUND" });

    // Non-owner cannot approve; Company B owner cannot approve Company A's skill
    expect(reg.approveSkillVersion(viewerA, "comp-a-rules", "1.0.0", audit).ok).toBe(false);
    expect(reg.approveSkillVersion(ownerB, "comp-a-rules", "1.0.0", audit).ok).toBe(false);

    // Owner A approves both -> logged in AdminAuditLog
    expect(reg.approveSkillVersion(ownerA, "scope-risk-triage", "1.0.0", audit).ok).toBe(true);
    expect(reg.approveSkillVersion(ownerA, "comp-a-rules", "1.0.0", audit).ok).toBe(true);
    const auditRead = audit.readForOwner(ownerA);
    expect(auditRead.ok && auditRead.entries.length).toBe(2);

    // Company A sees BOTH (list cached privately!)
    const listA = reg.listSkills(ownerA);
    expect(listA.ok).toBe(true);
    if (listA.ok) {
      expect(listA.cacheControl).toBe("private, no-store");
      expect(listA.skills.map((s) => s.skillId)).toEqual(["scope-risk-triage", "comp-a-rules"]);
    }

    // Per-company AND authenticated/allowlist-checked shared reads are cached privately
    const readCompA = reg.readSkill(ownerA, "comp-a-rules");
    expect(readCompA).toMatchObject({ ok: true, cacheControl: "private, no-store" });
    const readShared = reg.readSkill(ownerB, "scope-risk-triage");
    expect(readShared).toMatchObject({ ok: true, cacheControl: "private, no-store" });

    // Company B NEVER sees or reads Company A's per-company skill
    const listB = reg.listSkills(ownerB);
    expect(listB.ok).toBe(true);
    if (listB.ok) {
      expect(listB.skills.map((s) => s.skillId)).toEqual(["scope-risk-triage"]);
    }
    expect(reg.readSkill(ownerB, "comp-a-rules")).toEqual({ ok: false, reason: "NOT_FOUND" });
  });

  it("enforces admin connection allowlist on every call", () => {
    const reg = new SkillsOverMcpRegistry();
    const audit = new AdminAuditLog();

    reg.addDraftSkill({
      skillId: "scope-risk-triage",
      scope: "shared",
      companyId: null,
      version: "1.0.0",
      title: "Shared",
      description: "Shared triage",
      ksorRuleVersion: "ksor-v1.0",
      bodyMarkdown: "# Shared",
    });
    reg.approveSkillVersion(ownerA, "scope-risk-triage", "1.0.0", audit);

    // Company A admin restricts connections to owners only (blocks viewerA)
    reg.setConnectionPolicy({ companyId: "comp-a", allowedRoles: ["owner"], deniedUserIds: [] });

    expect(reg.listSkills(ownerA).ok).toBe(true);
    expect(reg.listSkills(viewerA)).toEqual({ ok: false, reason: "CONNECTION_NOT_ALLOWED" });
    expect(reg.readSkill(viewerA, "scope-risk-triage")).toEqual({ ok: false, reason: "CONNECTION_NOT_ALLOWED" });

    // Removed Better Auth org member loses access on the very next call
    const removedMember: TenantContext = { companyId: "comp-a", userId: "ex-staff-1", role: "owner", verifiedToken: true };
    expect(reg.listSkills(removedMember).ok).toBe(true);
    reg.setConnectionPolicy({ companyId: "comp-a", allowedRoles: ["owner"], deniedUserIds: ["ex-staff-1"] });
    expect(reg.listSkills(removedMember)).toEqual({ ok: false, reason: "CONNECTION_NOT_ALLOWED" });
    expect(reg.readSkill(removedMember, "scope-risk-triage")).toEqual({ ok: false, reason: "CONNECTION_NOT_ALLOWED" });
  });
});
