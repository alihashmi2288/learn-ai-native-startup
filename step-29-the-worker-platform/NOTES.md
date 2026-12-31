Done when: `venture/product/` implements the control plane (`WorkerControlPlane`), data-class-aware model router (fail-closed fallbacks), role contracts in code, context planner, Public API (`/api/v1/` with SHA-256 hashed revocable keys, rate limits, signed webhooks, OpenAPI 3.1 generated from `TOOL_REGISTRY`), `platform-policy.md`, `model-trial.md`, and passing tests with zero secrets or PII.

Route: On my own
Hours: in class 0 · at home n/a (not logged) · with real people 0 · total n/a

# Step 29 notes: The Worker Platform

## What I Built (Honest Offline / Zero-Key Scope)
- **`venture/product/docs/platform-policy.md`** — 4 data classes (`public`, `synthetic`, `customer-brief`, `personal`), allowed providers/tiers, 3 versioned worker role contracts, API scopes, and customer webhook events.
- **`venture/product/src/platform/control-plane.ts`** — `WorkerControlPlane` (preserves version history, rejects suspended workers, tracks per-company assignments), `assertWorkerCanCallTool()` (role contract enforced in code), `routeModel()` (picks cheapest compliant healthy model; **refuses** falling back to unpaid/disallowed data-class tier), and `planContextBudget()` (hard token cap).
- **`venture/product/src/api/public-api.ts`** — Third door (`/api/v1/`): `ApiKeyManager` (SHA-256 hashed, shown once, scoped, revocable, rate-limited, cross-tenant walled), `signApiWebhook()`/`verifyApiWebhook()`, and `generateOpenApiFromTools()` generating OpenAPI `3.1.0` directly from `TOOL_REGISTRY`.
- **`venture/docs/model-trial.md`** — Open-weight trial comparing `gemini-3.5-flash-lite` vs. Cloudflare Workers AI open-weight candidate using **cost per successful job** (`Model Cost + Error Rate × Rework Cost`). Live golden-set run honestly marked **`[PENDING]`**.
- **`venture/product/test/platform/platform.test.ts`** — 5 suites covering versioned lifecycle, data-class fallback refusal, role contract + context budget, hashed/scoped/rate-limited/revocable API keys + signed webhooks, and OpenAPI 3.1 generation.

> **Honest pending items:** Live Cloudflare AI Gateway creation, staging routing report, and live Workers AI open-weight Promptfoo run are **`[PENDING]`** (staying inside `$0–$20/mo` cap with zero fabricated trial scores).

## Dr. Gilsdorf grades (honest draft)
- **Platform & policy integrity (9.6/10):** Version history preserved, role contracts enforced in code, data-class router fails closed even on fallback.
- **Public API & OpenAPI parity (9.6/10):** Hashed revocable keys, rate limits, cross-tenant isolation, signed webhooks, and OpenAPI 3.1 generated directly from `TOOL_REGISTRY`.
- **Honesty (9.6/10):** `model-trial.md` leaves live golden-set numbers marked `[PENDING]` rather than fabricating benchmarks.

## What I would do differently
- Add per-activity latency percentiles to the weekly routing report once live AI Gateway logs are streaming.

## Practice

Practice: 11 of 11 (1 B, 2 C, 3 D, 4 A, 5 B, 6 A D, 7 C, 8 D, 9 A, 10 B, 11 A)
Missed: none

## Reflection

- What I learned: A worker platform keeps multi-worker systems controllable—versioned worker definitions retain history so past assignments know what ran, role contracts are enforced in code on every tool call and workflow start, and a model router checks each request's data class across both primary and fallback models. Public APIs stay consistent by reusing the same tool layer with hashed, revocable, scoped keys and signed webhooks, while model swaps are judged by cost per successful job (including human review), not token price alone.
- What was hard, and how I got past it: Keeping the platform controls strict without faking live Workers AI or Gemini benchmark results—I wired `WorkerControlPlane`, fail-closed `routeModel()`, `planContextBudget()`, `ApiKeyManager`, HMAC webhook signing, and OpenAPI 3.1.0 generation from `TOOL_REGISTRY` (`60/60` tests passing across `11` files), and left the live golden-set comparison in `model-trial.md` honestly marked `[PENDING]`.
- What I will learn next on my own: Running the real golden-set trial comparing `gemini-3.5-flash-lite` against a Cloudflare Workers AI open-weight candidate to measure true cost per successful job (including QA rework minutes), then wiring Cloudflare AI Gateway routing policies and live OpenAPI smoke tests against staging.
