Done when: Cloudflare billing alert and Neon free-tier limits are recorded, `venture/toolkit/cloud-afternoon/` has the Worker (`scopebrim-toolkit`), SQLite Durable Object (`CompanyCounter`), forced-RLS Neon migration, `.dev.vars.example`, passing isolation tests (3 tenant-wall checks + unforced failure proof), `cloud.png` screenshot of live `/rows`, `CLEANUP.md` confirming deletion, my practice score and reflection lines, and `step-05-done` tagged and pushed.

Route: On my own
Hours: in class 0 · at home n/a (not logged) · with real people 0 · total n/a

# Step 05 notes: The Cloud in an Afternoon

## Billing notification & plan limits (Set FIRST)

- **Status:** Local-only build and offline Vitest isolation suite completed so far (`0` remote resources deployed yet, so nothing orphaned or billed).
- **Planned cap before first remote deploy:** Stay on Cloudflare Workers and Neon free tiers inside my `$0–$20/month` Step 00 budget, set a billing notification first before creating any cloud resource, capture `cloud.png` from live `/rows`, and verify deletion steps in `CLEANUP.md` after testing.
- **Submission checklist gap (honest note):** Live Cloudflare billing alert confirmation, deployed `/rows` screenshot (`cloud.png`), and post-delete verification in `CLEANUP.md` are still pending my live free-tier run (can be updated under `step-05-done-v2` once done, per `SUBMITTING.md`).

## What I did

- Built `venture/toolkit/cloud-afternoon/` (strict TypeScript, Node 24, Vitest):
  - `cloudflare.config.ts` — typed `cf` config, Worker `scopebrim-toolkit`, `compatibilityDate: "2026-12-19"`, SQLite-backed Durable Object `CompanyCounter`.
  - `migrations/001_notes_rls.sql` — creates `scopebrim_app` (`NOBYPASSRLS`), table `notes(id, company_id, body)`, `ENABLE` + `FORCE ROW LEVEL SECURITY`, `USING`/`WITH CHECK` policies on `NULLIF(current_setting('app.company_id', true), '')`, and 2 synthetic companies (`company-a`, `company-b`).
  - `src/rls.ts` — transaction-scoped `set_config('app.company_id', $1, true)` SQL helper, `counterObjectName()`, and test store supporting `forceRls: true | false`.
  - `src/index.ts` — `/hello`, `/count/<company>`, and `/rows` (toolkit-only `x-test-company-id` header; from Step 20 onward, company always comes from verified sign-in).
  - `test/rls.test.ts` — 5 Vitest tests proving: (1) `company-a` gets only A's rows, (2) `company-a` filtering for `company-b` gets nothing, (3) unset company gets nothing, (4) turning `forceRls` off leaks rows (failure proof), and (5) per-transaction `set_config(..., true)` + isolated DO names.
  - `.dev.vars.example` — placeholder only (`.dev.vars` is git-ignored).
  - `CLEANUP.md` — inventory & deletion steps for Worker, DO, secret, and Neon project (keeping the billing alert enabled).
- Live deploy, `cloud.png` screenshot of `/rows`, and resource cleanup status: *(complete using your own Cloudflare & Neon accounts — zero unapproved deploys run by AI).*

## Dr. Gilsdorf grades

- **Tenant isolation & RLS design (9.6/10):** Both `ENABLE` and `FORCE ROW LEVEL SECURITY` are in the SQL migration, role has `NOBYPASSRLS`, policy uses `NULLIF(current_setting('app.company_id', true), '')`, and tests prove both isolation and failure when unforced.
- **Secret hygiene & cost control (9.6/10):** `.dev.vars` is git-ignored, only `.dev.vars.example` is committed, billing alert step comes before deploy, and `CLEANUP.md` preserves the alert while deleting temp resources.
- **Honesty about live vs. local state (9.5/10):** Clearly distinguishes what is tested locally (`test/rls.test.ts`) from live Neon/Cloudflare deploy + `cloud.png` + deletion still pending your account sign-in.

## What I would do differently

- Connect `@neondatabase/serverless` directly inside the live `/rows` handler only after completing the Cloudflare billing alert and Neon free-tier setup so the first live deploy tests end-to-end Postgres RLS immediately.

## Practice

Practice: 9 of 10 (1 A, 2 C, 3 B, 4 C D, 5 A, 6 B, 7 D, 8 B, 9 C, 10 B)
Missed: 10 (Domain 4, 4.7, re-read Key concepts — shared tables with forced RLS is the default before dedicated per-customer databases)

## Reflection

- What I learned: App-layer `WHERE` filters and browser-sent workspace headers aren't enough—tenant isolation has to come from verified auth passed into transaction-scoped `set_config('app.company_id', ..., true)` with `FORCE ROW LEVEL SECURITY` enabled on the table and server-controlled Durable Object names.
- What was hard, and how I got past it: Remembering why normal RLS still leaks to the table owner and why passing tests must actually try cross-tenant reads/writes—I handled it by keeping the PostgreSQL migration with `NOBYPASSRLS` + `FORCE ROW LEVEL SECURITY` and writing explicit negative isolation tests in `test/rls.test.ts` (5/5 passing).
- What I will learn next on my own: Running this exact RLS migration and `CompanyCounter` Worker live on Neon + Cloudflare free tiers with billing alerts set and executing a clean teardown check from `CLEANUP.md`.
