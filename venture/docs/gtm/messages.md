# Audience Messages — ScopeBrim (`venture/docs/gtm/messages.md`)

> Every unproved claim or missing buyer quote is explicitly flagged **`[UNPROVED]`** or **`[PENDING REAL INTERVIEW QUOTE]`** — zero invented testimonials or fake percentages!
> All drafts follow `venture/docs/gtm/brand-voice.md`.

## Segment 1: `agency_2_10` (Primary Beachhead — 2–10 Person Agencies)

| Audience | Problem in Their Words | Result We Deliver | Proof (or Flag) | Next Step |
| --- | --- | --- | --- | --- |
| **Buyer (Agency Founder)** | `[PENDING REAL INTERVIEW QUOTE]` — hypothesis: quoting takes 2–6 unbilled hours and missed exclusions erode margin | Brief → deterministic, single-currency proposal package with explicit exclusions and human sign-off before send; unlimited team reviewers (`$89/mo` incl. 30 accepted) | `[UNPROVED]` — 0 live agencies yet; offline `EC-01`..`EC-20` + exact minor-unit math verified (`118/118` tests) | Try the nightly-reset sandbox (`org-scopebrim-sandbox`) with synthetic briefs |
| **User (Estimator / Reviewer)** | `[PENDING REAL INTERVIEW QUOTE]` — hypothesis: rewriting scope gaps & fixing math across Docs/chat | Interactive review screen (`ui://scopebrim/proposal-review.html`) or full text fallback + approved-only risk checks (`draft` rules blocked) | `[UNPROVED]` — pending pilot QA minute timings | Review 1 synthetic brief in the 5-minute demo script (`demo.md`) |
| **Partner (MCP / Tool Ecosystem)** | Small agencies already live inside Claude or ChatGPT and resist switching to another portal | Direct `/mcp` connector + `v0.1.0` plugin (`venture/plugin/`) sharing one tool registry and server-checked roles | `[PENDING live directory listing]` — local plugin & protocol gates passing | Test direct URL install on staging (`[PENDING live URL]`) |
| **Investor / Advisor** | Agencies lose margin to manual scoping while pure-prompt wrappers leak errors & blow token bills | Lean SaaS (`$0.02` modeled self-serve direct cost/job), forced RLS tenant walls, PPP direct URL independence, zero fabricated traction | Honest pre-launch stage (`0` paying firms; `118/118` offline tests; `HOLD` gates documented) | Watch Defence 6 walkthrough & check `decision-log.md` after first 2 signed pilots |

## Segment 2: `solo_web_dev` (Queued — Solo Web Developers)

| Audience | Problem in Their Words | Result We Deliver | Proof (or Flag) | Next Step |
| --- | --- | --- | --- | --- |
| **Buyer / User (Solo Dev)** | `[PENDING REAL INTERVIEW QUOTE]` — hypothesis: under-quoting fixed-fee builds due to missing revision caps / payment fees | Fast deterministic quote + risk exclusions at `$20/mo` for 5 accepted proposals (`$0` for rejected drafts) | `[UNPROVED]` — `0` solo payers yet | Book 15-min no-pitch workflow call or try sandbox |
| **Partner** | Freelance communities & marketplaces want safe tools without hidden per-seat fees | Self-serve `$0` rejected-draft billing & direct URL MCP install | `[UNPROVED]` | Share anonymized teardown example once pilot exists |
| **Investor** | Solo dev market alone requires high volume (`8,334` payers for `$10M` ARR per `market.md`) | Entry wedge feeding word-of-mouth into higher-ARPU `agency_2_10` Team Tier | Modeled bottom-up math in `market.md` (`$36K` SOM first) | Track Seg 1 → Seg 2 conversion after Experiment 01 |

## Segment 3: `midsize_agency_15_40` (Deferred — Mid-Size Agencies)

| Audience | Problem in Their Words | Result We Deliver | Proof (or Flag) | Next Step |
| --- | --- | --- | --- | --- |
| **Buyer (Ops / Delivery Head)** | `[PENDING REAL INTERVIEW QUOTE]` — hypothesis: procurement demands SSO, subprocessors, docs, and provable tenant walls | Per-company OIDC/SAML SSO model, `FORCE ROW LEVEL SECURITY`, customer docs (`venture/docs/product/`), subprocessor list | `[UNPROVED]` — live IdP test, Paid AI DPA, SOC 2, & 30-day SLO logs still `[PENDING]` | Review `gap-analysis.md` & wait for live staging readiness |
| **User (IT / Security)** | Leavers keeping stale accounts & opaque AI data handling | DB-rechecked revocation on next call + `@better-auth/sso` domain verification + `data-and-deletion.md` | Offline tests passing; external audit `[PENDING]` | Inspect `security-page.md` & `subprocessors.md` |
| **Partner / Investor** | Multi-year contracts depend on durable platform controls rather than one-off builds | Refuses custom on-prem; invests in shared SSO, connectors, and edge-case moat | Logged in `decision-log.md` (Step 47) | Revisit after Segment 1 hits paying-pilot targets |
