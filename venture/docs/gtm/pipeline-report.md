# Weekly Pipeline Report — ScopeBrim (`venture/docs/gtm/pipeline-report.md`)

> **Schedule:** Monday `08:30 UTC` (`13:30 PKT`) via Cloudflare Cron target calling `venture/product/reports/pipeline-report.ts` (`formatWeeklyPipelineMarkdown()`).
> **Honest status (`2026-12-30`):** Pre-launch (`0` live sends, `0` deals, `0` paying customers). Zero fabricated pipeline counts or fake CAC numbers!

## Current Snapshot (`2026-12-30` — Live Output Format)

- **Total tracked deals:** `0`

### Deals by Segment & Stage
| Segment | `first_contact` | `replied` | `demo_sandbox` | `pilot_negotiation` | `pilot_active` | `closed_won` | `closed_lost` | `opted_out` |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `agency_2_10` | `0` | `0` | `0` | `0` | `0` | `0` | `0` | `0` |
| `solo_web_dev` | `0` | `0` | `0` | `0` | `0` | `0` | `0` | `0` |
| `midsize_agency_15_40` | `0` | `0` | `0` | `0` | `0` | `0` | `0` | `0` |

### CAC by Channel vs. Step 41 Baseline
| Channel | Total Cost (USD) | Won | CAC (USD) | Baseline Gate |
| --- | --- | --- | --- | --- |
| `step41_direct_outbound` | `$0.00` | `0` | `INSUFFICIENT_DATA` | `INSUFFICIENT_DATA` |

> **Expansion rule:** Lower CAC is better. Any new channel whose measured CAC is higher than Step 41's measured baseline is marked **`BLOCKED_WORSE_THAN_BASELINE`** and receives **no more time or spend** until it beats the baseline.
> **Synthetic filtering:** `pipeline-report.ts` excludes `org-scopebrim-sandbox`, `comp-reviewer-demo`, and any `isSynthetic: true` row so live pipeline counts stay clean.
> **Founder time rate:** Uses Step 41's editable **`$15/hr`** placeholder (reconcile with Step 36's `$24/hr` QA assumption before live CAC reporting).
