import type { Role, TenantContext } from "../dsor/types.js";
import type { AdminAuditLog } from "../security/compliance-controls.js";

/**
 * Step 39 — Skills over MCP (Standard Extension Model).
 *
 * Hard rules:
 *   - Shared skills and per-company skills live cleanly apart.
 *   - Per-company skills are ONLY listed/served to their own `ctx.companyId`.
 *   - Every caller-specific list or per-company read sets `cacheControl: "private, no-store"`.
 *   - New versions start as `status: "draft"` and are NEVER served until human-approved.
 *   - Approvals are written to Step 33's append-only `AdminAuditLog`.
 *   - Each company's administrator controls which roles/users may connect (re-checked every call).
 */

export type SkillScope = "shared" | "company";

export interface SkillVersionRecord {
  readonly skillId: string;
  readonly scope: SkillScope;
  readonly companyId: string | null; // null strictly for scope === "shared"
  readonly version: string;
  readonly title: string;
  readonly description: string;
  readonly ksorRuleVersion: string;
  readonly bodyMarkdown: string;
  readonly status: "draft" | "approved";
  readonly approvedBy?: string;
}

export interface CompanyConnectionPolicy {
  readonly companyId: string;
  readonly allowedRoles: readonly Role[];
  readonly deniedUserIds: readonly string[];
}

export class SkillsOverMcpRegistry {
  private readonly skills: SkillVersionRecord[] = [];
  private readonly connectionPolicies = new Map<string, CompanyConnectionPolicy>();

  setConnectionPolicy(policy: CompanyConnectionPolicy): void {
    this.connectionPolicies.set(policy.companyId, policy);
  }

  private isCallerAllowedToConnect(ctx: TenantContext): boolean {
    const policy = this.connectionPolicies.get(ctx.companyId);
    if (!policy) return true; // default open to org members until admin restricts
    if (policy.deniedUserIds.includes(ctx.userId)) return false;
    return policy.allowedRoles.includes(ctx.role);
  }

  /** Registers a new skill version — ALWAYS starts as `draft`. */
  addDraftSkill(input: {
    readonly skillId: string;
    readonly scope: SkillScope;
    readonly companyId: string | null;
    readonly version: string;
    readonly title: string;
    readonly description: string;
    readonly ksorRuleVersion: string;
    readonly bodyMarkdown: string;
  }): SkillVersionRecord {
    if (input.scope === "shared" && input.companyId !== null) {
      throw new Error("SHARED_SKILL_CANNOT_HAVE_COMPANY_ID");
    }
    if (input.scope === "company" && !input.companyId) {
      throw new Error("COMPANY_SKILL_REQUIRES_COMPANY_ID");
    }
    const rec: SkillVersionRecord = Object.freeze({ ...input, status: "draft" as const });
    this.skills.push(rec);
    return rec;
  }

  /**
   * Approves a draft skill version and logs the approval in `AdminAuditLog`.
   * - Company skills: ONLY that company's `owner` may approve.
   * - Shared skills: requires an explicit human approver (`owner` role).
   */
  approveSkillVersion(
    ctx: TenantContext,
    skillId: string,
    version: string,
    auditLog: AdminAuditLog
  ): { readonly ok: true; readonly skill: SkillVersionRecord } | { readonly ok: false; readonly reason: string } {
    if (ctx.role !== "owner") {
      return { ok: false, reason: "FORBIDDEN_OWNER_OR_EXPERT_ONLY" };
    }
    const idx = this.skills.findIndex((s) => s.skillId === skillId && s.version === version);
    if (idx === -1) return { ok: false, reason: "SKILL_NOT_FOUND" };

    const existing = this.skills[idx]!;
    if (existing.scope === "company" && existing.companyId !== ctx.companyId) {
      return { ok: false, reason: "CROSS_COMPANY_FORBIDDEN" };
    }

    const approved: SkillVersionRecord = Object.freeze({
      ...existing,
      status: "approved" as const,
      approvedBy: ctx.userId,
    });
    this.skills[idx] = approved;

    auditLog.record({
      ctx,
      eventType: "admin_action",
      targetId: `${skillId}@${version}`,
      summary: `Approved ${existing.scope} skill ${skillId} v${version} (KSoR ${existing.ksorRuleVersion})`,
    });

    return { ok: true, skill: approved };
  }

  /** Lists approved skills visible to caller — ALWAYS `private, no-store`. */
  listSkills(ctx: TenantContext):
    | {
        readonly ok: true;
        readonly cacheControl: "private, no-store";
        readonly skills: readonly Pick<
          SkillVersionRecord,
          "skillId" | "scope" | "version" | "title" | "description" | "ksorRuleVersion"
        >[];
      }
    | { readonly ok: false; readonly reason: "CONNECTION_NOT_ALLOWED" } {
    if (!this.isCallerAllowedToConnect(ctx)) {
      return { ok: false, reason: "CONNECTION_NOT_ALLOWED" };
    }

    const visible = this.skills
      .filter((s) => s.status === "approved")
      .filter((s) => s.scope === "shared" || s.companyId === ctx.companyId)
      .map((s) => ({
        skillId: s.skillId,
        scope: s.scope,
        version: s.version,
        title: s.title,
        description: s.description,
        ksorRuleVersion: s.ksorRuleVersion,
      }));

    return {
      ok: true,
      cacheControl: "private, no-store",
      skills: visible,
    };
  }

  /** Reads one approved skill — ALWAYS `private, no-store` because auth & connection allowlist are checked per caller. */
  readSkill(
    ctx: TenantContext,
    skillId: string
  ):
    | {
        readonly ok: true;
        readonly cacheControl: "private, no-store";
        readonly skill: SkillVersionRecord;
      }
    | { readonly ok: false; readonly reason: "CONNECTION_NOT_ALLOWED" | "NOT_FOUND" } {
    if (!this.isCallerAllowedToConnect(ctx)) {
      return { ok: false, reason: "CONNECTION_NOT_ALLOWED" };
    }

    const match = [...this.skills]
      .reverse()
      .find(
        (s) =>
          s.skillId === skillId &&
          s.status === "approved" &&
          (s.scope === "shared" || s.companyId === ctx.companyId)
      );

    if (!match) {
      return { ok: false, reason: "NOT_FOUND" };
    }

    return {
      ok: true,
      cacheControl: "private, no-store",
      skill: match,
    };
  }
}
