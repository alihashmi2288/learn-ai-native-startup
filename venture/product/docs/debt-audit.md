# Technical Debt Audit — ScopeBrim (`venture/product/docs/debt-audit.md`)

> Senior-engineer audit at **10× load** (moving from 2 pilot companies to 20–50 companies). Based strictly on actual files in `venture/product/`.

| ID | Category | File & Evidence | What Happens at 10× Load |
| --- | --- | --- | --- |
| **D-01** | Type safety / brittle auth return | `src/channels/whatsapp.ts:94` returns `{ status: "DENIED", reason: "INVALID_SIGNATURE", reply: "" } as never` | Masks return-shape mismatches in TypeScript; future webhook callers may skip checking `reason` or assume a non-empty `reply`. |
| **D-02** | Replay window (confirmations) | `src/mcp/long-work.ts` — sealed `requestState` expires after 15 min, no single-use consumed nonce store yet | At higher volume, an intercepted valid token could be replayed inside the 15-min window (DSoR `idempotencyKey` blocks duplicate writes, but nonce consumption should live in DB). |
| **D-03** | Dev dependencies (`npm audit`) | `venture/product/package.json` (`vitest@3.2.7` → `@vitest/mocker <=4.1.11`, `tinypool <=2.1.1`) | Known dev-only advisories (1 moderate, 2 critical); not bundled in runtime, but blocks clean CI audit hygiene. |
| **D-04** | Edge validation & live migrations | `src/tools/registry.ts` & `src/dsor/adapters/native-neon.ts` — JSON schema docs exist, Zod 4 HTTP edge parser & live migration runner pending | Malformed external HTTP requests at 10× traffic need strict runtime Zod parsing before touching DSoR or Workers. |
| **D-05** | In-memory adapters in `src/` | `src/dsor/adapters/fake.ts`, `src/auth/tenant.ts` (`InMemoryOrgStore`), `src/ssor/case-file.ts` | Single-isolate memory cannot share state across Cloudflare Workers in production; meant strictly for offline zero-key tests. |
| **D-06** | Missing automated CI gate | Repo had no `.github/workflows/` CI workflow running `typecheck` + `test` on push/PR | Shortcuts or broken cross-tenant tests could merge silently to `main`. |
| **D-07** | Unenforced `no as never` rule | `venture/product/CLAUDE.md` did not yet state the ban on unsafe `as never` casts in auth/webhook handlers | Future AI sessions could repeat the `whatsapp.ts` shortcut. |
