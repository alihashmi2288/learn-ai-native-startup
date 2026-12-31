# Live Worker + Neon PG18 Concurrent Burst Run (`2026-12-31`)

> **Target:** Live `https://scopebrim-staging.hashmi-ali2288.workers.dev/api/v1/proposals` backed by dedicated Neon PostgreSQL 18 `staging` branch (`br-weathered-bar-bob845p2`) under `SET LOCAL ROLE scopebrim_app` (`NOBYPASSRLS`) + per-request `org_members` check.
> **Workload:** `30` simultaneous authenticated `GET /api/v1/proposals` requests with unique `x-correlation-id` headers (`sb-burst-20261231-00`..`29`) on synthetic sandbox tenant `org-scopebrim-sandbox`.

## Measured Live Results

| Metric | Measured Value |
| --- | --- |
| **Total concurrent HTTP requests** | `30` |
| **HTTP `200 OK` responses** | **`30 / 30` (`0` errors, `0` timeouts)** |
| **Total wall time** | `1,372 ms` |
| **p50 latency (edge → Neon PG18 → edge)** | `922 ms` |
| **p95 latency** | `1,335 ms` |
| **Max latency** | `1,335 ms` |

## What This Measures (and Does Not Measure)
- **Measures:** Real Cloudflare Worker edge execution + Web Crypto HMAC-SHA256 verification + live Neon Serverless HTTP SQL (`org_members` revocation check + forced-RLS `proposals` read) under 30× simultaneous requests.
- **Does not replace:** Paid-tier LLM generation burst latency or sustained multi-hour production traffic (`200`-tx direct Neon pooled SQL load already logged in `2026-12-30-neon-live.md`).
