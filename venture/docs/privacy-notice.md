# Privacy Notice (Pilot Draft) — ScopeBrim

> **Important legal notice:** This document is a plain-language pilot draft, **not legal advice**. A qualified lawyer must review and finalize it before any real customer data arrives.

## 1. What We Collect
- Account & workspace details (email, name, organization role: `owner`, `reviewer`, or `viewer`).
- Project briefs, discovery notes, rate assumptions, and proposal drafts you choose to submit (please redact end-client personal details and NDA-restricted secrets during pilot).
- Operational metadata (correlation IDs, token counts, tool names, approval/rejection timestamps — **not** raw client brief contents in logs).

## 2. Why We Collect It
- To run ScopeBrim's risk triage, deterministic single-currency pricing (`USD`, `AED`, `PKR`), milestone/exclusion drafting, and human approval audit trail for your organization.

## 3. Where It Is Stored
- Primary records live in founder-controlled **Neon Postgres** with strict **forced row-level security** (`company_id`-isolated per transaction) and Cloudflare Workers / Durable Objects.
- We do not sell your data or share it across customer companies.

## 4. Which Model Providers See It
- Early free-tier testing uses the **Google Gemini API unpaid/free tier** (`gemini-3.5-flash-lite`) via server-side API keys. On the unpaid tier, Google may use prompts and responses to improve its products, and human reviewers may read them. **During free-tier testing, use synthetic data only — never submit real or confidential end-client briefs.**
- **EEA, Switzerland & UK restriction:** Before serving any user located in the European Economic Area (EEA), Switzerland, or the United Kingdom (UK), ScopeBrim **must** switch to Google's **Paid Services** tier (with zero-training/paid API terms enabled) or an equivalent paid compliant provider, and confirm data processing terms in writing.

## 5. How Long We Keep It & How to Delete It
- Pilot data is kept for the duration of the pilot plus **30 days**, or deleted within **24 hours** of a written deletion request from an organization owner.
- Request deletion by contacting the pilot operator through your onboarding channel.
