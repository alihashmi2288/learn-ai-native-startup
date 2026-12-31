# PMF Verdict — ScopeBrim (`venture/docs/pmf-verdict.md`)

> **Date:** `2026-12-20` · **Compared against:** [metrics.md](./metrics.md) (written `2026-12-20`, targets **unchanged — zero goalpost moving**).
> **Second AI review:** **COMPLETED (`2026-12-31`, ChatGPT independent session)** — see [second-ai-review.md](./second-ai-review.md) §3 *(flags `0/0` as missing evidence, not failed metric; endorses `HOLD`)*.
> **Defence 4:** https://youtu.be/PvJWClHiTRI *(`3:32`, public / verified without sign-in — also linked at top of `step-27-the-pmf-verdict/NOTES.md`)*

---

## 1. Numbers Against Step 25 Targets (Exact, Unchanged)

| Metric | Step 25 Target (`metrics.md`) | Actual Real Pilot Result | Status | False-Positive Watch |
| --- | --- | --- | --- | --- |
| **Activation** | **≥ 60%** approved & `ready_to_send` within 7d | `0 of 0` *(no live pilot users yet)* | **NOT MET / PENDING** | Do not count local test runs or OAuth connects as activation |
| **Retention (Day 7 cohort)** | **≥ 40%** running 2nd proposal in 7d | `0 of 0` | **NOT MET / PENDING** | Do not treat weekly total sign-ups as cohort retention |
| **Retention (Day 30 cohort)** | **≥ 30%** active in Week 4 | `0 of 0` | **NOT MET / PENDING** | Do not treat polite interview praise as retention |
| **Revenue** | **≥ 2–3** non-friend paying companies | `0` paying companies (`$0 MRR`) | **NOT MET / PENDING** | Do not count friend payments or free trials |
| **Referral** | **≥ 1** unprompted referral in first 10 pilots | `0` unprompted referrals | **NOT MET / PENDING** | Do not count social likes/shares as referrals |

## 2. Sean Ellis Survey Result
- **Result:** **`0 of 0` responses** (`[PENDING REAL PILOTS]` — survey triggers after a customer's 2nd approved proposal).
- **Sample-size rule:** No percentage claimed; small samples will always be reported as `X of Y` alongside retention and payment.

## 3. Effort Test (Push vs. Pull)
- **Current state:** **Not yet measurable (`0` real pilot users; `0` pull observed)**. No customer is initiating ScopeBrim jobs without being asked, because live pilots have not started yet (`0 / 2` signed contracts of success).

## 4. Verified Autonomy Rate
- **Real pilot rate:** **`N/A — 0 real pilot jobs`** (real measurement starts in Step 26).
- **Separate synthetic baseline (Step 25):** `40 / 50 = 0.80` on offline synthetic fixtures (`test/metrics/usage.test.ts`). **Not** counted as customer evidence.

## 5. The Case Against (Strongest Sceptical-Investor Argument)
> *"You have strong engineering (55/55 offline tests, clean DSoR/SSoR/KSoR architecture), **zero** real customer discovery interviews, **zero** signed pilot contracts, and **zero** dollars of non-friend revenue. Your competitors include free Google Docs, ChatGPT/Claude chat, Scopava (`$7/mo`), and ScopePilot (`$9/mo`). Spending money or time on Launch growth right now would scale an unproven hypothesis."*

- **Honest answer:** **I agree.** Engineering quality is not product-market fit. The architecture is ready to test cheaply (`$0–$20/mo`), so the rational move is **not** to launch broadly — it is to stay disciplined, run real discovery interviews (Step 12) and ≥2 signed pilots (Step 26), and return to this verdict with real numbers.

## 6. Three Diagnostic Questions (Because Targets Are Not Yet Met)
1. **Is one segment responding differently?** *Updated `2026-12-31` from `INT-01`–`INT-10` (initially `0/10` at `2026-12-20` Defence 4 snapshot):* Yes — **custom web, e-commerce, mobile, and AI automation agencies (`7/10`)** show clear multi-role sign-off (`7/10`) and generic-generator rejection (`8/10`), whereas pure branding studios (`INT-04`) and pure SEO retainers (`INT-08`) show weak fit. Pilot traction remains **`0 of 0`**.
2. **Positioning problem or product problem?** Evidence gap, not yet a proven product failure — zero real users have touched the core slice in production.
3. **What would have to be true for the next cycles to reach targets, and is it plausible?** Plausible inside 4–8 weeks at 15–20 hrs/wk **if**: (a) 5–10 real anonymized interviews confirm unbilled scoping pain (`2+/mo`, `2–6 hrs`), (b) 2 non-friend agencies sign the 1-page Contract of Success, and (c) real human QA minutes stay ≤5 min/job so unit economics remain positive.

## 7. Decision & Reversal Criteria
- **Decision (`Who decided: Me`):** **`RETURN TO IDEA STAGE / HOLD`** — **do not** enter paid Launch growth yet.
- **How I continue:** Finish the real fieldwork backlog (Step 12 discovery interviews → Step 14 prototype sessions → Step 26 live staging/prod deploy with Paid Services gate & 2 signed pilot contracts → 3 real `Hear → Change → Measure` cycles) while continuing through Steps 28–54's technical/operational hardening cleanly on synthetic data where needed.
- **What would reverse this decision (to `LAUNCH`):** Real pilot evidence meeting Step 25 targets (**≥ 60% activation, ≥ 40% D7, ≥ 30% D30, ≥ 2–3 non-friend paying companies, ≥ 1 unprompted referral**), **≥ 1** real Sean Ellis sample reported as `X of Y`, and pull behavior (customers starting proposals unprompted).
