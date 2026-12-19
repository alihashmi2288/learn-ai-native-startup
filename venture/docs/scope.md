# MVP Scope & Evidence Rule — ScopeBrim (Step 17)

> Prevents **zero-friction scope creep**: when AI writes code quickly, everything feels cheap to build, so every addition must pass the written **evidence rule** below first.

## 1. What the MVP Slice Does (In Scope)
One complete outcome, end to end: **Raw Client Brief → Approved Technical Proposal Package**.
1. Intake a raw client brief or discovery note (web dashboard or MCP connector).
2. Triage scope risks citing `venture/ksor/` rules (or abstaining when uncovered; honest `draft` status shown until `human:expert` signs off).
3. Compute deterministic single-currency quotes (`USD`, `AED`, or `PKR`) in pure TypeScript (`calculateScopeQuote`: discount before tax, finite-number guards).
4. Generate structured milestones, explicit exclusions (hosting, domains, API/LLM usage, payment gateway fees, revision caps, post-launch support), and a ready-to-send message.
5. Enforce human approval before marking a proposal ready to send (signed approval link or MCP App card), saved to an append-only SSoR case file via the `src/dsor/` governed door on Neon with forced RLS.
6. Support reading/asking about the signed-in company's past proposals (`listProposals`, `getProposal`).

## 2. Deliberately Out of Scope (7 Tempting Features Deferred)

| # | Tempting Feature | Why It Waits |
| --- | --- | --- |
| 1 | **Built-in e-signatures & contracts** | PandaDoc/Bonsai already win here; adds legal liability before core scoping is validated. |
| 2 | **Automated WhatsApp/email follow-up sequences** | Risks spamming real client prospects; requires opt-in compliance + external messaging spend outside `$0–$20/mo`. |
| 3 | **Live multi-currency FX conversion** | Adds exchange-rate variance, dispute risk, and API cost; single currency per quote (`rule-05` draft) is cleaner. |
| 4 | **Stripe invoicing & client deposit collection** | Payment orchestration, refunds, and tax compliance belong after paying users adopt proposals. |
| 5 | **White-label client portal & live chat** | Doubles frontend surface area while freelancers can copy-paste approved proposal text today. |
| 6 | **Two-way CRM/PM sync (HubSpot, Jira, Linear)** | Builds vendor-specific DSoR adapters before knowing which tool pilot agencies actually use. |
| 7 | **AI auto-send without human approval** | Violates `rule-20` draft and destroys trust if one wrong number reaches a live client. |

## 3. The Evidence Rule (Gate for Adding Anything)
A deferred feature enters the roadmap **only** when **all three** hold:
1. **Repeat demand:** At least **3 pilot customers** (or `3+` distinct anonymized `INT-XX` interviews) ask for it **unprompted** — not in response to a leading question.
2. **Real workflow impact:** Each request names a concrete past job where missing the feature cost time, money, or a lost deal.
3. **Budget & safety fit:** Fits inside our operating margin/cap and does not break tenant isolation, deterministic math, or human approval rules.

## 4. Evidence Rule Applied (Refused Feature Logged)
- **Candidate feature:** *Automated WhatsApp/Email Follow-Up Sequences & Built-In E-Signatures*
- **Check against rule:** `0 / 3` pilot customers have asked unprompted (`0/10` real interviews completed as of `2026-12-19`); no concrete past deal loss verified yet; adds messaging vendor cost + legal/e-sign scope outside `$0–$20/mo`.
- **Decision:** **REFUSED for MVP slice.** Stays deferred until the evidence rule is met. Logged in [decision-log.md](./decision-log.md).
