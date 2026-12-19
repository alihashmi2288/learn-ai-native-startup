# ScopeBrim Review Screen (`venture/product/docs/screens.md`)

> One screen, two faces: rendered inside Claude/ChatGPT via **`ui://scopebrim/proposal-review.html`** (standard MCP Apps API only — zero client-specific calls) **and** behind Step 20's signed approval links.

## 1. Why a Screen Beats Text Here
Approving a technical proposal means scanning 5–15 scope items, risk flags, exclusions, and exact single-currency totals at once. In text that is slow and error-prone; on a small sandboxed screen it takes one glance and one click.

## 2. What the Reviewer Sees & Actions

| Element | Action / Tool Called | Role Needed | Notes |
| --- | --- | --- | --- |
| Proposal title, single currency & exact minor-unit total | Read-only display (`get_proposal`) | `viewer` | Rendered as escaped text — never HTML/script |
| Scope items & risk flags (with KSoR citation or `draft` label) | Accept / Correct toggle (saved in `org:<orgId>:user:<userId>` draft DO) | `reviewer` / `owner` | Half-finished review survives closing chat |
| Explicit exclusions list | Read-only display | `viewer` | Prevents accidental unbilled scope |
| **Approve / Request Changes** button | Calls hidden screen-only tool `submit_proposal_review` | `reviewer` / `owner` | Hidden from model, **still** checked via `resolveTenantContext()` on server |

## 3. Complete Text Answer Behind the Screen
Every call returns `formatReviewTextAnswer(payload)` with the exact same title, exact currency total, every scope item + risk note, exclusions list, and plain-text next steps so text-only AI apps get the complete review.

## 4. Non-Negotiable Constraints
- **Payload budget:** `MAX_SCREEN_PAYLOAD_BYTES = 32_768` (32 KB max per render; fetch details on demand).
- **Theme & accessibility:** CSS `color-scheme: light dark` with semantic tokens, `:focus-visible` outlines, `aria-label` controls, keyboard operable, responsive phone-width layout (`@media (max-width: 600px)`).
- **Zero XSS:** Every customer string passes through `escapeHtmlText()`.
