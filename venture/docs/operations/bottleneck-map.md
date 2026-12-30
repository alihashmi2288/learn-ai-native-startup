# Bottleneck Map — ScopeBrim (`venture/docs/operations/bottleneck-map.md`)

> Every recurring workflow, decision, and approval that still routes through the founder (`15–20 hrs/week` solo capacity), ranked by **what a 1-week unreachable absence would cost**.
> Grounded in `founder-audit.md`, `cadence.md`, `bug-triage.md`, and `decision-log.md`.

## Ranked Bottleneck Table (Highest 1-Week Stall Cost First)

| Rank | Workflow / Decision / Approval | Frequency | Current Owner | What Stalls During a 1-Week Absence | 1-Week Stall Cost | Process Ladder Placement | Next Step |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | **`SEV-0` / `SEV-1` security, cross-tenant, or outage response** | Rare (ad-hoc) | Founder | Active customer impact or security exposure waits unattended; breaches `<15 min` / `<2 hr` SLA | **Critical** (trust, data safety, churn) | Human-in-the-loop (named on-call backup + stop switch) | Keep human-owned; designate backup on-call role before live week away |
| 2 | **Routine customer support & setup questions** | Multiple/week (during pilots) | Founder inbox | New pilot users stall on MCP URL setup, upload errors, or doc questions; breaks Day-7 activation target | **High** (lost activation & pilot churn) | **Draft/Answer from approved docs + escalate unknowns** | **Hand to Worker #1 (`support_triage_worker`)** |
| 3 | **Pilot renewal & Contract of Success tracking** | Monthly / per-pilot end date | Founder calendar | Expiring contracts slip past end date, reminders go late, missed targets aren't flagged before renewal | **High** (missed renewals, unbilled overages, surprise churn) | **Track + draft reminders; human approves price/target exceptions** | **Hand to Worker #2 (`renewal_tracker_worker`)** |
| 4 | **Refunds / disputes above `$10.00` (e.g., `$20` Solo / `$89` Team)** | Ad-hoc | Founder | Customer billing disputes `>$10` sit open past 1 business day (note: `<= $10` clear spec errors already auto-credit via `BillingLedger`) | **Medium** (billing friction) | Human approval gate (`>$10` cap) | Keep human-gated; name backup approver before live week away |
| 5 | **Outreach batch approval (max 2 follow-ups)** | Weekly | Founder | Outbound queue pauses cleanly for 1 week; no broken promises or policy violations | **Low–Medium** (1-week pipeline pause) | AI draft → founder approves batch | Safe to pause during week away; keep human approval |
| 6 | **Bug severity sorting (`SEV-0`–`SEV-3`)** | Per report | Rule (`bug-triage.md`) | Low-risk triage handled by written tree; only `SEV-0`/`SEV-1` wake on-call | **Low** (already rule-based) | Automated rule tree | Wire triage routing inside `support_triage_worker` |
| 7 | **Weekly metrics brief & CI / eval checks** | Weekly (Mon `08:00 UTC`) | Cron (`weekly-brief.ts` + GitHub Actions) | Does **not** stall — reports land automatically | **None** | Fully automated | Already off founder's path |
| 8 | **Pricing changes, segment / pivot calls, and first 10 Contract of Success signings** | Monthly / quarterly | Founder-only | Strategic choices wait 1 week — acceptable and intentional | **Low (short-term)** | Human-only (founder) | Keep founder-only (`decision-log.md`) |
| 9 | **External security/legal review & KSoR rule approval** | Per release / quarterly | Qualified external human | Waits on external reviewer schedule — never AI-approved | **Low (planned ahead)** | Qualified human gate | Schedule outside week-away dates |

## Two Operations Selected to Hand to Internal AI Workers First

1. **`support_triage_worker`** *(Rank #2 — highest frequent stall risk during pilots)*
   - Clear approved source docs (`customer-setup.md`, `distribution.md`, `screens.md`, `pricing.md`), repeatable questions, and crisp `bug-triage.md` escalation rules (`SEV-0 < 15 min`, `>$10` refund `< 2 hr`, unknown question `< 1 business day`).
2. **`renewal_tracker_worker`** *(Rank #3 — protects monthly close & Contract of Success commitments)*
   - Structured contract metadata (`companyId`, `planId`, `contractEndDate`, `acceptedCount`, `targetMet`), repeatable reminder timing, and strict human gates on price changes, free extensions, and missed-target renewals.

> **Honest status note:** With `0` live pilot customers today, frequency estimates for Ranks #2–#4 come from our `founder-audit.md` and `contract-of-success.md` pilot design — re-rank after 2 live pilot weeks and the real 5-working-day week away.
