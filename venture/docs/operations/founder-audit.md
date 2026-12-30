# Two-Week Founder Time Audit — ScopeBrim (`venture/docs/operations/founder-audit.md`)

> Anonymized audit of recurring founder work (`15–20 hrs/week` capacity), sorted into **automate**, **delegate**, or **founder-only**.
> **Note:** Pre-pilot tasks reflect actual build/setup routines during Steps 00–41; re-audit after 2 live pilot weeks!

| Recurring Task | Bucket | How It Runs Without the Founder / Why Founder Keeps It |
| --- | --- | --- |
| Routine setup / file-upload questions | **Automate** | Support worker answering from approved help docs, escalating unknowns |
| Weekly metrics, C1/C2 & funnel summary | **Automate** | `weekly-brief.ts` triggered by Cloudflare Cron (Mon `08:00 UTC` — **`[PENDING live Cron deploy]`**) |
| Small credit/refund requests up to and including `$10` w/ clear spec error | **Automate (with cap)** | Coded rule inside `BillingLedger` + append-only audit; escalate unusual / `>$10` requests to founder |
| Incoming bug severity sorting | **Automate / Rule** | `bug-triage.md` decision tree (`SEV-0` cross-tenant leak always first) |
| Connector regression & KSoR draft checks | **Automate** | `.github/workflows/scopebrim-ci.yml` + weekly Monday eval |
| Outreach batch drafting (max 2 follow-ups) | **Automate draft / Founder approve** | `outreach-schedule.ts` drafts weekly; founder approves before sending |
| External security/legal doc review & KSoR rule approval | **Delegate (qualified human)** | External estimator/auditor/lawyer — never AI alone |
| Pricing changes across all customers | **Founder-only** | Strategic margin & positioning decision (`decision-log.md`) |
| Target segment / vertical / pivot calls (`HOLD` vs. `Scale`) | **Founder-only** | Evidence-based stage-gate calls |
| Live pilot sponsor calls & Contract of Success signing | **Founder-only** (for first 10 pilots) | Builds direct buyer truth before scaling |
