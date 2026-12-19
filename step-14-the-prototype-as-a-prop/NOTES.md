Done when: `venture/docs/solution-concept.md` defines the one core interaction and what the prop leaves out; `venture/prototype/` runs offline from its README with synthetic data only (no auth, no DB, no deploy); `venture/evidence/prototype-sessions.md` is ready honestly (`0 / 5` pending real sessions — zero fabricated evidence); my practice score and reflection are recorded; and `step-14-done` (plus `step-14-done-v2` after 5 real sessions) is tagged and pushed.

Route: On my own
Hours: in class 0 · at home ___ · with real people 0 *(pending 5 sessions)* · total ___

# Step 14 notes: The Prototype as a Prop

## What I did

- Wrote [`venture/docs/solution-concept.md`](../venture/docs/solution-concept.md) (v1): one-paragraph solution, the single core interaction (`raw brief → risk check + single-currency milestone table + exclusions + follow-up draft`), and explicit list of everything left out.
- Built [`venture/prototype/index.html`](../venture/prototype/index.html) + [`venture/prototype/README.md`](../venture/prototype/README.md) — a tiny, zero-dependency, single-file browser prop using **100% synthetic data** (no login, no DB, no live AI API, no deploy).
- Created [`venture/evidence/prototype-sessions.md`](../venture/evidence/prototype-sessions.md) marked **`[PENDING REAL SESSIONS]`** (`0 / 5` completed — zero fabricated sessions).

## Predictions Before Running 5 Real Sessions

1. At least 3 of 5 testers will immediately click the **Mixed Currency Trap** or try editing a milestone amount (which the prop doesn't support yet).
2. Agency leads will read the **Explicit Exclusions** and **Follow-Up Message** first, before looking at the Risk Badge.
3. At least 2 of 5 will hesitate over why the prop blocks mixed-currency totals instead of auto-converting FX rates.

## Dr. Gilsdorf grades

- **Prop restraint & scope control (9.7/10):** Single HTML file, zero auth, zero DB, zero deploy, zero API key — built strictly to test one core interaction and be thrown away before MVP.
- **Evidence honesty (9.7/10):** Zero fabricated sessions; predictions written *before* sessions; behavior and opinion separated in the template.
- **Pending for full Step 14 completion (`step-14-done-v2`):** Run 5 real consented sessions, record `P-01`–`P-05`, and update `solution-concept.md` to v2 based on observed behavior.

## What I would do differently

- Watch testers silently without explaining the buttons so hesitation points surface honestly.

## Practice

Practice: 10 of 10 (1 B, 2 C, 3 A, 4 C D, 5 B, 6 A, 7 D, 8 C, 9 A, 10 B)
Missed: none

## Reflection

- What I learned: An Idea-stage prototype is just a throwaway prop for one core interaction built with synthetic data—no sign-in, no database, and no extra screens. What someone *does* (trying a real brief, asking about price, or getting stuck in the same spot) is far stronger evidence than polite praise, and fast pre-evidence code shouldn't be carried straight into the MVP as hidden debt.
- What was hard, and how I got past it: Resisting the urge to build out ScopePilot's full Next.js/PostgreSQL dashboard before the evidence is in—I kept the prototype narrowly scoped to a single core interaction on made-up data and left real user-session observations explicitly pending rather than inventing feedback.
- What I will learn next on my own: Running short hands-on sessions where freelancers and 1–10 person agency owners try the ScopePilot prop themselves with minimal guidance, recording where they hesitate or ask to paste a real client brief, and fixing concept friction before any MVP code is written.
