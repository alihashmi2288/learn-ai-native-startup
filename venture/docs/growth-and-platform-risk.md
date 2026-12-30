# Growth Loops & Platform Cut-Off Test — ScopeBrim (`venture/docs/growth-and-platform-risk.md`)

## Part 1 — Growth Loops & Network Effects (Honest Today)
- **Network effects today:** **`None yet.`** Most young vertical products have zero true cross-customer network effects — and ScopeBrim never pools one customer's records with another's.
- **Candidate Growth Loop #1 (Single-Company Compounding — NOT cross-company):** More proposals → more human corrections → better single-company memory & zero-model typed tools → faster/cheaper quotes for that agency. **Measure:** verified autonomy rate & QA minutes/job. **Value today:** `[PENDING — n = 0 live jobs]`.
- **Candidate Growth Loop #2 (Referral from `proposal.ready_for_signoff`):** Agency shares polished proposal with peer contractors / clients → referral asks after successful delivery. **Measure:** % of new paying customers referred. **Value today:** `0%` (`[PENDING]`).

## Part 2 — Platform Cut-Off Test (Directory & Model Provider)
1. **Can the product still run if Claude/ChatGPT Directory shuts us out tomorrow?**
   - **Yes.** Cloudflare Worker, Neon Postgres, DSoR, `Better Auth`, and **Direct URL Install** (`https://api.scopebrim.example/mcp`) are all owned by ScopeBrim.
2. **Can we legally reach our customers?**
   - **Yes** for direct/URL sign-ups (we own Better Auth identity + external billing relationship). Directory-only installs need email capture at sign-in.
3. **Revenue surviving at 30 / 90 days:** Pre-launch actual = `$0` (`n = 0`). Target design: `100%` of direct-billed accounts survive because billing runs outside AI hosts.
4. **First-week plan:** Switch messaging to Direct URL Install, notify owners via direct email, pause directory-dependent links.
5. **Rehearsal status:** **`[PENDING live staging cut-off rehearsal]`** (plus live second-model edge-case benchmark — today `EC-01`..`EC-20` run deterministically with `0` model dependency!).
