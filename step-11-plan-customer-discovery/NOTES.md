Done when: `venture/docs/discovery/` holds `target-profile.md`, audited `interview-guide.md` (with audit table of rejected biased questions), `outreach.md` (max-2 follow-up cadence), and `consent.md`; `venture/evidence/discovery-tracker.csv` exists with zero PII columns and zero fake rows; decision is logged; my practice score and reflection are recorded; and `step-11-done` is tagged and pushed.

Route: On my own
Hours: in class 0 · at home n/a (not logged) · with real people 0 · total n/a

# Step 11 notes: Plan Customer Discovery

## What I did

- Built the full ScopeBrim customer-discovery kit in [`venture/docs/discovery/`](../venture/docs/discovery/):
  - `target-profile.md` — 2 personas, prioritizing **2–10 person digital agencies first** (tests Assumption #3 & Team Tier hypothesis) and solo web devs second; screening rule excludes AI-enthusiast bias.
  - `interview-guide.md` — 10 past-behavior questions mapping directly to all 3 riskiest assumptions (`A1–A3` in `problem.md`), 3 deflection probes, zero pitch, and an explicit audit table converting 4 rejected biased questions into past-event rewrites.
  - `outreach.md` — short, zero-pitch messages for LinkedIn DM, WhatsApp/community, and email, with a strict **max-2 follow-up cadence** (Day 3, Day 8, then stop).
  - `consent.md` — script covering identity, anonymization (`INT-XX`), right to skip/stop, and explicit opt-in before recording.
- Created [`venture/evidence/discovery-tracker.csv`](../venture/evidence/discovery-tracker.csv) — headers only (`interview_id,role,segment,company_size_band,channel,status,date`), **zero PII columns, zero fabricated rows**. Real outreach contact list lives strictly **outside the repo**.
- Logged the discovery priority decision in `venture/docs/decision-log.md` (`Who decided: Me`).

## Dr. Gilsdorf grades

- **Bias elimination (9.7/10):** All 10 questions ask about recent past events/counts/spend; zero future hypotheticals or pitches; audit table documents the 4 rejected biased questions explicitly.
- **Privacy & consent rigor (9.7/10):** `discovery-tracker.csv` cannot hold a name, email, phone, or company name; `consent.md` explicitly asks before notes/recording and lets interviewees stop anytime.
- **Channel & priority clarity (9.5/10):** Agency founders/leads prioritized first to test the key Step 10 Team Tier hypothesis (`$79–$99/mo`).

## What I would do differently

- Rehearse the 10 questions out loud once against a skeptical, busy agency-lead roleplay before sending Day 0 outreach messages.

## Practice

Practice: 10 of 10 (1 A, 2 C, 3 B, 4 A D, 5 C, 6 B, 7 D, 8 A, 9 D, 10 C)
Missed: none

## Reflection

- What I learned: A real discovery interview stays strictly in the past — replacing "would you pay" or "don't you find" questions with "tell me about the last time" prompts and deflection probes stops polite yeses from polluting evidence. Anonymized IDs (`INT-XX`) and explicit consent keep the tracker clean inside Git.
- What was hard, and how I got past it: Stripping pitch language and future-tense pricing questions out of `interview-guide.md` and `outreach.md` — I handled it by auditing 4 biased drafts into rewritten past-behavior questions and keeping `discovery-tracker.csv` strictly headers-only with zero PII columns or fake rows.
- What I will learn next on my own: Running actual 20-minute calls with 2–10 person digital agencies (Priority 1) and solo web devs (Priority 2), probing past deflection answers like "scoping is fine mostly," and logging real anonymized observations without leading interviewees toward ScopeBrim.
