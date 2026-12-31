Done when: My `venture/` skeleton (`CLAUDE.md`, `AGENTS.md`, `decision-log.md`, `evidence/`, and Dr. Gilsdorf-graded `founder-bio.md`) is built, least-access permissions prevent AI commits/pushes, my practice questions score is recorded, and I commit and tag `step-01-done` myself.

Route: On my own
Hours: in class 0 · at home n/a (not logged) · with real people 0 · total n/a

# Step 01 notes: Your Founder Workspace

## What I did

- Set up the `venture/` skeleton inside my fork (`alihashmi2288/learn-ai-native-startup`):
  - `venture/CLAUDE.md` — ScopeBrim (working name), two-sentence description, session rules, folder map, and three AI roles (`AI Co-founder`, `Developer`, `Domain expert`), kept under 50 lines.
  - `venture/AGENTS.md` — one-line pointer telling Codex/OpenCode to read and follow `venture/CLAUDE.md`.
  - `venture/docs/decision-log.md` — dated decision log with the two initial choices marked **Me** (ScopeBrim over default Ledger Desk; starting at Step 1 with a $0–$20/month cap).
  - `venture/evidence/.gitkeep` — empty folder ready for anonymized discovery evidence from Step 11 on.
  - `venture/founder-bio.md` — crisp one-page, PII-safe founder bio refined across three Dr. Gilsdorf rounds with zero invented achievements.
- Configured least-access rules in git-ignored `.claude/settings.local.json`:
  - **Allowed without asking:** `npm install*`, `npm test*`, `npm run dev*`, `npx cf dev*`
  - **Must ask first:** `npm run deploy*`, `npx cf deploy*`, `npx cf rollback*`, `npx cf delete*`, `npx cf d1 migrations apply*`, `npx wrangler deploy*`, `npx wrangler delete*`
  - **Denied (never allowed):** `git commit*`, `git push*`, `npx cf workers secrets update*`, `npx wrangler secret put*`

## Dr. Gilsdorf rounds

Target: `venture/founder-bio.md` (no real names, emails, or phone numbers; zero invented achievements).

- **Brief critique before writing:** The weakest part of the brief was the missing **target reader** (graders vs. pilot customers vs. investors) and explicit length constraint beyond "1-page". I stated the target audience explicitly at the bottom of the bio so it reads cleanly for graders, pilot freelancers, and advisors.
- **Round 1 (initial draft):**
  - Clear: **8.0/10** — All facts present, but role, availability, and target market were buried inside prose rather than scannable at the top.
  - Specific: **8.5/10** — Strong named projects (`PreTax Price`, `Curio`, `Nigehbaan`, `ClearDay`, `learn-mcp` 940/1000 #23) and dates (`April 2025–June 2026`), though the exact ScopeBrim deliverable (exclusions + follow-up messages + dual-face architecture) needed tighter phrasing.
  - Honest about what I haven't done yet: **9.0/10** — Clearly distinguished free/demo apps from paid SaaS revenue and flagged missing customer discovery and billing pipeline.
- **Round 2 (tightened header, added dual-face architecture & explicit exclusions, grouped operating constraints):**
  - Clear: **9.0/10** — Top summary block makes Role, Location/Overlap, and Venture instantly scannable.
  - Specific: **9.2/10** — Every project, score, date, currency (`USD, AED, PKR`), and exclusion type matches founder-provided facts with zero embellishments.
  - Honest about what I haven't done yet: **9.3/10** — Added the fourth honest gap (no committed domain co-founder yet) alongside no SaaS revenue, no PMF data, and no multi-tenant billing pipeline.
- **Round 3 (final pass — added explicit Target Audience line & human-in-the-loop rule):**
  - Clear: **9.5/10** — Crisp one-page layout; every section answers a distinct reader question in under 15 seconds.
  - Specific: **9.5/10** — Concrete, verifiable track record tied directly to ScopeBrim's domain (manual scoping + Sales Agent + Ventora + `learn-mcp` #23).
  - Honest about what I haven't done yet: **9.6/10** — Unflinching, specific list of gaps with zero fabricated metrics, revenue, or traction.

*(Second AI review: optional before committing — can run in a separate model/session if desired.)*

## What I would do differently

- Confirm the exact target audience and working name at the start of the brief before drafting.

## Practice

Practice: 11 of 11 (1 B, 2 D, 3 A, 4 C D, 5 A, 6 B, 7 C, 8 B, 9 C, 10 D, 11 A)
Missed: none

## Reflection

- What I learned: Setting up a clean, PII-safe founder workspace (`venture/`, `founder-bio.md`, and `decision-log.md`) early makes every later milestone easier to trace and audit honestly.
- What was hard, and how I got past it: Being candid about my real gaps (no live paid SaaS revenue or validated retention metrics yet) instead of dressing them up—I handled it by writing down only verified work and leaving gaps explicit for the Dr. Gilsdorf rubric.
- What I will learn next on my own: How to run tight, non-leading customer discovery interviews with freelancers and small agency owners so I can validate ScopeBrim before writing production code.
