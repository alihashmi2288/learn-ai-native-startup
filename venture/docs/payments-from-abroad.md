# Receiving Payments From Abroad — ScopeBrim (`venture/docs/payments-from-abroad.md`)

> **Founder jurisdiction:** **Karachi, Pakistan.**
> **Important honesty note:** All eligibility, fees, payout rails, KYC, and tax rules below must be re-verified directly on each provider's official documentation and with a qualified tax adviser in Pakistan before issuing any real invoice.

## Processor & Payout Options (Verified Caveats)

| Option | Status for Pakistan-Registered Business | What to Verify on Official Docs | Official Docs Link |
| --- | --- | --- | --- |
| **Stripe (Standard Merchant Account)** | **Unavailable** for Pakistan-registered businesses (note: Stripe **Connect Express / Global Payouts** support PK as a *recipient payout* country, not standard merchant onboarding) | Re-check supported countries list before attempting merchant onboarding | https://stripe.com/global |
| **Stripe Managed Payments** | **Excluded** — limited to 37 business locations (excluding Pakistan and UAE) | Do not plan launch around this unless forming in an eligible location | https://stripe.com/global |
| **Lemon Squeezy (MoR)** | **NOT viable for new sign-ups** — closed new sign-ups on **Nov 16, 2026**, and stops processing payments/renewals on **Mar 31, 2027** | Excluded from ScopeBrim's launch plan | — |
| **Paddle (MoR candidate)** | Verify current Pakistan payout eligibility & KYC directly on Paddle's site | MoR tax/VAT handling, payout rails, fees, and product-type approval | https://www.paddle.com/pricing |
| **Polar (MoR candidate)** | Verify current Pakistan payout eligibility, KYC, & supported SaaS categories directly | MoR fee structure, payout hold times, and local payout support | https://polar.sh/docs |
| **Creem (MoR candidate)** | Verify **bank-partner caveats** & supported countries directly before relying on it | Confirm underwriting, payout reliability, and SaaS eligibility | https://docs.creem.io/ |
| **Dodo Payments** | **Excludes Pakistan** — confirm official list before considering | Excluded unless official availability changes | https://docs.dodopayments.com/ |
| **Stripe via US LLC (e.g., Stripe Atlas)** | Eligible if properly formed & compliant US entity | **Dual-jurisdiction filing & review caveats:** US federal/state filings (e.g., Form 5472 / EIN / registered agent), banking KYC, and Pakistan tax/FX repatriation | https://stripe.com/atlas |
| **Wise / Payoneer (FX & Receiving)** | **Wise PKR limit:** Wise's Help Centre states PKR transfers cannot be sent to **business accounts** or **Meezan / Allied Express** accounts in Pakistan (**private individual PK IBAN only**); confirm Wise Business holding-balance limits directly on Wise's site before relying on it | Verify SBP / Pakistan software export FX & tax treatment with an accountant | https://wise.com/business / https://www.payoneer.com/ |

## Pre-Invoice Checklist
- [ ] Confirm chosen processor/MoR officially supports your registered legal entity country & KYC
- [ ] Confirm dual-jurisdiction tax/filing rules with a qualified adviser if using a US LLC
- [ ] Confirm VAT/GST/sales-tax handling for EU/UK/UAE buyers
- [ ] Confirm zero card details ever touch ScopeBrim's chat UI, DB, or AI models (URL-mode elicitation only)
