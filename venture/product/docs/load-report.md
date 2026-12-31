# 10× Pilot Load Test Report — ScopeBrim (`venture/product/docs/load-report.md`)

> **Honest scope:** Includes the offline in-memory 10× simulation (`test/load/load-10x.test.ts`, `$0.00`), the **live Neon PostgreSQL 18 200-tx pooled run (`2026-12-30`, `docs/load-runs/2026-12-30-neon-live.md`)**, AND the **live Cloudflare Worker + Neon PG18 30-request concurrent HTTP burst (`2026-12-31`, `docs/load-runs/2026-12-31-live-worker-burst.md`)**. Paid-tier LLM generation burst remains `[PENDING paid-tier budget]`.

## Volume & Burst Scenario
- **Pilot baseline:** `2` companies × `10` proposals/month = `20` jobs/month.
- **10× burst test:** `20` synthetic companies × `10` concurrent proposals = **`200` jobs** launched simultaneously.
- **Model cost of offline run:** **`$0.00`** (deterministic quote math + offline F4 test embedder + OTel tracing).

## Results (Offline 10× Run)
| Component | Result | Notes |
| --- | --- | --- |
| Deterministic Quote Math (`calculateDeterministicQuote`) | **PASS (`200/200`)** | Exact minor-unit output (`330000` USD cents) |
| Cross-Tenant `pgvector` Search Wall | **PASS (`0` leaks)** | Every company abstained when querying another company's secret marker |
| OTel Correlation Tracing (`CorrelationTracer`) | **PASS (`400` spans)** | Linked `mcp_server` → `workflow` spans by `correlationId`; `rawBrief` canary stripped |
| Runtime | **PASS (`203ms` total — local in-memory simulation only)** | Measured offline Vitest run (`test/load/load-10x.test.ts`, 200 concurrent jobs); **NOT** live Neon/Cloudflare/Gemini throughput |

## Live Neon PostgreSQL 18 10× Run (`2026-12-30` — Raw File Committed)
- **Raw output file:** `venture/product/docs/load-runs/2026-12-30-neon-live.md` (run via `test/load/neon-live-load.ts`)
- **Target:** Live Neon PostgreSQL 18 (pooled `-pooler`, `max: 10`) through **`SET LOCAL ROLE scopebrim_app` (`NOBYPASSRLS`) + `FORCE ROW LEVEL SECURITY`**
- **Result:** **`200/200` live DB transactions (`20` companies × `10` jobs), `29,390 ms` total (`6.8` tx/s), p50 `15,907 ms`, p95 `28,041 ms`, `0` errors, `0` cross-tenant leaks.**
- **Bottleneck confirmed:** Queuing behind the 10-connection pool + cross-region RTT (`PKT → us-east-2`) confirms our prediction — pin production Neon region closer to buyers (`eu-central-1`) + Cloudflare Hyperdrive + `WorkerCoordinatorDO` concurrency caps before scaling past 5× pilot volume.

## Live Cloudflare Worker + Neon PG18 30-Request Concurrent Burst (`2026-12-31`)
- **Raw output file:** [`docs/load-runs/2026-12-31-live-worker-burst.md`](load-runs/2026-12-31-live-worker-burst.md)
- **Target:** Live `https://scopebrim-staging.hashmi-ali2288.workers.dev/api/v1/proposals` backed by dedicated Neon PG18 `staging` branch (`br-weathered-bar-bob845p2`)
- **Result:** **`30 / 30` HTTP `200 OK` (`0` errors)** in **`1,372 ms` wall time** (`p50 = 922 ms`, `p95 = 1,335 ms`, `max = 1,335 ms`) with `x-correlation-id` tracing and live per-request `org_members` + forced-RLS checks.
