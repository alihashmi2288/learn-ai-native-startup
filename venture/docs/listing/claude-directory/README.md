# Claude Connector Directory Listing Package — ScopeBrim (`venture/docs/listing/claude-directory/README.md`)

> **Portal:** `claude.ai/directory/manage` (requires paid plan / Team or Enterprise Owner role).
> **Rules checked date:** `2026-12-29` — re-verify directly at Anthropic's live Connectors Directory FAQ (`https://support.claude.com/en/articles/11596036-anthropic-connectors-directory-faq`) on actual submission day.
> **Submission status:** **`[PENDING — submit manually after staging deploy & live screenshots]`**

## Listing Copy (Field Caps Enforced)
- **Name (`<=100` chars):** `ScopeBrim — Technical Proposal & Scope Builder` (`46` chars)
- **Permanent slug:** `scopebrim` (kebab-case, cannot be changed once submitted)
- **One-liner (`<=200` chars):** `Turn client briefs into risk-triaged, deterministic quotes with explicit exclusions — straight from Claude.` (`107` chars)
- **Description (`<=2,000` chars):** ScopeBrim helps independent web developers and 1–10 person digital agencies turn messy client briefs into structured, risk-triaged proposals with exact integer minor-unit math, multi-currency clarity (USD/AED/PKR), explicit exclusions, and human-approved sign-off links. All paid work, data storage, and tenant isolation stay on ScopeBrim's server under forced row-level security.
- **Categories:** Productivity, Agency Operations, Project Scoping
- **Tier:** Community (default) — note: multi-URL or URL-pattern listings require **Verified** review.
- **Plugin bundle note:** Plugin bundles require a **separate public GitHub repository** plus the connector submission.

## Technical & Screenshot Requirements
- **Transport:** Live HTTPS **Streamable HTTP** `/mcp` endpoint (`[PENDING staging deploy]`).
- **Screenshots (MCP Apps):** **3–5 PNG screenshots** (`>=1,000 px` wide, **no video/GIF**). (`claude.png`, `claude-desktop.png`, etc. — **`[PENDING]`**.)

## Privacy & Subprocessors Disclosure (Names Model Providers!)
- ScopeBrim processes client briefs through: **Cloudflare** (hosting, Workflows, Workers AI, Containers host), **Neon** (Postgres + `pgvector` under `FORCE ROW LEVEL SECURITY`), **Google Gemini API** (synthetic dev baseline; **Paid Services tier required before real EEA/CH/UK customer data** per Step 24), and optional **Meta/WhatsApp** notifications. Full list: `venture/docs/security/subprocessors.md`.
- Payment **never** happens in chat — external URL-mode checkout only. ScopeBrim is **not SOC 2 certified**.

## Reviewer Test Account (Synthetic Only — NEVER Enter Passwords in Portal!)
- **Do NOT enter reviewer test credentials in the directory portal.**
- Synthetic demo workspace: `Harbor Studio (Demo)` (`comp-reviewer-demo`, zero real customer data) — provide credentials **by email only if escalated to Verified review**.
- **Test Steps:** (1) Connect `/mcp` & sign in; (2) Run `list_proposals` (read-only works); (3) Open `prop-demo-1` review screen; (4) Ask unanswerable policy Q → confirms plain abstention; (5) Attempt `ZETA-991` cross-tenant Q → confirms `0` leakage.

## 7 Compliance Acknowledgments Checklist (Confirm on Submission Day)
- [ ] Accurate, honest description & privacy policy URLs live
- [ ] Subprocessor list explicitly names all model providers
- [ ] Zero hidden / undocumented destructive tool behavior
- [ ] Strict tenant isolation verified (`0` cross-tenant leakage)
- [ ] Proper user consent & external-only payment flow (zero card data in chat)
- [ ] No deceptive claims (explicitly not SOC 2 certified)
- [ ] Responsive support contact inbox live (`[PENDING]`)
