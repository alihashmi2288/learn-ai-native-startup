# Solution Concept — ScopeBrim (Version 2, Updated from `P-01`–`P-05` Feedback)

## The Solution (One Paragraph)

**ScopeBrim** turns a raw client web-project brief (including messy WhatsApp messages) into a structured technical scope broken down by **frontend, backend, and integrations**, using the agency's **own editable rate card by target market** (`PKR` local, `AED` UAE/Dubai, `USD` overseas) rather than guessed averages. It pairs deterministic code math with **visible calculation formulas, effort assumptions, cited rule sources**, explicit pass-through cost lines (e.g., Shopify apps, third-party APIs, hosting), risk triage (`R1–R6`), and a copyable client follow-up message — giving agencies something auditable to approve that plain ChatGPT drafts lack.

## The Single Core Interaction

> **Paste a messy client brief → select billing market/rate card → inspect the broken-down hours (frontend / backend / integrations) with visible reasoning, assumptions & source tags, Risk Check, pass-through exclusions, and copyable Follow-Up Message.**

This is the one exchange ScopeBrim cannot work without: if an agency lead cannot audit *how* the hours and prices were derived — or does not see clear value over pasting the same brief into ChatGPT — no auth, database, or billing screens behind it matter.

## What Changed from v1 → v2 *(based on `P-01`–`P-05` translated feedback, `2026-12-31`)*

1. **Market-specific editable rate cards (`P-01`, `P-04`):** Stopped relying on hard-coded sample amounts; ScopeBrim separates `PKR` local vs. `AED` Dubai/UAE vs. `USD` overseas rate cards (plus editable Shopify app / third-party integration pass-through lines) because agency pricing varies sharply by market.
2. **Transparent effort breakdown + calculation reasoning (`P-01`, `P-02`, `P-04`, `P-05`):** Every quote must show **frontend, backend, and integration** hour splits, deterministic calculation lines, explicit assumptions, and source/rule references — agencies refused to approve a single opaque total.
3. **Clear edge over raw ChatGPT (`P-03`):** Highlight deterministic code math, single-currency enforcement, dependency/exclusion checks, and reusable rate-card consistency rather than generic text drafting.
4. **Simpler first-glance UI (`P-01`, `P-03`, `P-05`):** Keep the primary screen visually clear and scannable so reviewers do not stall on layout clutter before testing the workflow.

> *Honesty note:* These v2 changes come from `P-01`–`P-05` **recalled Roman Urdu → English post-session opinions** collected alongside `INT-01`–`INT-05` (see [`../evidence/prototype-sessions.md`](../evidence/prototype-sessions.md)). Real-time click-by-click behaviour logs remain **`[NOT RECORDED]`**.

## What the Prop Deliberately Leaves Out

- No sign-in / Better Auth
- No Postgres / Neon database
- No cloud deploy or live LLM API calls (uses deterministic browser JS + synthetic sample briefs)
- No Stripe billing or client approval links
- No MCP server or second screen

## Post-Session Version History

- **v1 (`2026-12-19`):** Pre-session baseline prop built with synthetic data only (opaque sample amounts, minimal UI).
- **v2 (`2026-12-31`):** Added market-specific editable rate cards, frontend/backend/integration breakdowns with visible assumptions & cited sources, explicit ChatGPT differentiation, and cleaner first-glance UI requirement following `P-01`–`P-05` feedback (Urdu → English translation disclosed). *(Live watch-only click-by-click behaviour pass still recommended.)*
