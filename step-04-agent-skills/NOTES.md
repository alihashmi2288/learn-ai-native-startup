Done when: `venture/skills/` holds both `interview-debrief` (founder skill) and `scope-risk-triage` (expert skill with rules, 5 worked examples, and honest verification marks), each has a `TESTS.md` with 3 anonymized positive inputs, 1 negative look-alike, and a description-tuning record, both are copied into `.claude/skills/` and `.agents/skills/`, my practice score and reflection are recorded, and `step-04-done` is tagged and pushed.

Route: On my own
Hours: in class 0 · at home n/a (not logged) · with real people 0 · total n/a

# Step 04 notes: Agent Skills

## What I did

- Built two Agent Skills in `venture/skills/` and copied both into `.claude/skills/` and `.agents/skills/`:
  1. **Founder skill:** `interview-debrief` (`SKILL.md` under 80 lines + `TESTS.md`) — converts anonymized customer-discovery notes into `Confirmed`, `Challenged`, and `Surprised` findings with short quotes, the question that drew each out, next non-leading questions, and a strict PII refusal rule.
  2. **Expert skill (ScopeBrim):** `scope-risk-triage` (`SKILL.md` + `TESTS.md`) — codifies 6 scoping-risk rules (`R1–R6`), **5 worked examples**, risk level, recommended pricing model, required exclusions, and max 4 clarifying questions.
- **Honest verification status:** Rules verified against code/standards (`R2`, `R4`, `R6` boundary) are marked `AI expert, verified against [...]`; operator-practice rules (`R1`, `R3`, `R5`, plus legal/compliance specifics of `R6`) are honestly marked `draft: verify with external agency expert` until a senior agency estimator signs off before production reliance.
- Tuned both `description` fields from overly broad first drafts to narrow positive triggers + explicit negative exclusions (`Do NOT use for...`), documented in each skill's `TESTS.md`.
- Logged the expert-skill choice in `venture/docs/decision-log.md` (`Who decided: Me`).

## Dr. Gilsdorf grades

- **Skill structure & progressive disclosure (9.5/10):** Both skills keep instructions concise, use crisp `name` + `description` frontmatter, and stay out of `CLAUDE.md` until needed.
- **Trigger precision (9.4/10):** Each `TESTS.md` records an initial overly broad description, the misuse risk, the rewritten description, 3 positive anonymized inputs, and 1 negative look-alike.
- **Honesty & privacy (9.6/10):** Zero real names/companies/emails/phones; rules not yet reviewed by an external human expert remain explicitly marked `draft: verify with external agency expert`.

## What I would do differently

- Test every `TESTS.md` input inside fresh, isolated agent sessions and paste verbatim trigger outcomes rather than relying solely on description-boundary checks.

## Practice

Practice: 11 of 11 (1 D, 2 B, 3 C, 4 A B, 5 C, 6 D, 7 A, 8 C, 9 D, 10 B, 11 D)
Missed: none

## Reflection

- What I learned: Keeping `CLAUDE.md` lean for always-on rules and moving repeatable procedures into skills keeps context sharp—and a skill's description is what actually controls when it triggers, not just what is inside the body.
- What was hard, and how I got past it: Writing trigger descriptions narrow enough to avoid false positives while still catching natural phrasing—I handled it by testing both positive inputs and at least one negative prompt that should not load the skill.
- What I will learn next on my own: How to decide cleanly between a skill (judgment/procedures), an MCP tool (live data/actions), and a hard permission/hook (non-negotiable safety rules) as ScopeBrim grows.
