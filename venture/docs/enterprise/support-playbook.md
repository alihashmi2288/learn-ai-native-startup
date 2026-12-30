# Support Playbook — ScopeBrim (`venture/docs/enterprise/support-playbook.md`)

> Response times below are **realistic for ScopeBrim's current solo capacity + internal `support_triage_worker`** — never fake 24/7 enterprise promises. Aligned directly with `venture/docs/operations/bug-triage.md` and `venture/product/docs/internal-workers.md`.

## Channels & Standard Hours
- **Routine questions / setup / docs:** Internal `support_triage_worker` (approved help docs, immediate) + workspace support ticket (`[PENDING dedicated support@scopebrim.<domain> inbox]`).
- **Human support hours:** **Mon–Fri, `09:00–17:00 PKT` (`04:00–12:00 UTC`)** *(no fake 24/7 promise until team expands)*.
- **Security / `SEV-0` reporting:** Dedicated security inbox (`[PENDING live domain]`) + runbook escalation to `On-call Security / Founder` *(backup approver role **`[PENDING assignment]`**)*.

## Severity Levels, Response & Resolution Targets

| Severity | Impact Criterion (from `bug-triage.md`) | Owner Role | First Response | Target Resolution / Workaround | Escalation Path |
| --- | --- | --- | --- | --- | --- |
| **`SEV-0` (Critical)** | Possible cross-tenant leak, PII/secret exposure, draft-rule citation, auth/paid bypass | `On-call Security / Founder` | **`< 15 min`** *(best-effort until backup staffed)* | Immediate stop-switch containment (`< 30 min`); verified fix before resume | `runbook.md` Incidents #3/#5 → `status-page.md` → owner notice |
| **`SEV-1` (High)** | Billing error (`>$10`), data loss/corruption, or blocked core proposal/approval flow | `Founder` | **`< 2 hours`** (business hours) | Same business day fix or rollback | `AdminAuditLog` + `status-page.md` update |
| **`SEV-2` (Medium)** | Single non-blocking flow degraded with safe workaround (e.g., text fallback works) | `Product Engineering` | **`< 1 business day`** | Next weekly sprint with regression test | Logged in sprint triage |
| **`SEV-3` (Low)** | Cosmetic tweak, copy polish, zero functional impact | `Backlog` | **`< 3 business days`** | Next available sprint slot | Does not interrupt pilot fixes |

## Honest Capacity Disclosure
- Automated `support_triage_worker` answers approved-doc questions immediately (`org-scopebrim-internal`).
- Refunds `<= $10.00` (clear spec error) auto-credit via `BillingLedger`; **`> $10.00`** escalates to `Founder`.
- **24/7 contractual `<15 min` SLA coverage requires a staffed second on-call engineer** — **NOT** offered in multi-year contracts until staffed.
