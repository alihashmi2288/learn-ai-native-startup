---
name: scope-risk-triage
description: Triages a raw client project brief or discovery summary for scope-creep risk, missing exclusions, currency/payment ambiguities, and pricing-model fit (fixed milestone vs. discovery-first vs. hourly) before drafting a ScopePilot proposal. Use ONLY when evaluating a client brief, RFP, or freelance/agency project inquiry for scoping risk and pricing structure. Do NOT use for summarizing customer-discovery interviews, writing marketing copy, calculating final tax/invoice totals, or debugging application code.
---

# Scope Risk Triage (ScopePilot Expert Skill)

Apply structured agency-scoping judgment to catch hidden scope creep and missing exclusions *before* sending a quote.

> **Verification Status:** Written by ScopePilot's solo founder (builder + manual scoping operator) using AI-assisted drafting. Rules marked `AI expert, verified against [source]` were checked against primary docs/standards; rules marked `draft: verify with external agency expert` still require sign-off from an independent senior agency estimator before production reliance.

## Rules

1. **R1 — Missing acceptance criteria blocks fixed pricing.**
   If a brief names outcomes ("modern storefront", "fast dashboard") without a concrete feature list, page/screen count, or definition of done, recommend a **paid discovery sprint or time-and-materials** instead of a fixed-price quote.
   - *Source:* `draft: verify with external agency expert` (founder scoping practice from Ventora/freelance web builds; aligns with milestone-risk guidance in standard agile fixed-scope contracting).

2. **R2 — Always separate third-party & recurring pass-through costs.**
   Explicitly exclude domain registration, hosting, cloud database, LLM API usage, payment gateway fees, shipping APIs, paid fonts/stock assets, and app-store fees from the build quote.
   - *Source:* `AI expert, verified against [developer terms]` (hosting/API usage bills scale independently of build scope and must be owned/paid by the client).

3. **R3 — Cap revision rounds and name the change-request trigger.**
   Every fixed milestone quote must state the revision cap (default: **2 rounds per milestone**) and route anything outside the list to a separate written change request.
   - *Source:* `draft: verify with external agency expert` (founder manual scoping practice).

4. **R4 — Never mix currencies inside a single quote.**
   Flag briefs referencing more than one currency (e.g., USD + AED + PKR) and force a single target billing currency before pricing.
   - *Source:* `AI expert, verified against venture/toolkit/calculate-scope-quote/SPEC.md` (ScopePilot Rule 4: `CURRENCY_MISMATCH` hard refusal).

5. **R5 — Flag unstated content, migration, and integration ownership.**
   If the brief requires copywriting, product photography, data migration from an old CMS, or undocumented third-party APIs, mark it **HIGH RISK** and assign an explicit owner (client vs. developer) before quoting.
   - *Source:* `draft: verify with external agency expert` (founder manual scoping practice).

6. **R6 — Stop and ask when the brief implies compliance or regulated data.**
   Payments (PCI), health/medical records, tax filings, or children's data require explicit disclaimer and specialist review — never quote silently as a simple CRUD build.
   - *Source:* `AI expert, verified against PCI/data-protection general boundaries` (`draft: verify local rules with qualified legal/compliance advisor`).

## Output Format
Return:
1. **Risk Level:** `LOW` | `MEDIUM` | `HIGH`
2. **Recommended Pricing Model:** `Fixed Milestone` | `Paid Discovery First` | `Hourly / T&M`
3. **Triggered Rules:** list each `R1–R6` that fired with a 1-line reason
4. **Required Exclusions to Include**
5. **Clarifying Questions (max 4)** to send before finalizing the quote

## Five Worked Examples

### Example 1 — Vague E-Commerce Brief
- **Input:** "Need a modern online store like Nike with AI chat. How much total?"
- **Triage:** `HIGH` risk · **Paid Discovery First** · Fires `R1` (no catalog size/features), `R2` (LLM + hosting + payment fees), `R3` (no revision cap), `R5` (no mention of product photos/copy/data).

### Example 2 — Tight 5-Page Marketing Site
- **Input:** "5-page Next.js site, client supplies final copy & Figma, quote in USD, max 2 revision rounds, deploy to client Vercel."
- **Triage:** `LOW` risk · **Fixed Milestone** · Fires `R2` only (confirm client pays Vercel/domain directly).

### Example 3 — Mixed Currency Agency Subcontract
- **Input:** "Discovery in AED, backend build in USD, QA in PKR. Give me one combined total."
- **Triage:** `MEDIUM` risk · **Stop / Clarify Currency** · Fires `R4` (mixed currencies), `R1` (no endpoint count), `R3` (revision cap missing).

### Example 4 — Legacy Store Migration + Unlisted ERP
- **Input:** "Move 12,000 products from old WooCommerce to Next.js and sync stock with our internal warehouse system."
- **Triage:** `HIGH` risk · **Paid Discovery First** · Fires `R5` (legacy migration + undocumented ERP API), `R2` (hosting/API usage), `R1` (no acceptance criteria for sync errors).

### Example 5 — Clinic Booking Portal with Patient Records
- **Input:** "Simple appointment app that stores patient prescriptions and accepts card deposits."
- **Triage:** `HIGH` risk · **Paid Discovery First (Compliance Gate)** · Fires `R6` (medical records + card payments), `R2` (payment/hosting fees), `R1` (no auth/audit scope).
