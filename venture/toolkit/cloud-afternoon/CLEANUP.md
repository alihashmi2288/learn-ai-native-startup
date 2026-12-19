# CLEANUP: `scopepilot-toolkit` (Step 5)

Track every cloud resource created during Step 5 and confirm deletion after capturing `cloud.png`.

| Resource | Where | Name / Details | How to Delete | Status |
| --- | --- | --- | --- | --- |
| Cloudflare Worker | Cloudflare dashboard / `cf` | `scopepilot-toolkit` | Workers & Pages → `scopepilot-toolkit` → Settings → Delete | Pending live deploy / cleanup |
| Durable Object namespace | Cloudflare (bound to Worker) | `CompanyCounter` (SQLite) | Deleted automatically with `scopepilot-toolkit` Worker | Pending live deploy / cleanup |
| Worker secret | Cloudflare Worker | `DATABASE_URL` | Deleted automatically with Worker (or remove in Worker Settings → Variables & Secrets) | Pending live deploy / cleanup |
| Neon project / table | Neon dashboard | `scopepilot-toolkit` (`notes` table + `scopepilot_app` role) | Neon Console → Project Settings → Delete project | Pending live deploy / cleanup |
| Billing alert | Cloudflare dashboard | `billing_usage_alert` | **KEEP** — do NOT delete your billing notification! | Keep enabled |

## Verification Rule
- Never delete your Cloudflare billing notification.
- After deleting the Worker and Neon project, confirm neither appears in its dashboard and update the `Status` column above to `Deleted on YYYY-MM-DD`.
