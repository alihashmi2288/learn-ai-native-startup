Done when: ScopeBrim defines three staged segments (`agency_2_10` active first), writes audience-specific messages flagging every unproved claim, codifies a reusable `brand-voice` skill (`venture/skills/brand-voice/SKILL.md`) and sales playbook, adds a human-approval-gated weekly content & pipeline report (`reports/pipeline-report.ts`) comparing channel CAC against Step 41's baseline (`INSUFFICIENT_DATA` honestly today), and logs Step 48's main decision in `decision-log.md`.

# Step 48 — Build Go-to-Market

## What I built

- **`venture/docs/gtm/segments.md`** — 3 staged segments (`agency_2_10` active Experiment 01 first, `solo_web_dev` queued, `midsize_agency_15_40` deferred until live SSO/DPA/SLO exist); cites modeled Unit Economics honestly with `0` fake case results.
- **`venture/docs/gtm/messages.md`** — buyer, user, partner, and investor messages per segment; every missing buyer quote marked `[PENDING REAL INTERVIEW QUOTE]` and every unproved claim flagged `[UNPROVED]`.
- **`venture/docs/gtm/brand-voice.md` & `venture/skills/brand-voice/SKILL.md`** — 4 plain, honest voice rules + 6 Right vs. Wrong rewrites packaged as a reusable Agent Skill.
- **`venture/docs/gtm/sales-playbook.md`** — 6 stages from `first_contact` to `closed_won` (plus `opted_out` / `closed_lost`), exit criteria, materials, and 6 honest objections & answers.
- **`venture/product/reports/pipeline-report.ts`, `test/reports/pipeline-report.test.ts`, & `venture/docs/gtm/pipeline-report.md`** — human-approval-gated weekly content drafts (`approvedByFounder: false`), segment × stage counts (excluding `org-scopebrim-sandbox`, `comp-reviewer-demo`, and `isSynthetic: true`), and per-segment CAC vs. Step 41 baseline gating (`BEATS_BASELINE` / `BLOCKED_WORSE_THAN_BASELINE` / `INSUFFICIENT_DATA`).
- **`venture/docs/decision-log.md`** — logged Step 48's staged GTM & baseline-gate decision (`Who decided: Me`).

## Offline vs. Live Status (Honest Boundaries)

- **Verified (`2026-12-31`, `0` spend):** `npm run typecheck` (`0` errors), `npm test` (`129/129` passed across `35` files), `scopebrim-ci.yml` `as never` guard (`0` matches in `src/` and `reports/`), `ScopePilot` check (`0` stray matches), `BLOCKED_BELOW_BASELINE` check (`0` stale matches), and `work-checker` `secrets`/`people` (**`0` exceptions**).
- **Live fieldwork & pending work:** `10/10` anonymized Karachi interviews logged in Step 12 (explicit written buyer quote approval for public marketing still `[PENDING]`), Experiment 01 at **`30 / 50`** real Instagram DMs (`5` replies, `1` positive demo sent, `4` opt-outs, `0` calls/pilots; `~6.5–7.5` founder hrs = `~$105` @ `$15/hr` logged; remaining `20` DMs `[PENDING]`), `0` paying firms, and Monday `08:00 UTC` Cron trigger live on `v0.2.1` (`0` real pilot pipeline rows yet).

## Gilsdorf Grades (Self-Assessment)

| Criterion | Grade | Evidence |
| --- | --- | --- |
| Segments, messages & unproved flags | 9.2/10 (A) | 3 staged segments; every unproved claim & missing quote flagged honestly |
| Brand voice skill & sales playbook | 9.2/10 (A) | Right vs. Wrong rewrites + reusable `SKILL.md` + 6 stages & honest objections |
| Scheduled pipeline report & baseline gate | 9.0/10 (offline) | Human approval enforced; synthetic deals filtered; `INSUFFICIENT_DATA` today; `BLOCKED_WORSE_THAN_BASELINE` tested |
| Live Experiment 01 & real quotes | 7.5/10 (interim) | `10/10` Step 12 interviews + `30/50` Instagram DMs logged; `0` paying customers, remaining `20` DMs + explicit marketing quotes `[PENDING]` |

## What I would do differently

- Name CAC gate statuses unambiguously (e.g., `BLOCKED_WORSE_THAN_BASELINE` rather than `BELOW_BASELINE`, since lower CAC is better) so nobody misreads the comparison logic when skimming logs or reports.

## Practice Questions

Practice: 11 of 11 (Domain 7 — 7.3 Channels and Go-to-Market; Domain 3 — 3.1 Market Entry with the PPP Strategy, 3.2 The Moat; Q5 check: shops `$350` is `$60` below `$410` baseline, hotels `$1,900` is `$1,490` above `$410`; Q10 order: `2, 3, 1, 4`)
Missed: none

## Reflection

- What I learned: Expanding go-to-market means adding one segment at a time only with its own buyer message, proof, and numbers beating the Step 41 baseline—never blasting multiple segments at once or lowering the baseline to excuse weak CAC. Scheduled drafts and pipeline updates can run without the founder, but a person approves every message to a real person, a written brand voice with examples keeps every audience aligned, second-vendor expansion reuses one port and shared contract suite, and segment-specific edge cases feed straight back into the moat.
- What was hard, and how I got past it: Building a full GTM system honestly while ScopeBrim still has `0` paying customers and `0` live closed deals—I kept `agency_2_10` active first (`solo_web_dev` queued, `midsize_agency_15_40` deferred), flagged unapproved buyer quotes as `[PENDING REAL INTERVIEW QUOTE]` and unproved claims as `[UNPROVED]`, packaged the brand voice as a reusable `SKILL.md`, and gated `pipeline-report.ts` at `INSUFFICIENT_DATA` until Experiment 01 (`30/50` DMs sent so far) produces real pilot CAC data.
- What I will learn next on my own: Running live Step 12/14 agency interviews to replace `[PENDING REAL INTERVIEW QUOTE]` placeholders, measuring real `agency_2_10` CAC against Step 41's baseline before activating `solo_web_dev`, and feeding real `closed_lost` / objection edge cases straight into `edge-cases.md`.
