---
id: rule-23
title: "Verify third-party accounts and approvals before kickoff"
status: draft
owner: human:founder
audience: scopebrim-worker
version: 1
approval: null
---

# Verify third-party accounts and approvals before kickoff

## Rule
Do not start integration development on a promise that a client's third-party account (e.g., payment gateway, merchant account, SMS/WhatsApp API) will be ready later. Confirm approved accounts, credentials, and provider choice in writing before kickoff; rework from mid-build provider switches requires a paid change request.

## Anonymized Example
Client asks for card checkout during kickoff, then discovers their merchant account was never approved and switches gateways mid-build. Re-integration work is billed separately via written change request.

## Source
real agency owner practitioner input (anonymized, `2026-12-31` — `sources/agency-owner-scope-leaks-2026-12-31.md`, mistake #7)

> **Governance note:** Left as `status: draft` pending formal `review-contract.md` sign-off — AI never records an approval.
