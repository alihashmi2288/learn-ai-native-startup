# ChatGPT / OpenAI Plugins & Apps Submission Package — ScopeBrim (`venture/docs/listing/chatgpt-apps/README.md`)

> **Rules checked date:** `2026-12-29` — re-verify directly at OpenAI's Apps SDK submission guide (`https://developers.openai.com/apps-sdk/deploy/submission`) on actual submission day.
> **Submission status:** **`[PENDING — submit manually after staging deploy & live screenshots]`**

## OpenAI Plugins ZIP Upload Requirements
- **Upload flow:** OpenAI Plugins **ZIP upload** portal (`[PENDING live portal check]`).
- **Developer identity verification:** Individual or business identity verification required prior to public listing.
- **Initial ZIP rule:** **The MCP server definition MUST ship inside the initial ZIP submission** — it cannot be added later to a skills-only plugin!

## Listing Copy
- **Name:** `ScopeBrim`
- **Summary:** Scope client web & software builds with risk triage, exact multi-currency math, exclusions, and human-approved proposals.
- **UI Standard:** Standard MCP Apps API (`ui://scopebrim/proposal-review.html`, `ui://scopebrim/dashboard.html`) with complete plain-text fallback (`textAnswer`) and light/dark theme support.

## Privacy & Subprocessors Disclosure (Names Model Providers!)
- Names every processor including model providers (**Google Gemini API** — Paid Services tier required before real EEA/CH/UK data per Step 24 — **Cloudflare**, **Neon**, optional **Meta/WhatsApp**) — linked to `venture/docs/security/subprocessors.md`. Zero card details ever pass through ChatGPT. Not SOC 2 certified.

## Reviewer Test Account (Synthetic Only — Zero Real Customer Data)
- **Company:** `Harbor Studio (Demo)` (`comp-reviewer-demo`, isolated tenant)
- **Credentials:** `[PROVISION IN STAGING AT SUBMISSION — NEVER COMMIT PASSWORDS]`
- **Test Steps:** Same 5 isolated steps verifying read-only access, review screen/text fallback, abstention, external payment link, and zero cross-tenant leakage.

## Screenshots & Checklist
- [ ] `chatgpt.png` & `text.png` (`[PENDING staging deploy]`)
- [x] Subprocessor list explicitly names model providers
- [x] Reviewer test account uses synthetic company only
- [x] Complete plain-text fallback verified offline
- [ ] Initial ZIP includes remote HTTPS `/mcp` server definition
- [ ] Developer identity verification completed (`[PENDING]`)
