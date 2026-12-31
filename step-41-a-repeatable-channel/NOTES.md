Done when: ScopeBrim picks one acquisition channel grounded in its beachhead and budget, plans 3 pre-registered experiments (hypotheses & falsifiers written before running), automates human-approved outreach batch drafting (max 2 follow-ups, zero PII in Git), and prepares a funnel + CAC formula (counting founder time) with honest `[PENDING]` live counts.

# Step 41 — A Repeatable Channel

## What I built

- **`venture/docs/channel.md`** — chose **one channel first** (pre-interview hypothesis: Targeted 1:1 Direct Outbound to 2–10 person web/digital agencies, PKT/UAE/UK/EU hours, max 2 follow-ups), deferred 4 channels, and documented detailed non-legal-advice outreach rules to confirm with a lawyer (UK PECR + DUAA 2025, EU GDPR + ePrivacy country split, Pakistan PECA § 25(4), UAE PDPL + TDRA; hard stop on Germany/Italy/Spain/UAE cold lists without consent/legal sign-off).
- **`venture/evidence/channel/`** — `experiment-01.md` first; `experiment-02.md` & `experiment-03.md` explicitly **queued after Experiment 01 is measured** + headers-only, zero-PII `outreach-tracker.csv` (`source` + `suppressed` columns included).
- **`venture/docs/funnel.md`** — 5-stage funnel (`First contact → Reply → Call → Pilot → Paying`) and CAC formula counting founder time (`$15/hr` editable placeholder, cross-referenced against Step 36's `$24/hr` reviewer QA rate), honestly `0` / `[PENDING]`.
- **`venture/product/src/channels/outreach-schedule.ts` & `test/channels/outreach-schedule.test.ts`** — enforces zero-PII lead IDs, `MAX_FOLLOW_UPS = 2`, global `suppressed` / `opted_out` blocking across all experiments, `source` provenance field, and mandatory founder approval before releasing any batch.
- **`venture/docs/decision-log.md`** — logged Step 41 one-channel decision (`Who decided: Me`).

## Offline vs. Live Status (Honest Boundaries)

- **Verified offline (`0` spend):** `npm run typecheck` (`0` errors), `npm test` (**96/96 passed** across **23 test files**, `4.03s` at Step 41; now `131/131` across `35` files), and `check.py secrets`/`people` (**`0` exceptions**).
- **Live Experiment 01 progress (`2026-12-31` — honest interim readout):** **`30 / 50` real Instagram 1:1 DMs sent** (`LEAD-01`–`LEAD-30`, real handles kept outside Git, `$0.00` ad spend) with **`19` follow-ups across `18` leads** (`LEAD-07` hit `MAX_FOLLOW_UPS = 2`; `LEAD-01, 03, 05, 09–12, 16, 17, 21, 23–25, 27–30` at `1`): **`5` replies (`16.7%`)** — **`1` positive (`LEAD-07`: *"Walaikum Assalam, yes you can show me"*, demo sent, no review/reply)** + **`4` *"not interested"*** (`opted_out` / `suppressed = true`), **`4` left on seen** (`LEAD-05, 17, 24, 28`), **`21` no reply recorded**, **`0` calls booked**, **`0` pilots**. **Still pending:** remaining **`20` DMs** (to reach `50`), follow-ups to the remaining **`10` eligible** non-suppressed leads, and exact **founder hours** spent.

## Gilsdorf Grades (Self-Assessment)

| Criterion | Grade | Evidence |
| --- | --- | --- |
| One channel chosen + deferred list | A | `channel.md` avoids 5-channel sprawl & respects `$0–$20/mo` cap |
| 3 pre-registered hypotheses & safety automation | A | `experiment-01..03.md` written before running; `outreach-schedule.ts` enforces approval + max 2 follow-ups + zero PII |
| Live experiment results & real CAC | Incomplete (honest) | `0` sends, `0` paying customers; `[PENDING]` real fieldwork |

## What I would do differently

- Confirm 5 real agency contacts outside Git first and run Experiment 01 immediately after Step 12 interviews start.

## Practice Questions

- Practice: 10/10 (Domains 3 & 7 — 3.1 PPP Strategy, 7.3 Channels and Go-to-Market; math checks: Q3 `$2,000 / 5 = $400`, Q4 biggest drop = first contact → reply `340 / 400 = 85%`, Q10 order `2, 1, 3, 4`)
- Missed: none

## Reflection

- What I learned: One measured channel beats scattering across five at once. Every channel experiment needs a pre-written hypothesis and success measure before sending, founder-approved batches, a full funnel tracking drop-offs and CAC (including founder time), and a clear keep/change/drop decision—while treating marketplace piggybacking carefully and tracking any CAC gap against direct outreach as a pivot signal.
- What was hard, and how I got past it: Building a repeatable outreach workflow honestly before sending a single live message or keeping any real contacts in Git—I chose 1:1 agency outbound first, wrote 3 structured experiments with results marked `[PENDING]`, kept `outreach-tracker.csv` headers-only, enforced zero-PII lead IDs, `MAX_FOLLOW_UPS = 2`, and mandatory founder approval in `outreach-schedule.ts` (96/96 passed across 23 files), and documented the unsolicited-message rules to verify before live sending.
- What I will learn next on my own: Confirming where target agency buyers actually hang out through real Step 12/14 interviews, getting a lawyer check on the UK/EU/PK/UAE B2B outreach rules before running Experiment 01 live, and measuring the real reply, call, pilot, and paying rates (plus CAC including my real hours).
