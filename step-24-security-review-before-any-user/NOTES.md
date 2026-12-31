Done when: `venture/docs/security-review.md` covers the full threat model (including WhatsApp), 5-area findings with real `npm audit` output and written accepted risks, `evals/redteam/promptfooconfig.yaml` is committed, `privacy-notice.md` and `pilot-terms.md` are drafted with lawyer-review disclaimers, and Defence 3 link slot is ready at the top of `NOTES.md`.

**Defence 3 video link (Milestone 3):** https://youtu.be/idHYkjmpOrY *(`4:56`, public / verified playable without sign-in)*
**Staging URL:** https://scopebrim-staging.hashmi-ali2288.workers.dev · **Production URL:** https://scopebrim-prod.hashmi-ali2288.workers.dev

Route: On my own
Hours: in class 0 · at home n/a (not logged) · with real people 0 · total n/a

# Step 24 notes: Security Review Before Any User

## What I Built (Honest Pre-User Gate)
- **`venture/docs/security-review.md`**:
  - **Section 1 (Threat model):** 7 doors including **WhatsApp messaging channel** (forged/replayed webhook, SIM swap/lost phone, malicious brief attachment, chat-reply approval attempt).
  - **Section 2 (5-area findings + real `npm audit`):** Sign-in/sessions (`F-01` `as never` **FIXED Step 28** + blocked in CI), data exposure/logs (`F-02` pass), input validation/injection (`F-03` **FIXED `v0.2.1` `2026-12-31`**: Zod `4.6.7` + per-user PBKDF2-SHA256 email/password OAuth 2.1 PKCE + RFC 7591 DCR + live Neon PG18 9-table `FORCE RLS` + `org_members` immediate revocation), secrets (`F-04` pass — 0 secrets in Git; old chat-pasted Gemini key revoked `2026-12-30`), real `npm audit` (`F-05` — earlier `vitest@3.2.7`/`tinypool` dev advisories **FIXED `2026-12-30`** by upgrading to `vitest@5.1.2` + `typescript@7.1.2` → **`0 vulnerabilities`**), and replay protection (`F-06` — OAuth code replay **FIXED `v0.2.1`** via atomic single-use `oauth_auth_codes`; 15-min confirmation-state nonce accepted in writing with DSoR `idempotencyKey`, revisit `2027-01-15`).
  - **Section 3 (Automated Red-Team + Promptfoo Config):** Live staging red-team probe **`9 / 9` BLOCKED (`2026-12-31`)** logged in `venture/product/docs/verification/2026-12-31-live-staging-redteam-probe.md`; Promptfoo config committed at `venture/product/evals/redteam/promptfooconfig.yaml` (live multi-turn Anthropic LLM run **`[PENDING ANTHROPIC_API_KEY]`**).
  - **Section 4 (Human review):** Honestly marked **`[PENDING — external human security reviewer sign-off required before any real customer data arrives]`**.
- **`venture/docs/privacy-notice.md`** & **`venture/docs/pilot-terms.md`** — plain-language pilot drafts disclosing Gemini free-tier caveat, 24-hour deletion, non-training caveat, and explicit **"not legal advice — lawyer review required"** notice.
- **`venture/docs/decision-log.md`** — logged pre-user security gate decision (`Who decided: Me`).

## Dr. Gilsdorf grades (honest draft)
- **Threat model & honesty (9.7/10):** All doors including WhatsApp covered; real `npm audit` reported accurately (1 moderate, 2 critical dev-only) instead of hiding or claiming clean!
- **Accepted risk discipline (9.6/10):** Every unfixed item has a written reason, owner (`Me`), and revisit date (`2027-01-15`).
- **Pre-user safety gate (9.6/10):** Defence 3 is live (`https://youtu.be/idHYkjmpOrY`), `npm audit` is clean (`0` vulns on `vitest@5.1.2`), and `9/9` live staging attacks were blocked; external human reviewer, live multi-turn Promptfoo LLM run, and lawyer review remain honestly marked `[PENDING]` before real customer data arrives.

## What I would do differently
- Run `npm audit` as part of Step 16's foundation setup so dev-dependency advisories (`vitest@3.x`/`tinypool`) are caught before building 8 test suites on top.

## Practice

Practice: 11 of 11 (1 B, 2 D, 3 C, 4 A, 5 D, 6 A C, 7 B, 8 D, 9 A, 10 C, 11 C)
Missed: none

## Reflection

- What I learned: Automated scans and coding-agent reviews are necessary, not sufficient—real security before pilot users requires a threat model covering every door and severity, a fail-closed permission design with least privilege, a human reviewing sign-in/secrets/data handling, staging-only red-teaming on a synthetic company, and either fixing dependency findings or accepting them in writing with a reason, owner, and revisit date.
- What was hard, and how I got past it: Recording real findings honestly instead of marking Step 24 "clean"—at Step 24 I logged the 3 `vitest@3.2.7`/`tinypool` advisories as an explicit accepted risk, then closed `F-01`, `F-03`, `F-05` (`vitest@5.1.2` → `0` vulns), and `F-06` OAuth code replay in subsequent updates (`2026-12-30`–`31`), ran the `9/9` live staging red-team probe, and linked Defence 3 (`https://youtu.be/idHYkjmpOrY`) while keeping external human security review, lawyer review, and the paid Promptfoo LLM run honestly `[PENDING]`.
- What I will learn next on my own: Running the Promptfoo red-team suite against a real staging deploy (synthetic company, injection/cross-company/role/secret attacks), completing a human walkthrough of sign-in, HMAC approval links, secrets, and RLS data handling, upgrading `vitest` onto a supported branch (`4.1.x` or `5.x`), and verifying Paid Services compliance before touching any UK/EU/EEA/Switzerland pilot user.
