# First Reference Worker — ScopeBrim (`venture/docs/finance/reference-worker.md`)

> Assembled from ScopeBrim's own platform following **Book Lesson 37.9** (*The First Reference Worker*).
> **Honesty rule:** Show plainly what it **can** do today and what it **cannot** do yet — never edit out limits.

## Identity & Architecture
- **Name:** **ScopeBrim Proposal Worker** (`proposal_worker` v`1.0.0`)
- **Single Core Job:** Turn one client project brief into a deterministic, single-currency technical proposal package with explicit exclusions, risk triage, approved-rule citations, and human sign-off.
- **Built From ScopeBrim's Platform:**
  - **Foundation:** `ScopeBrimWorkerDO` + Cloudflare Workflows (`ProposalLifecycle`) + `WorkerCoordinatorDO` stop switch
  - **Governed Records:** `KSoR` (approved-only rules), `SSoR` (append-only `case_records`), `DSoR` (`native-neon` / `fake` contract port, exact minor-unit money, idempotency)
  - **Doors:** Stateless `/mcp`, `ui://scopebrim/proposal-review.html` (+ full text fallback), `/api/v1/` (SHA-256 keys), `proposal.ready_for_signoff` HMAC webhook, WhatsApp signed-link alerts
  - **Controls:** Step 31 privacy filter (fail-closed), Step 33 `AdminAuditLog`, Step 37 `BillingLedger`, Step 43/44 learning & release gates, Step 46 internal ops workers, Step 47 `@better-auth/sso` model

## What It CAN Do Today (Verified Offline — `120+` Tests)
- Reject mixed-currency briefs and unapproved `draft` KSoR citations deterministically.
- Run exact minor-unit integer pricing math (`calculateDeterministicQuote` & zero-model `calculateMilestoneSchedule`).
- Enforce tenant walls (`FORCE ROW LEVEL SECURITY` SQL + offline cross-tenant suite across 17 stores).
- Pause safely for 7-day signed human approval links and reject WhatsApp chat `"yes"` replies.
- Bill **only** human-accepted proposals (`rejected drafts = $0`) with append-only dispute credits.
- Fall back cleanly to complete plain-text answers on text-only AI hosts.

## What It CANNOT Do Yet (Honest Limits)
- **No live real-customer production run yet** (`0` paying agencies; staging & production Cloudflare Workers + live Neon PG17 forced RLS are deployed as of `2026-12-30`, while interactive Better Auth sign-in, live DO/Workflows, and real customer briefs remain pending).
- **No external expert sign-off on all 20 KSoR rules yet** (all 20 remain `status: draft` pending senior agency estimator review).
- **No live OpenAI Privacy Filter Container benchmark yet** (`>=100` regional texts `[PENDING Workers Paid plan]`).
- **No automated e-signatures, CRM sync, or follow-up sequences** (deferred under Step 17 evidence rule).
- **No live `bge-m3`, Promptfoo red-team, or second-model eval run yet** (free-tier offline stubs in CI today).
- **Not SOC 2 certified** and **no 99.5%+ contractual uptime SLA** until 30+ days of live production measurements exist.
