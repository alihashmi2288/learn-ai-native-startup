# Solution Concept — ScopePilot (Version 1, Pre-Session Prop)

## The Solution (One Paragraph)

**ScopePilot** turns a raw client web-project brief into a structured technical scope, single-currency milestone table (`USD`, `AED`, or `PKR`), risk triage (`R1–R6`), explicit exclusions list, and ready-to-send client follow-up message in under a minute. Unlike generic chat drafting, ScopePilot separates deterministic money math (computed in code) from AI drafting, refuses to silently mix currencies, and flags missing acceptance criteria, pass-through costs, and regulated data before a freelancer or small agency sends a quote.

## The Single Core Interaction

> **Paste a messy client brief → click Generate → immediately inspect the Risk Check, single-currency Milestone Table, Explicit Exclusions, and copyable Follow-Up Message.**

This is the one exchange ScopePilot cannot work without: if a developer or agency lead won't trust or act on that instant brief-to-scoped-quote output, no auth, database, or billing screens behind it matter.

## What the Prop Deliberately Leaves Out

- No sign-in / Better Auth
- No Postgres / Neon database
- No cloud deploy or live LLM API calls (uses deterministic browser JS + synthetic sample briefs)
- No Stripe billing or client approval links
- No MCP server or second screen

## Post-Session Version History

- **v1 (2026-12-19):** Pre-session baseline prop built with synthetic data only. *(Update to v2 only after watching 5 real sessions in `venture/evidence/prototype-sessions.md`.)*
