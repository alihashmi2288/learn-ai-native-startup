# Pilot Data Permission — ScopeBrim (Step 17)

> Zero customer data enters the product or Git without written permission. **Never write real customer names, emails, or phone numbers in this file.**

## 1. What Data the Slice Touches

| Data Item | Why the Slice Needs It | Where Stored | Who Can See It | Retention |
| --- | --- | --- | --- | --- |
| Raw client brief / discovery note *(redacted of client PII/NDAs before paste)* | Extract deliverables, open questions, and scope risks | Neon Postgres (forced RLS, `company_id`-scoped) + transient DO checkpoint | Signed-in company members (`owner`/`estimator`/`viewer`) only | Pilot duration + 30 days, or deleted immediately on written request |
| Effort estimates, day rates, discount & tax %, currency (`USD`/`AED`/`PKR`) | Compute deterministic quote totals via `calculateScopeQuote` | Neon Postgres (forced RLS) | Same signed-in company members | Same as above |
| Proposal draft, exclusions, milestones, approval/rejection log | SSoR audit trail & ready-to-send package | Neon Postgres append-only `proposal_cases` | Same signed-in company members | Same as above |
| Anonymized usage/error telemetry (token counts, latency, rule IDs — **no brief text**) | Cost cap enforcement & eval improvement | Local/Cloudflare logs (no raw client text) | Founder only | 30 days |

## 2. Explicit Exclusions (Never Touched by Slice)
- End-client personal details (names, emails, phone numbers, home addresses) — pilot users must redact before pasting.
- Bank account details, payment cards, production credentials, or API keys.
- Using pilot briefs to train third-party foundation models (API calls use non-training/zero-retention tiers where supported; free-tier caveats disclosed openly before pasting real briefs).

## 3. Short Written Permission Request (Copy-Paste to Pilot Customers)

```text
Subject: Quick written permission before testing ScopeBrim with sample briefs

Hi — before we test ScopeBrim on any real project brief, here is exactly what data it touches and how I handle it:
- What to share: 1–2 anonymized/redacted project briefs (remove client names, emails, phone numbers, and NDA-restricted secrets) plus rough day-rate assumptions.
- Why: To test ScopeBrim's risk triage, milestone breakdown, deterministic pricing, and exclusions.
- Where it lives: Isolated per-company database (strict row-level security) during the pilot — never committed to public Git, never shared with other users.
- Model note: Early free-tier API testing uses third-party cloud LLM endpoints (Gemini API free tier). Please send ONLY non-confidential/redacted briefs during this test.
- Deletion: Tell me anytime and I will delete your workspace data within 24 hours.

If this works for you, please reply "Approved for redacted pilot briefs" (plus any limit on how long I may keep them).
```

## 4. Redacted Written Permissions Received

| Pilot ID (Anonymized) | Date Sent | Status | Redacted Reply Summary | Retention Agreed |
| --- | --- | --- | --- | --- |
| *(None sent yet — Step 12 discovery at `0/10` interviews)* | — | `[PENDING]` | — | — |
