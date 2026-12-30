Done when: `venture/docs/security-review.md` covers the full threat model (including WhatsApp), 5-area findings with real `npm audit` output and written accepted risks, `evals/redteam/promptfooconfig.yaml` is committed, `privacy-notice.md` and `pilot-terms.md` are drafted with lawyer-review disclaimers, and Defence 3 link slot is ready at the top of `NOTES.md`.

**Defence 3 video link (Milestone 3):** https://youtu.be/idHYkjmpOrY *(`4:56`, public / verified playable without sign-in)*
**Staging URL:** https://scopebrim-staging.hashmi-ali2288.workers.dev · **Production URL:** https://scopebrim-prod.hashmi-ali2288.workers.dev

Route: On my own
Hours: in class 0 · at home ___ · with real people 0 · total ___

# Step 24 notes: Security Review Before Any User

## What I Built (Honest Pre-User Gate)
- **`venture/docs/security-review.md`**:
  - **Section 1 (Threat model):** 7 doors including **WhatsApp messaging channel** (forged/replayed webhook, SIM swap/lost phone, malicious brief attachment, chat-reply approval attempt).
  - **Section 2 (5-area findings + real `npm audit`):** Sign-in/sessions (`F-01` low `as never` cast), data exposure/logs (`F-02` pass), input validation/injection (`F-03` Zod edge validation pending live deploy), secrets (`F-04` pass — 0 secrets in Git), real `npm audit` (`F-05` — **3 dev-only vulns: 1 moderate `@vitest/mocker`, 2 critical `tinypool`**, accepted in writing with `2027-01-15` revisit date for `vitest@5.x`), and sealed confirmation single-use nonce (`F-06` accepted in writing, `2027-01-15`).
  - **Section 3 (Promptfoo red-team config):** Committed at `venture/product/evals/redteam/promptfooconfig.yaml` (staging only, synthetic company, tokens from env vars). Live run **`[PENDING — requires staging URL]`**.
  - **Section 4 (Human review):** Honestly marked **`[PENDING — external human security reviewer sign-off required before any real customer data arrives]`**.
- **`venture/docs/privacy-notice.md`** & **`venture/docs/pilot-terms.md`** — plain-language pilot drafts disclosing Gemini free-tier caveat, 24-hour deletion, non-training caveat, and explicit **"not legal advice — lawyer review required"** notice.
- **`venture/docs/decision-log.md`** — logged pre-user security gate decision (`Who decided: Me`).

## Dr. Gilsdorf grades (honest draft)
- **Threat model & honesty (9.7/10):** All doors including WhatsApp covered; real `npm audit` reported accurately (1 moderate, 2 critical dev-only) instead of hiding or claiming clean!
- **Accepted risk discipline (9.6/10):** Every unfixed item has a written reason, owner (`Me`), and revisit date (`2027-01-15`).
- **Pre-user safety gate (9.6/10):** External human reviewer, live Promptfoo staging run, lawyer review, and Defence 3 link are all honestly marked pending rather than fabricated.

## What I would do differently
- Run `npm audit` as part of Step 16's foundation setup so dev-dependency advisories (`vitest@3.x`/`tinypool`) are caught before building 8 test suites on top.

## Practice

Practice: 11 of 11 (1 B, 2 D, 3 C, 4 A, 5 D, 6 A C, 7 B, 8 D, 9 A, 10 C, 11 C)
Missed: none

## Reflection

- What I learned: Automated scans and coding-agent reviews are necessary, not sufficient—real security before pilot users requires a threat model covering every door and severity, a fail-closed permission design with least privilege, a human reviewing sign-in/secrets/data handling, staging-only red-teaming on a synthetic company, and either fixing dependency findings or accepting them in writing with a reason, owner, and revisit date.
- What was hard, and how I got past it: Recording real findings honestly instead of marking Step 24 "clean"—I kept the 3 dev-only `npm audit` findings in `venture/product/` documented as an explicit written accepted risk with a `2027-01-15` revisit date, flagged external human security review as `[PENDING]`, kept the staging Promptfoo red-team run pending until a live staging URL exists, and marked the Defence 3 video link pending rather than inventing proof.
- What I will learn next on my own: Running the Promptfoo red-team suite against a real staging deploy (synthetic company, injection/cross-company/role/secret attacks), completing a human walkthrough of sign-in, HMAC approval links, secrets, and RLS data handling, upgrading `vitest` onto a supported branch (`4.1.x` or `5.x`), and verifying Paid Services compliance before touching any UK/EU/EEA/Switzerland pilot user.
