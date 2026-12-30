# Week Away Log — ScopeBrim (`venture/docs/operations/week-away.md`)

> **Honest status:** **`[PENDING REAL 5-WORKING-DAY WEEK AWAY]`** — No fake dates, stalls, or pass claim may be entered here. Complete this file only **after** stepping away unreachable for 5 real working days once live pilots exist.

## 1. Agreed Dates & Reachability Plan
- **Start / End Dates (5 working days):** `YYYY-MM-DD` to `YYYY-MM-DD` *(not yet taken)*
- **Founder Status:** Unreachable (no inbox checks, no Slack/WhatsApp checks, no "just in case" replies)

| Role | Reachable Person (Role Only — No Real Name/Email in Git) | Covers | SLA |
| --- | --- | --- | --- |
| `On-call Security / Founder` backup | `[PENDING: trusted partner / backup engineer]` | `SEV-0` security/cross-tenant + `WorkerCoordinatorDO` stop switch | `<15 min` |
| `Founder` escalation backup | `[PENDING: designated backup approver]` | `SEV-1` outages, refunds `>$10.00`, price overrides | `<2 hrs` / `<4 hrs` |
| Automated Workers | `support_triage_worker` + `renewal_tracker_worker` (under `org-scopebrim-internal`) | Approved-doc Q&A, `<=30d` on-track renewal reminders, exception queuing | Immediate |
| Automated Cron | `weekly-brief.ts` (Mon `08:00 UTC`) + `scopebrim-ci.yml` | Weekly brief, KSoR & connector checks | Scheduled |

## 2. Stall & Escalation Log (Fill Strictly From Real Worker Records After Return)

| Day | What Stalled / Needed a Person / Went Wrong | Worker / Rule / Person? | Root Cause | Concrete Fix |
| --- | --- | --- | --- | --- |
| Mon–Fri | *(No real week-away run completed yet)* | — | Pre-pilot (`0` live customers; live staging/prod Workers deployed `2026-12-30`, live DO/Workflow/Cron ops still pending) | Schedule real 5-working-day test after Step 26 live pilots are active |

## 3. Honest Verdict
- **Did the company run without the founder?** **`NOT YET TESTED`** — Automated contracts and offline tests exist (`test/operations/internal-workers.test.ts`), **but a planned week away is not evidence**. Take the real 5-working-day test and update this verdict honestly before the capstone.
