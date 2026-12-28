# Approved Parts Library & Fixed Data Queries — ScopeBrim (`venture/product/docs/parts.md`)

> **Honest note (`2026-12-29`):** ScopeBrim has `0` real pilot users today, so these 5 parts are derived from ScopeBrim's documented proposal workflow (Steps 17–23, 32, 37) and will be pruned or refined after the first live pilot logs arrive.

## The 5 Approved Parts (Standard MCP Apps `ui://scopebrim/dashboard.html`)

| Part ID | What It Shows | Allowed Fixed Data Queries (Server-Fetched Only) | Actions Allowed |
| --- | --- | --- | --- |
| `status_board` | Proposal lifecycle counts + active Step 23 Workflow task status | `proposal_status_summary`, `active_job_statuses` | View status only (links to `get_job_status`) |
| `comparison` | Side-by-side totals by currency / status for **signed-in company only** | `currency_quote_totals` | Read-only |
| `trend` | Monthly proposal volume & quoted total over time | `monthly_proposal_trend` | Read-only |
| `action_list` | Proposals awaiting review or missing exclusions | `proposals_awaiting_review` | **Link only** → opens Step 22 `ui://scopebrim/proposal-review.html` (no inline approve!) |
| `metric_card` | Single figure with source citation | `accepted_revenue_metric`, `proposal_status_summary` | Read-only |

## Hard Safety & Accessibility Rules
- **Layout only:** The model selects part IDs and order from the enum above — **never** SQL, **never** `company_id`, **never** raw numbers.
- **One company per call:** Even if a user belongs to two Better Auth organizations, `show_dashboard` renders **only** the signed-in `ctx.companyId`.
- **Accessibility:** Every part uses semantic landmarks/roles (`region`, `list`, `table`), `aria-label`, `aria-live="polite"` for status updates, visible keyboard focus (`:focus-visible`), and mobile-width CSS (`max-width: 100%`, responsive grid wrapping).
- **Fallback:** Every response includes a complete plain-text `textAnswer`.
