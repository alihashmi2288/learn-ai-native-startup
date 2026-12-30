# Review Screens & Text Fallback (`venture/docs/product/review-screens.md`)

ScopeBrim uses **standard MCP Apps APIs only** so screens work across compatible hosts and fall back cleanly everywhere else.

- **Proposal Review Screen (`ui://scopebrim/proposal-review.html`):** Built in `venture/product/src/screens/review-app.ts` (`32 KB` payload cap, light/dark theme support, XSS-escaped plain-text fields). Submits decisions strictly through the server-checked hidden tool `submit_proposal_review` (re-checks organization + `proposal:approve` role).
- **Dashboard (`ui://scopebrim/dashboard.html`):** Built in `venture/product/src/dashboard/generative-ui.ts` using **5 approved parts** and **6 fixed server queries** — never raw model-generated HTML or inline approve buttons. `action_list` links straight back to the proposal review screen.
- **Text-Only Fallback:** On hosts without screen rendering, ScopeBrim returns a complete text summary (`formatReviewTextAnswer()`) plus your signed 7-day approval link so zero functionality is lost.
- **Irreversible Confirmations:** High-impact actions use HMAC-sealed `requestState` bound to company, user, tool, arguments, and expiry (with a two-call fallback where forms aren't supported).
