# Live Signed Webhook Delivery Verification — ScopeBrim (`2026-12-31`)

> **Scope:** Live end-to-end HTTPS delivery & HMAC-SHA256 verification for Step 23 / Step 45 `proposal.ready_for_signoff` webhook (`src/api/proposal-webhook.ts`, `src/api/public-api.ts`). Synthetic sandbox payload only (`org-scopebrim-sandbox`, ephemeral signing secret never saved).

## Live Run Result
- **Date:** `2026-12-31`
- **Target endpoint:** `https://postman-echo.com/post` (independent public HTTPS echo receiver)
- **Event ID:** `evt-live-20261231-01`
- **Event type:** `proposal.ready_for_signoff` (`schemaVersion: "1.0"`)
- **HTTP status returned:** **`200 OK`**
- **Round-trip latency:** **`595 ms`**
- **`x-scopebrim-signature` header received intact:** **`true`** (`sha256=<hex>`)
- **Constant-time HMAC-SHA256 (`timingSafeEqual`) verified against echoed body:** **`true`**
- **Customer PII / secrets transmitted:** **`0`** (synthetic `sbx-prop-001` ID + `$3,300.00` USD minor-unit total only)
