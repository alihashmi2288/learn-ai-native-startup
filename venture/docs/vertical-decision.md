# Vertical Decision — ScopePilot (Draft, finalized at Step 15 Idea Gate)

## 1. The Body of Work (One Sentence)

**Turning raw client project briefs and discovery notes into structured technical scopes, milestone tables, single-currency pricing breakdowns (USD, AED, or PKR), explicit exclusions, and ready-to-send follow-up messages for independent web developers and small digital agencies (1–10 people), on every new client inquiry (typically 2–10 times per month).**

---

## 2. The Eight Screening Tests (0 = fails, 1 = unclear, 2 = passes)

| # | Test | Score | Honest Evidence or Named Open Question |
| --- | --- | --- | --- |
| 1 | One body of work you can name (not an industry) | **2** | Concrete artifact + trigger + frequency: converting one raw web-project brief into a scoped milestone table, single-currency price breakdown, explicit exclusions, and follow-up message. |
| 2 | Recurs often enough to matter | **1** | Solo web developers/small agencies send proposals regularly during active sales, **but exact monthly volume and drop-off are unverified** → *Open question for Step 12:* How many proposals did you write in the last 30 days? |
| 3 | Costs real time or money today | **1** | Founder experience scoping builds manually shows multi-hour friction and revision-creep risk, **but third-party willingness to pay is unverified** → *Open question for Step 12:* What did the last under-scoped project cost you in unbilled hours or lost deals? |
| 4 | Budget holder can say yes without a committee | **2** | In solo freelancers and 1–10 person digital agencies, the founder/owner/operator controls tool spend directly (no enterprise procurement committee). |
| 5 | Reach at least 20 buyers in a month | **1** | Founder sits in PKT (UTC+5) with 2–6 PM weekday overlap across Pakistan, UAE, UK, and EU and prior sales background, **but no 20-prospect outreach list is validated yet** → *Open question for Step 11:* Build and test outreach to 25 freelancers/agencies. |
| 6 | A person can check the output (reviewable & signable) | **2** | Every scope has concrete checkable items: milestone count/days, single-currency exact total (`calculateScopeQuote`), explicit exclusions (`R1–R6` in `scope-risk-triage`), and client-ready copy reviewed by the human before sending. |
| 7 | Data access with rights to use it | **1** | Raw client briefs contain confidential client requirements; ScopePilot must use synthetic data for tests and explicit customer opt-in + tenant isolation before handling real briefs → *Open question for Step 10/11:* Will freelancers paste briefs directly if PII is redacted? |
| 8 | Committed domain expert (0 stops the vertical) | **1** | **AI-expert / operator route (no external senior estimator signed yet):** Solo founder has hands-on manual scoping experience (`Ventora` + freelance builds); rules in `venture/skills/scope-risk-triage/SKILL.md` distinguish verified vs. `draft: verify with external agency expert`. **Named route to human signature:** recruit 1 experienced agency founder/PM advisor before production reliance (Steps 8–15). |

**Total: 10 / 16 (draft — 4 items intentionally scored `1` pending Step 9–12 evidence).** Zero fabricated `2`s.

---

## 3. The Beachhead

**Candidate groups considered:**
1. Independent web developers & small digital agencies (1–10 people) selling Next.js/e-commerce/marketing builds in PKT, UAE, UK, and EU time zones. *(Chosen)*
2. Large IT consulting firms (50–500 people) — longer committee sales cycles, procurement blockers, outside solo-founder reach.
3. Non-technical event/marketing freelancers — different deliverables, weaker founder edge.

**Chosen beachhead:** **Independent web developers and 1–10 person web/digital agencies** quoting custom websites, e-commerce storefronts, and SaaS MVPs in USD, AED, or PKR.
- **Why first:** Direct founder-operator fit (3rd-year SE student, `Ventora` full-stack + prior Sales Agent + manual scoping experience), single decision-maker, and weekday afternoon/evening overlap (2:00–6:00 PM PKT) with PK, UAE, UK, and EU buyers.

---

## 4. Work or Software?

- **Decision (draft for Step 7, revisit at Step 15):** **Productized Software + Outcome-Assisted AI Worker** — starting **software-first** (self-serve Universal AI App: standalone web dashboard + interactive MCP App) priced per generated & accepted proposal/month, rather than a full human-staffed agency writing proposals for clients.
- **Why:**
  - Fits my solo `$0–$20/month` budget cap and 15–20 hrs/week capacity (cannot staff manual proposal writers for dozens of agencies).
  - The buyer (developer/agency owner) already understands technical scope and **must** own final client sign-off and pricing judgment.
  - **What would change my mind:** If Step 12 interviews show freelancers refuse self-serve tools and will *only* pay a higher per-proposal fee for done-for-you reviewed scopes (in which case we start as a narrow productized service first at Step 15!).

---

## 5. AI's Case Against ScopePilot (Unsoftened Sceptical-Investor Objections)

1. **"ChatGPT/Claude already writes proposals for free."** Why pay for ScopePilot when copying a brief into a chat window takes 30 seconds?
   - *Evidence that would prove this wrong:* Freelancers repeatedly losing unbilled hours to missing exclusions, mixed-currency errors, or inconsistent milestone pricing that free chat misses.
2. **Low frequency / high churn.** Independent devs only send a few big quotes a month — they subscribe for one pitch, then cancel.
   - *Evidence that would prove this wrong:* Discovery showing 6–15+ inquiries/month per agency, OR per-proposal credit pricing beating flat monthly subscriptions.
3. **Crowded incumbent market.** HoneyBook, Bonsai, PandaDoc, Proposify, and Qwilr already bundle proposals, contracts, and invoicing.
   - *Evidence that would prove this wrong:* Interviews confirming those tools feel bloated/generic for technical web-dev milestone scoping, exclusions, and multi-currency quotes inside AI chats (MCP Apps).
4. **Trust & confidentiality barrier.** Small agencies won't paste real client budgets or NDAs into a new solo-built startup.
   - *Evidence that would prove this wrong:* Forced RLS tenant isolation, explicit no-training policy, and redaction-friendly workflow passing pilot sponsor checks (Step 24/26).
5. **Willingness to pay is unproven.** Freelancers are notoriously price-sensitive.
   - *Evidence that would prove this wrong:* Signed pilot commitments or paid invoices (Steps 26–27) from at least 3–5 agencies showing real margin over model/rework cost.

**My answer to the strongest objection (#1: "Free ChatGPT/Claude already does this"):**
Generic chat writes fluent prose *without* deterministic quote math (`calculateScopeQuote`), enforced currency separation (`R4`), versioned exclusion rules (`R1–R6` in `scope-risk-triage`), reusable client-facing milestone tables, or multi-tenant workspace memory. Still, that is a **hypothesis until Step 12 interviews and Step 14 prototype sessions prove buyers feel the gap strongly enough to pay**.

---

## 6. Entry Route — The Four PPP Questions (Piggyback Protocol Pivot)

Buyers' existing systems: **Chat AI hosts (Claude, ChatGPT)** for drafting; **Google Docs / Notion / PDF editors** for documents; **Stripe / Wise / Payoneer** for billing; **Bonsai / HoneyBook / PandaDoc / HubSpot** for agencies already on suites.

| PPP Question | Assessment for ScopePilot |
| --- | --- |
| **1. API maturity** | High for AI chat hosts (MCP & MCP Apps standard); **mixed/low** for ad-hoc Google Docs + WhatsApp + PDF copy-paste workflows used by solo freelancers. |
| **2. Marketplace presence** | Growing for **Claude/ChatGPT MCP directories** (direct discovery inside where devs already work); fragmented across incumbent proposal tools. |
| **3. Fragmentation** | **Very high** — solo devs scatter briefs across email, WhatsApp, Notion, Slack, and Google Docs with no single dominant incumbent record. |
| **4. AI applicability** | **High** — turning messy unstructured text into structured milestones, exclusions, and risk triage fits AI Workers well, with deterministic code handling all money math. |

**Chosen entry route:** **Native-first core + MCP distribution piggyback** (*hybrid native-first* under PPP).
- **Why:** Most target solo freelancers and tiny agencies do **not** run a single incumbent system worth locking behind one vendor adapter on day one — their work lives in fragmented chat/docs. So ScopePilot owns its **native records** in Neon (forced RLS) from day one, while **piggybacking on Claude and ChatGPT via MCP Apps** as low-CAC discovery doors (avoiding switching friction without handing away core logic or customer ownership).
- **Revisit trigger:** At each gate (Steps 15, 27, 42, 45), revisit adding a DSoR adapter (e.g., HubSpot/Notion/PandaDoc/Stripe invoicing) if interviews show a majority of paying agencies demand direct sync into one specific incumbent tool.
