Done when: Step 52 maps all 44 PCSF-F objectives to real evidence in ScopeBrim's fork (`exam/blueprint.md`), ships a tested zero-dependency Node 24 TypeScript scorer (`exam/scorer/`) covering choose-one, choose-two, missing steps, malformed lines, and seeded 35-question draws, summarizes real Steps 01–51 practice misses (`exam/readiness.md`), and leaves all human-only exam tasks (`exam-facts.md`, `patterns.md`, `diagnostic-1.md`, `blueprint` ratings, `baseline.md` design call) honestly marked `[PENDING]` with zero AI-answered exam questions.

# Step 52 — Know the Exam (PCSF-F Exam Prep 1 of 3)

## What Was Built (AI-Permitted Prep Only — Zero Exam Questions Answered)
- **`exam/blueprint.md`** — all **44 PCSF-F v1.3 objectives** (`1.1–8.1` mapped to real verified files in ScopeBrim's fork; `9.1–9.10` marked `not yet practised (Part II repo)`); `My rating` column blank for founder.
- **`exam/scorer/`** — native Node 24 TypeScript scorer (`src/scorer.ts`, `test/scorer.test.ts`, `package.json`) with zero external installs required; tests choose-one, choose-two (order-independent), README `### Answers` parser, missing steps, malformed lines, and seeded 35-question draws (`2, 4, 2, 17, 3, 2, 4, 1`).
- **`exam/readiness.md`** — real Steps 01–51 practice summary pulled from `NOTES.md` (**`534 / 542` = `98.5%`, `8` misses across `7` steps**: D4 `4.2, 4.7, 4.11, 4.14×2, 4.9` and D7 `7.2, 7.4`; verify 3 rows manually).
- **Honest `[PENDING]` human-only templates:** `exam/exam-facts.md`, `exam/patterns.md`, `exam/diagnostic-1.md`, `exam/baseline.md`.

## Verification
- `node --test test/scorer.test.ts`: **4/4 passed** (Node v24.22.3, zero external deps)
- Real README key parser: **`542/542`** keys extracted across Steps 01–51; seeded 35-Q draw exact counts (`{ '1': 2, '2': 4, '3': 2, '4': 17, '5': 3, '6': 2, '7': 4, '8': 1 }`)
- `exam/blueprint.md`: **74/74** cited evidence paths exist on disk
- `work-checker` (`secrets` & `people`): **`0` exceptions** across all 11 files in `step-52-know-the-exam/`

## Human-Only Items Still Required (No AI Allowed!)
- Fill `My rating` for all 44 rows in `exam/blueprint.md`
- Write `exam/exam-facts.md` and `exam/patterns.md` in your own words without AI
- Sit the timed 35-question `exam/diagnostic-1.md` (60 min, ALL AI apps closed)
- Commit your own revision-priority design call in `exam/baseline.md` + `venture/docs/decision-log.md`
- Note: **Zero** mock questions were seen or pasted into AI during this step.

## Reflection
- What I learned: `[PENDING — own words]`
- What was hard, and how I got past it: `[PENDING — own words]`
- What I will learn next on my own: `[PENDING — own words]`
