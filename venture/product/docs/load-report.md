# 10× Pilot Load Test Report — ScopeBrim (`venture/product/docs/load-report.md`)

> **Honest scope:** Executed **offline** against ScopeBrim's local pipeline (`test/load/load-10x.test.ts`) inside `$0–$20/mo` cap (`$0.00` model spend). Live staging Workers + Neon burst test remains **`[PENDING LIVE STAGING DEPLOY]`**.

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

## Projected First Bottleneck on Live Deploy (To Test First on Staging)
- **Projected bottleneck (not yet measured on live staging):** **Neon Postgres connection limits** under 200 simultaneous Workflow starts.
- **Planned fix:** Place Cloudflare Hyperdrive / Neon pooled connection string (`-pooler`) in front of `scopebrim_app` and cap concurrent Workflow steps inside `WorkerCoordinatorDO` before scaling past 5× pilot volume.
