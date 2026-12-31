Done when: `venture/docs/founders.md` sets solo ownership, pair decision/dispute protocol, time commitment, and lawyer note; `venture/ksor/` holds 20 anonymized ScopeBrim rules left strictly as `status: draft` (zero AI-recorded approvals); `venture/docs/review-contract.md` defines pass/fail vs. judgment checks and who must sign before customers rely on outputs; decisions are logged; my practice score and reflection are recorded; and `step-08-done` is tagged and pushed.

Route: On my own
Hours: in class 0 · at home n/a (not logged) · with real people 0 · total n/a

# Step 08 notes: The Founding Pair

## What I did

- Created [`venture/docs/founders.md`](../venture/docs/founders.md): solo ownership table (`human:founder`), pair decision/dispute deadlock protocol (for if a domain partner joins), `15–20 hrs/week` PKT commitment, `$0–$20/month` cap, and explicit lawyer note for equity/IP agreements.
- Created [`venture/docs/review-contract.md`](../venture/docs/review-contract.md) (Version 1, draft): 6 mandatory pass/fail checks, 4 human judgment checks, rejection loop, unsigned role+date signature line (`human:founder`), and explicit statement of who **must** sign Version 2 before real customers rely on ScopeBrim output (independent qualified senior agency estimator / paid reviewer / pilot customer's technical lead).
- Created [`venture/ksor/`](../venture/ksor/) with `instance.md`, `.ksor/governance.yaml` (`drafts_admitted: false`, `ai_may_approve: false`, `approval_authority: human:founder`), and **20 scoping rules** in `knowledge/rules/rule-01-...md` through `rule-20-...md` — each with an anonymized example, source, and **`status: draft` (`approval: null`)**.
- **Governance honesty note:** AI recorded **zero approvals**. Pending tasks for full production admission (`step-08-done-v2`): run `npx @panaversity/ksor@latest build` after personally checking each source and recording founder approvals marked `"AI expert, verified against [source]"`, then upgrade `approval_authority` to `human:expert` when a senior agency estimator joins.
- Logged Step 8's governance decision in `venture/docs/decision-log.md` (`Who decided: Me`).

## Dr. Gilsdorf grades

- **Governance discipline (9.7/10):** All 20 rules are drafted with anonymized examples + explicit sources, `ai_may_approve: false`, and zero AI-recorded approvals or fake human signatures.
- **Clarity & completeness (9.5/10):** `founders.md`, `review-contract.md`, and 20 KSoR rules cover the full ScopeBrim scoping workflow from acceptance criteria through client handoff.
- **Pending items (flagged honestly):** Running `ksor build` locally, verifying primary sources + approving as `human:founder`, signing `review-contract.md`, and recruiting an external agency estimator for Version 2 before real customer reliance.

## What I would do differently

- Schedule one 45-minute call with an experienced agency estimator early to verify rules `01`, `04`, `08–10`, `13`, and `16–18` directly against real past projects.

## Practice

Practice: 10 of 10 (1 D, 2 C, 3 A, 4 B C, 5 A, 6 B, 7 D, 8 A, 9 B, 10 D)
Missed: none

## Reflection

- What I learned: AI-generated domain rules are only drafts to learn from—anything customers rely on needs a committed expert's approval, versioned sources with real-case examples, and a written review contract before a pilot starts. Only approved versions should ever reach the worker, never drafts.
- What was hard, and how I got past it: Being solo right now means I don't have a signed founding partner or external reviewer yet—I kept it honest by writing clear ownership boundaries and disagreement rules up front, marking AI scoping notes strictly as drafts, and logging my open requirement to recruit a committed scoping expert before any paid pilot.
- What I will learn next on my own: Running short walkthroughs of real past scoping cases (with details anonymized) alongside an experienced freelance dev or agency lead to turn tacit scoping judgment into versioned, source-backed rules with clear "ask first" thresholds.
