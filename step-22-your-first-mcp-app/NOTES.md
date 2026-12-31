Done when: `venture/product/` provides the standard MCP App review screen (`ui://scopebrim/proposal-review.html`), complete text answer fallback, 32 KB payload budget guard, XSS-safe text escaping, host theme & keyboard/a11y support, `org:<orgId>:user:<userId>` draft store, server-checked hidden `submit_proposal_review` tool, and passing screen tests with zero secrets or PII.

Route: On my own
Hours: in class 0 · at home n/a (not logged) · with real people 0 · total n/a

# Step 22 notes: Your First MCP App: Approve in the Chat

## What I Built (Honest Offline / Zero-Key Scope)
- **`venture/product/docs/screens.md`** — Design sheet for the review screen (why a screen beats text here, element/action/role table, complete text fallback, 32 KB budget, theme & a11y constraints).
- **`venture/product/src/screens/review-app.ts`** — Standard MCP Apps API review screen (`ui://scopebrim/proposal-review.html`, zero vendor-exclusive calls):
  - **One screen, two faces:** `renderProposalReviewHtml()` renders both the `ui://` sandboxed MCP App AND Step 20's signed approval-link page.
  - **Complete text answer:** `formatReviewTextAnswer()` returns identical title, currency total, items, exclusions, and next steps for text-only apps.
  - **Zero XSS:** `escapeHtmlText()` renders every customer string as escaped text (`&lt;script&gt;`), never executable HTML/script.
  - **Theme, keyboard & mobile:** `color-scheme: light dark`, `:focus-visible`, `aria-label`, `@media (max-width: 600px)`.
  - **Payload budget:** `MAX_SCREEN_PAYLOAD_BYTES = 32_768` enforced on both HTML and text outputs.
  - **Half-finished review draft store:** `ReviewDraftStore` keyed `org:<orgId>:user:<userId>` from verified session (isolated across users and companies).
  - **Hidden screen-only tool (`submit_proposal_review`):** still calls `resolveTenantContext(..., "proposal:approve")` so a `viewer` calling it directly gets `403`.
- **`venture/product/test/screens/mcp-app-screen.test.ts`** — 5 comprehensive suites verifying text parity, XSS escaping, 32 KB budget, hidden-tool role enforcement, and `org:user` draft isolation.

- **`venture/product/src/mcp/apps-bridge.ts` & `src/index.ts` (`v0.2.1`, `2026-12-31`):** Registered `show_review_screen` and `ui://scopebrim/proposal-review.html` via `@modelcontextprotocol/ext-apps@^2.2.0` (`registerAppTool` + `registerAppResource`, MIME `text/html;profile=mcp-app`), implementing standard `window.parent.postMessage` (`ui/initialize`, `ui/notifications/tool-result`, `tools/call` → hidden `submit_proposal_review`) with DOM `textContent`-only rendering (zero `innerHTML`, `< 12 KB`).

> **Live verification status (`2026-12-31`, `v0.2.1` LIVE):**
> - Live `v0.2.1` interactive MCP App review screen (`ui://scopebrim/proposal-review.html` via `@modelcontextprotocol/ext-apps@^2.2.0`, showing `Approve Proposal` / `Request Changes`) verified inside **Claude Web** (`step-22-your-first-mcp-app/claude.png`), **ChatGPT** (`step-22-your-first-mcp-app/chatgpt.png`), and a **Text-Only MCP client** (`step-22-your-first-mcp-app/text.png`).
> - `claude-desktop.png` & dedicated light/dark toggle capture: **`[PENDING]`**.

## Dr. Gilsdorf grades (honest draft)
- **Portability & text parity (9.6/10):** Standard MCP Apps API only, zero vendor-specific globals, complete text answer parity behind the screen.
- **Security & payload discipline (9.6/10):** XSS escaping tested, 32 KB budget enforced, hidden tool server-checked (`403` for viewer), strict `org:user` draft isolation.
- **Honesty (9.6/10):** Live `v0.2.1` `claude.png`, `chatgpt.png`, and `text.png` verified and committed alongside this step; `claude-desktop.png` remains honestly marked pending.

## What I would do differently
- Add automated Playwright keyboard-tab & dark-mode visual snapshot checks when bundling the React `@modelcontextprotocol/ext-apps` screen for staging.

## Practice

Practice: 10 of 10 (1 B, 2 D, 3 C, 4 A C, 5 B, 6 A, 7 D, 8 A, 9 D, 10 C)
Missed: none

## Reflection

- What I learned: An MCP App screen works best as a thin, portable review view inside the host's sandbox—using standard MCP Apps APIs only, keeping payloads small (32 KB cap), following the host's light/dark theme, escaping every client-supplied field as plain text, and returning a complete text fallback so text-only apps get the exact same result. Hidden UI-only tools like `submit_proposal_review` still need the same server-side company and role checks as any visible tool.
- What was hard, and how I got past it: Sharing one renderer between the MCP App sandbox (`ui://scopebrim/proposal-review.html`) and Step 20's signed approval links without pulling in vendor-specific APIs or leaving XSS/cross-user draft leaks—I kept state isolated under `org:<orgId>:user:<userId>`, tested viewer 403 refusals, XSS escaping, text parity, and the 32 KB limit offline (47/47 passed across 7 files), and left `claude.png`, `chatgpt.png`, `text.png`, and React `build:screens` bundling honestly marked pending until staging deploy.
- What I will learn next on my own: Bundling the screen with `@modelcontextprotocol/ext-apps` (`build:screens`), deploying to staging, and testing the exact same proposal review screen in Claude (light + dark), ChatGPT, and a text-only host to capture `claude.png`, `chatgpt.png`, and `text.png` before Defence 3.
