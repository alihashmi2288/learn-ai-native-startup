# Sales Playbook — ScopeBrim (`venture/docs/gtm/sales-playbook.md`)

> Written so a first salesperson (or partner) can run deals consistently from first contact to signed order form without the founder improvising every step.

## Pipeline Stages & Exit Criteria

| Stage | Goal | Exit Criteria | Materials Used | Owner |
| --- | --- | --- | --- | --- |
| **1. `first_contact`** | Permissioned, relevant intro (no pitch blast; respects `channel.md` country rules) | Human-approved touch 1 sent (max 2 follow-ups) | `outreach-schedule.ts`, `brand-voice`, anonymized teardown | Founder approves every send |
| **2. `replied`** | Confirm whether scoping/exclusions is an active pain | Prospect confirms quoting frequency & books 15-min call | `interview-guide.md` (past behavior only) | Sales / Founder |
| **3. `demo_sandbox`** | Let prospect experience Brief → Risk Triage → Approval on synthetic data | Prospect finishes 5-min walkthrough without real PII | `venture/docs/enterprise/demo.md`, `org-scopebrim-sandbox` | Prospect self-serve / Sales |
| **4. `pilot_negotiation`** | Agree measurable success target, dates, and post-pilot price | **Signed 1-page Contract of Success** (owner/sponsor named) | `contract-of-success.md`, `security-page.md`, `subprocessors.md` | Founder (first 10 pilots) |
| **5. `pilot_active`** | Run real/redacted briefs inside deployed workspace (Paid AI tier!) | ≥1 accepted proposal `ready_to_send` + timed QA minutes logged | `venture/docs/product/`, `onboarding.md` | Customer + `support_triage_worker` |
| **6. `closed_won`** | Convert successful pilot to paid plan | Signed Order Form + active subscription (outside chat via URL checkout) | `order-form.md`, `pricing.md`, `terms.md`, `renewal.md` | Founder |

*Side exits:* `opted_out` (writes global `suppressed = true` across ALL experiments in `outreach-schedule.ts`, `MAX_FOLLOW_UPS = 2`, zero-PII lead IDs) or `closed_lost` (record honest reason: problem / product / buyer / price, and route new segment failure/edge-case discoveries straight into Step 45's `venture/product/docs/edge-cases.md`).

*Second-vendor expansion rule (Step 45 / PPP):* Reaching buyers on another upstream system reuses one port behind a new adapter that passes Step 45's shared contract suite (`test/dsor/external-adapter.test.ts` + `dsor-contract.test.ts`) — never duplicating rules or asking customers to switch systems.

## Common Objections & Honest Answers

| Objection | Honest Answer (Brand Voice) | Backing Doc |
| --- | --- | --- |
| *"Why pay for drafts our team ends up rejecting?"* | You don't. Rejected drafts cost `$0`; billing meters **only** human-accepted proposals. | `venture/docs/pricing.md` |
| *"We can't put client briefs into a free AI tier."* | Agreed — our free Gemini tier is strictly synthetic/dev only. Paid-tier inference + DPA is required before any real client brief enters production. | `venture/docs/security/subprocessors.md` |
| *"Are you SOC 2 certified?"* | Not yet — we're pre-launch. Here's our honest control map, `FORCE ROW LEVEL SECURITY` architecture, and subprocessor list. | `venture/docs/security/framework-review.md` |
| *"Our team won't install another dashboard."* | They don't have to — connect directly via `/mcp` URL inside Claude/ChatGPT, or use the text fallback + 7-day signed approval link. | `venture/docs/product/connector-and-plugin.md` |
| *"Can we get a 99.9% uptime SLA and on-prem?"* | No — we don't promise unmeasured uptime SLAs yet, and we decline single-buyer on-prem builds. Once 30+ days of live logs exist, SLAs carry `BillingLedger` credits. | `venture/docs/enterprise/service-levels.md` |
| *"Can we pay directly via Stripe from Pakistan?"* | Check `payments-from-abroad.md` — standard Stripe merchant accounts aren't available for PK businesses; cross-border invoicing is finalized with a qualified adviser before the first live invoice. | `venture/docs/payments-from-abroad.md` |
