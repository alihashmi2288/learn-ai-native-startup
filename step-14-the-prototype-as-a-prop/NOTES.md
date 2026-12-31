Done when: `venture/docs/solution-concept.md` defines the one core interaction and is updated to v2 from `P-01`–`P-05` feedback; `venture/prototype/` runs offline from its README with synthetic data only (no auth, no DB, no deploy); `venture/evidence/prototype-sessions.md` logs all 5 real sessions honestly (translated from Roman Urdu to English, clearly separating opinions from unrecorded click-by-click behaviour); my practice score and reflection are recorded; and `step-14-done` / `step-14-done-v2` is tagged and pushed.

Route: On my own
Hours: in class 0 · at home n/a (not logged) · with real people ~1 *(shown during `INT-01`–`INT-05` sessions, `2026-12-22`–`2026-12-27`)* · total n/a

# Step 14 notes: The Prototype as a Prop

## What I did

- Wrote [`venture/docs/solution-concept.md`](../venture/docs/solution-concept.md) (v1 on `2026-12-19`, **updated to v2 on `2026-12-31`**): one-paragraph solution, the single core interaction (`raw brief → market rate card + frontend/backend/integration breakdown with assumptions & sources + risk check + exclusions + follow-up draft`), and explicit list of everything left out.
- Built [`venture/prototype/index.html`](../venture/prototype/index.html) + [`venture/prototype/README.md`](../venture/prototype/README.md) — a tiny, zero-dependency, single-file browser prop using **100% synthetic data** (no login, no DB, no live AI API, no deploy).
- Logged `P-01`–`P-05` in [`venture/evidence/prototype-sessions.md`](../venture/evidence/prototype-sessions.md) (`5 / 5` sessions, same participants & timestamps as `INT-01`–`INT-05`, consent confirmed `notes-only` before Q1). **Translation & honesty disclosure:** all five quotes were recalled by the founder in **Roman Urdu** after the sessions and **translated into English** here on `2026-12-31`. Click-by-click *behaviour* sequences, hesitation timings, and unsupported actions were not captured live and are honestly marked **`[NOT RECORDED]`** (zero invented behaviour).
- Logged the `solution-concept.md` v2 update decision in [`venture/docs/decision-log.md`](../venture/docs/decision-log.md).

## Predictions Before Running 5 Real Sessions (vs. Post-Session Reality)

1. *Prediction:* At least 3 of 5 testers will immediately click the **Mixed Currency Trap** or try editing a milestone amount. → **Cannot verify** (click sequence not recorded live).
2. *Prediction:* Agency leads will read the **Explicit Exclusions** and **Follow-Up Message** first, before looking at the Risk Badge. → **Cannot verify** (reading order not recorded live).
3. *Prediction:* At least 2 of 5 will hesitate over why the prop blocks mixed-currency totals instead of auto-converting FX rates. → **Partially echoed in opinions:** `P-04` pushed back on using one pricing logic across `PKR` (Pakistan) and `AED` (Dubai) markets, though hesitation timing itself wasn't logged.

## Dr. Gilsdorf grades

- **Prop restraint & scope control (9.7/10):** Single HTML file, zero auth, zero DB, zero deploy, zero API key — built strictly to test one core interaction and be thrown away before MVP.
- **Evidence honesty (9.5/10):** Zero fabricated behaviour logs; Roman Urdu → English translation disclosed openly; `P-04`/`P-05` segment-vs-topic cross-check notes kept visible; **real pushback recorded** (local rate variance, missing hour/source reasoning, raw UI confusion, ChatGPT substitution).
- **Remaining gap vs. strict rubric:** Click-by-click **observed behaviour** (`What they DID` / hesitation / unsupported actions) was not recorded live during `INT-01`–`INT-05` — running 5 silent watch-only observations would close that gap completely.

## What I would do differently

- Watch testers silently **without** explaining the UI, and write down exact clicks, pauses, and unsupported attempts *during* each session rather than relying on post-session memory of what they said.
- Separate the prototype prop session from the Step 12 interview so the prop gets dedicated observation notes.

## Practice

Practice: 10 of 10 (1 B, 2 C, 3 A, 4 C D, 5 B, 6 A, 7 D, 8 C, 9 A, 10 B)
Missed: none

## Reflection

- What I learned: An Idea-stage prototype is just a throwaway prop for one core interaction built with synthetic data—no sign-in, no database, and no extra screens. What someone *does* (trying a real brief, asking about price, or getting stuck in the same spot) is far stronger evidence than polite praise, and fast pre-evidence code shouldn't be carried straight into the MVP as hidden debt.
- What was hard, and how I got past it: Resisting the urge to build out ScopeBrim's full Next.js/PostgreSQL dashboard before the evidence is in—I kept the prototype narrowly scoped to a single core interaction on made-up data and left real user-session observations explicitly pending rather than inventing feedback.
- What I will learn next on my own: Running short hands-on sessions where freelancers and 1–10 person agency owners try the ScopeBrim prop themselves with minimal guidance, recording where they hesitate or ask to paste a real client brief, and fixing concept friction before any MVP code is written.
