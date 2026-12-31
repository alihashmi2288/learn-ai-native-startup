Done when: ScopeBrim maps every founder bottleneck ranked by 1-week stall cost, registers ScopeBrim as internal tenant `org-scopebrim-internal` with two role-contracted AI Workers (`support_triage_worker` and `renewal_tracker_worker`) inside `WorkerControlPlane` with code-enforced tenant isolation and named-role SLA escalations logged in `AdminAuditLog`, passes Vitest tests from recorded synthetic scenarios, and leaves `week-away.md` honestly marked `[PENDING REAL 5-WORKING-DAY WEEK AWAY]`.

**Waiting on time:** Real 5-working-day unreachable-founder week away (backup approver role **`[PENDING assignment]`**; book dates once ≥1 live pilot runs on deployed staging/prod). Nothing about the week away is filled in early.

# Step 46 — The Company Runs on Workers

## What I built

- **`venture/docs/operations/bottleneck-map.md`** — ranked every workflow, decision, and approval still routing through the founder by 1-week stall cost, placing each on the Panaversity Process Automation Ladder and picking **support triage** and **renewal tracking** first.
- **`venture/product/docs/internal-workers.md`** — written role contracts for internal tenant `org-scopebrim-internal` (`support_triage_worker` and `renewal_tracker_worker`): allowed tools, data classes, what each may do alone, escalation triggers, named target roles, SLAs, and forbidden actions.
- **`venture/product/src/operations/internal-workers.ts`** — registers both workers in `WorkerControlPlane`, enforces `assertWorkerCanCallTool()` on every action, blocks cross-tenant reads of customer private proposal briefs (`CROSS_TENANT_BLOCKED`), excludes unapproved draft help docs, logs escalations with SLA deadlines to `AdminAuditLog`, and includes `isEscalationWithinSla()`.
- **`venture/product/test/operations/internal-workers.test.ts`** — 7 offline Vitest tests covering control-plane registration/versioning, cross-tenant block, unauthorized tool/data-class refusal, approved-doc matching vs. draft exclusion, `SEV-0` (`15 min`) and `>$10` refund (`120 min`) escalations, on-track renewal reminders, and multi-trigger renewal escalations.
- **`venture/docs/operations/week-away.md`** — honest 5-working-day unreachable-founder test log template (`[PENDING REAL 5-WORKING-DAY WEEK AWAY]` — zero fabricated run claims).
- **`venture/product/docs/stores.md` & `venture/docs/decision-log.md`** — added Store #16 (`org-scopebrim-internal` escalation queue) + CI map entry, and logged Step 46's main decision (`Who decided: Me`).

## Offline vs. Live Status (Honest Boundaries)

- **Verified offline (`0` spend — local/offline simulation):** `npm run typecheck` (`0` errors), `npm test` (**115/115 passed** across **29 test files**, `0` live customer escalations), `scopebrim-ci.yml` `as never` guard (`0` matches in `src/` and `reports/` after cleaning comment in `src/platform/control-plane.ts:3`), and `work-checker` `secrets`/`people` (**`0` exceptions** across all 9 Step 46 files incl. `control-plane.ts`).
- **Pending live work:** Real 5-working-day unreachable-founder week away, naming a live human backup approver for `SEV-0`/`SEV-1`/refunds `>$10`, Neon persistence for escalation queue, and live pilot traffic (`0` live customers today).

## Gilsdorf Grades (Self-Assessment)

| Criterion | Grade | Evidence |
| --- | --- | --- |
| Bottleneck map & ranking | 9.2/10 (A) | 9 ranked founder dependencies tied to `founder-audit.md`, `cadence.md`, and `bug-triage.md` |
| Two internal workers & role contracts | 8.8/10 (offline) | Both registered in `WorkerControlPlane` with code-enforced contracts, SLA escalations, and `AdminAuditLog` |
| Tenant isolation | 8.8/10 (offline) | `org-scopebrim-internal` blocked from customer briefs (`CROSS_TENANT_BLOCKED`), metadata-only contract view |
| Real 5-working-day week away | Incomplete (honest) | `[PENDING REAL 5-WORKING-DAY WEEK AWAY]` — no fabricated logs |

## What I would do differently

- Clean up literal type-cast words inside comments earlier (like `control-plane.ts:3`) so `scopebrim-ci.yml`'s `grep` guard doesn't trip on documentation lines, and assign role-based backup approvers up front alongside the first escalation paths.

## Practice Questions

Practice: 10 of 10 (Domain 8 — 8.1 The Founder Bottleneck and Operations on Workers; Q10 order: `2` map what waits → `3` hand at least two operations to workers with contracts and escalation → `1` take the week away and log what stalls → `4` fix what stalled)
Missed: none

## Reflection

- What I learned: Mapping what waits for the founder shows the downstream work each bottleneck blocks, and handing frequent, well-documented operations to internal workers inside our own tenant (`org-scopebrim-internal`) proves the product on real work. Each internal worker needs a role contract plus a timed escalation path (never blanket access to every company's private data), and a written plan doesn't substitute for actually taking 5 working days unreachable—logging what stalled and fixing it is what makes the step pass.
- What was hard, and how I got past it: Building internal-worker operations honestly before ScopeBrim has live customers or a staffed backup approver—I ranked 9 bottlenecks by 1-week stall cost, wired `support_triage_worker` and `renewal_tracker_worker` into `WorkerControlPlane` with metadata-only reads (`CROSS_TENANT_BLOCKED`), draft-help exclusion, and SLA-tracked escalations (`115/115` passed across `29` files), and left `week-away.md` honestly marked `[PENDING REAL 5-WORKING-DAY WEEK AWAY]` with no fabricated outage log.
- What I will learn next on my own: Assigning and briefing a real backup approver for `SEV-0` (`15 min`) and `>$10` refund (`120 min`) escalations, wiring the internal workers to live staging events, and taking a real 5-working-day unreachable week away to record every real stall and fix it in `week-away.md`.
