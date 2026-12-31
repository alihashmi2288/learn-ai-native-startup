Done when: ScopeBrim separates distribution into 4 distinct deliverables (versioned `venture/plugin/` `v0.2.1`, Claude Directory package, ChatGPT Apps package, and direct URL install), keeps all paid work behind Step 37's server-side paid check, names model providers in listing privacy disclosures, prepares synthetic reviewer accounts, and documents setup/admin approval/updates honestly pending live directory submission.

**Staging URL:** https://scopebrim-staging.hashmi-ali2288.workers.dev/mcp · **Production URL:** https://scopebrim-prod.hashmi-ali2288.workers.dev/mcp

# Step 40 — Plugins and the Directories

## What I built

- **`venture/plugin/`** (`v0.2.1`, synced `2026-12-31`) — `.claude-plugin/plugin.json` (kebab-case `name`, semver, live `https://scopebrim-staging.hashmi-ali2288.workers.dev/mcp` endpoint + live GitHub doc/support/privacy/terms URLs), `CHANGELOG.md`, `README.md`, and 3 commands (`/proposal-status`, `/open-questions`, `/triage-brief`). Free door, zero paid logic, zero secrets, zero DB creds.
- **`venture/docs/distribution.md`** — cleanly separates all **4 host-specific deliverables** (Plugin, Claude Connector listing, ChatGPT Apps submission, Direct URL install) and explains PPP independence.
- **`venture/docs/listing/claude-directory/README.md` & `chatgpt-apps/README.md`** — updated with `claude.ai/directory/manage` portal details, no-credentials-in-portal rule, field caps, 7 compliance acknowledgments, 3–5 PNG (`>=1,000 px`, no video/GIF), OpenAI Plugins ZIP upload + MCP-in-initial-ZIP rule, model-provider privacy disclosures (`subprocessors.md`), and synthetic reviewer company (`comp-reviewer-demo`).
- **`venture/product/docs/client-matrix.md`** — linked Skills-over-MCP fallback directly to `venture/plugin/`.
- **`venture/docs/customer-setup.md`** — install, admin org approval, first job, and update walkthrough draft.
- **`venture/product/test/plugin/plugin-gate.test.ts`** — 2 Vitest tests verifying manifest/semver/no-secret hygiene and unpaid (`PAYMENT_REQUIRED` + URL-mode link) vs. paid access.
- **`venture/docs/decision-log.md`** — logged Step 40 4-deliverable distribution decision (`Who decided: Me`).

## Submission & Walkthrough Status (Honest Boundaries)

- **Verified (`2026-12-31`, `v0.2.1` LIVE, `0` spend):** `npm run typecheck` (`0` errors), `npm test` (`129/129` passed across `35` files incl. `plugin-gate.test.ts`), live `v0.2.1` staging `/mcp` URL wired into `plugin.json` and visually verified in `claude.png`, `claude-dashboard.png`, `chatgpt.png`, `text.png`, and `skills.png`, and `check.py secrets`/`people` (**`0` exceptions**).
- **Directory submissions:** **`[PENDING manual portal submission & real pilot customer walkthrough]`** — re-check official Anthropic/OpenAI guides on submission day. Approval is each directory's decision (direct URL install remains live regardless).

## Gilsdorf Grades (Self-Assessment)

| Criterion | Grade | Evidence |
| --- | --- | --- |
| 4 distinct deliverables & PPP independence | 9.2/10 (A) | `distribution.md` separates plugin, Claude listing, ChatGPT app, and direct URL install |
| Free door, paid work | 9.2/10 (A) | `plugin-gate.test.ts` proves unpaid commands return `PAYMENT_REQUIRED` + external link |
| Privacy disclosures & synthetic test account | 9.2/10 (A) | Model providers explicitly named; reviewer demo is `comp-reviewer-demo` only |
| Live submission & walkthrough | Partial live (honest) | Live `v0.2.1` endpoint & screenshots ready; manual directory submission & pilot walkthrough `[PENDING]` |

## What I would do differently

- Walk through a real version bump (`0.1.0` → `0.1.1`) on staging *before* submitting to either directory so customers never hit an update error.

## Practice Questions

Practice: 11 of 11 (Domains 3 & 4 — 3.1 PPP Strategy, 4.1 Universal AI App, 4.11 Search/Skills/Distribution; Q10 order: `2` build the plugin → `3` walk a customer through setup and an update → `4` fix the errors the walk-through found → `1` submit listings where customers are)
Missed: none

## Reflection

- What I learned: Distributing through AI apps means preparing each deliverable separately—a plugin, each directory listing, and direct installation by URL—rather than reusing one package unchanged. Direct URL installs keep me independent of directory delays or changed marketplace terms (PPP), directory approval is outside my control so the submission itself is the milestone, privacy statements must name model providers as processors, and a plugin bundles skills, light commands, and the connector pointer while keeping rules and customer data on the server.
- What was hard, and how I got past it: Keeping all 4 distribution deliverables distinct and honest while live staging URLs, screenshots, and directory submissions are still pending—I built `venture/plugin/` (`v0.1.0`) as a free door with zero paid logic or secrets, separated `distribution.md`, `claude-directory/README.md`, and `chatgpt-apps/README.md`, drafted `customer-setup.md`, and passed 95/95 tests across 22 files offline while keeping live submissions marked `[PENDING]`.
- What I will learn next on my own: Running the live plugin install and update walkthrough on staging (fixing any errors before submitting), deploying a public HTTPS Streamable HTTP `/mcp` endpoint with real screenshots, verifying Claude Directory (`claude.ai/directory/manage`) and OpenAI Plugin ZIP requirements on the live portals, and walking a real pilot customer through org approval and updates.
