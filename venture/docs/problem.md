# Problem Hypothesis — ScopePilot (Draft for Step 12 Discovery)

## 1. Final Problem Statement (Version 4 — Testable)

**Independent web developers and 1–10 person digital agencies (PKT, UAE, UK, EU) who quote 2 or more custom web, e-commerce, or SaaS MVP projects per month spend 2 to 6 hours turning each raw client brief into a milestone table, single-currency quote (`USD`, `AED`, or `PKR`), and exclusion list—and still miss at least one exclusion or revision cap in the past 6 months, leading to unbilled rework. Today they stitch quotes together by copying old Google Docs/PDFs, tweaking spreadsheets, or pasting briefs into generic ChatGPT/Claude chats without deterministic quote checks.**

---

## 2. Version History (How It Sharpened)

| Version | Statement | Testability Score | What Was Vague / What Changed |
| --- | --- | --- | --- |
| **v1** | "Freelancers and agencies waste too much time writing proposals and often lose money to scope creep." | **4 / 10** | *"Too much time"*, *"often"*, and *"lose money"* cannot be proved wrong; no current alternative named. |
| **v2** | "Independent web developers and small agencies (1–10 people) spend several hours per project writing scopes and miss exclusions because they use old templates." | **6.5 / 10** | Narrowed *who*, added *current alternative*, but *"several hours"* and *"miss exclusions"* still lack a concrete timeframe or frequency. |
| **v3** | "Independent web devs and 1–10 person agencies quoting 2+ web/e-commerce/MVP builds a month spend 2–6 hours per brief writing milestones and exclusions in Google Docs/PDFs, and had unbilled rework from a missing exclusion in the past 6 months." | **8.5 / 10** | Added countable thresholds (`2+/mo`, `2–6 hrs`, `past 6 months`), but missed generic ChatGPT/Claude as a real current alternative and single-currency (`USD/AED/PKR`) specificity. |
| **v4 (final)** | *See Section 1 above.* | **9.5 / 10** | Explicitly names *who*, *frequency* (`2+/mo`), *pain in hours/events* (`2–6 hrs` + unbilled rework in past 6 months), and *real current alternatives* (old Google Docs/PDFs, spreadsheets, generic ChatGPT/Claude). Ready to be proved right or wrong in Step 12. |

---

## 3. The Three Riskiest Assumptions (Pre-Committed Before Interviews)

| Rank | Assumption (Most Costly First) | Must Be True (Threshold in 10 Interviews) | Last-Time Interview Question (Never Future!) | Kill Criterion (If False) |
| --- | --- | --- | --- | --- |
| **1 (Highest)** | **Pain is costly enough to beat free chat + old docs.** Buyers actually experience unbilled rework or multi-hour friction that generic ChatGPT/Claude + old Google Docs don't already solve well enough. | At least **6 of 10** report spending ≥2 hours per quote *and* **≥4 of 10** report unbilled rework or a missed exclusion in the past 6 months. | *"Walk me through the last proposal you sent where the project later went out of scope—what did you miss, how did you write that quote, and how many unbilled hours did it cost?"* | **Pivot or narrow buyer:** Drop solo devs and test agencies (3–10 people) only, or pivot to a done-for-you scoping service / different workflow. |
| **2** | **Confidentiality won't block pasting real briefs.** Freelancers and agencies are willing to put real client briefs into a third-party app (or redacted summary) with forced tenant isolation. | At least **6 of 10** say they have already pasted client briefs into a cloud tool (ChatGPT, Claude, Notion, Google Docs) or would with a no-training + redaction option. | *"Think of the last client brief you got with sensitive budget or product details—which tools did you actually paste it into while preparing your reply?"* | **Change delivery architecture:** Focus on local/redacted input workflow or MCP connector inside their existing Claude/ChatGPT workspace rather than a standalone intake vault. |
| **3** | **Volume justifies recurring payment (not one-off churn).** Target buyers quote frequently enough to justify paying monthly (or per-proposal credits). | At least **5 of 10** sent **≥3 proposals in the last 30 days** *and* already pay for at least one proposal/invoicing/PM tool. | *"How many client quotes did you send in the last 30 days, and which tools did you actually pay money for in your quoting workflow last month?"* | **Change pricing model:** Switch from monthly subscription to **pay-per-proposal credits** or bundle into a monthly retainer/service. |

---

## 4. Devil's-Advocate Round (Case Against the Problem)

**Strongest case that this problem isn't worth solving:**
1. *"Copying an old Google Doc and pasting the brief into ChatGPT takes 20 minutes, not 6 hours — the real pain is winning clients, not formatting scopes."*
2. *"Even when a scope creeps, small agencies eat the change to keep the client happy — better exclusions alone won't stop relationship-driven scope creep."*
3. *"Proposal volume for solo devs is lumpy (1 big build every 2 months), so monthly SaaS churn will be brutal."*

**What I changed because of this argument:**
- Added **generic ChatGPT/Claude** directly into the problem statement as a real current alternative (v3 → v4).
- Added **Assumption #3** (`≥3 proposals in last 30 days` + already pays for a quoting tool) with an explicit pivot to **pay-per-proposal credits**.
- Focused the Assumption #1 interview question on **actual unbilled hours in the past 6 months**, not polite opinions about "saving time".

**What I chose NOT to change (and why):**
- Kept the beachhead at **independent web devs and 1–10 person agencies** for Step 12 interviews rather than abandoning it now — because devil's-advocate logic is an objection to test with real strangers, not evidence to quit before talking to ten of them.
