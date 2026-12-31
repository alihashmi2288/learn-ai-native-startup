# Live OAuth 2.1 PKCE, MCP Resources & Neon Branch-Isolation Probe (`2026-12-31`)

> **Targets:**
> - Staging Worker: `https://scopebrim-staging.hashmi-ali2288.workers.dev` (Version `4a3eb255-4acc-48ef-8eba-76c53e72dead`, backed by dedicated Neon PostgreSQL 18 **`staging`** branch `br-weathered-bar-bob845p2`)
> - Production Worker: `https://scopebrim-prod.hashmi-ali2288.workers.dev` (Version `e401ea3d-0433-4f91-807b-60541c3128f7`, backed by isolated Neon PostgreSQL 18 **`production`** branch `br-billowing-firefly-bogafljr`)
>
> **Data hygiene:** Synthetic sandbox tenant (`org-scopebrim-sandbox`, `usr-sandbox-owner`, `prop-sandbox-001`) seeded **strictly on the Neon `staging` branch**. Neon `production` branch verified at `0` proposals and `0` `org_members`. Zero secrets, tokens, or connection strings recorded.

## Results (`12 / 12` PASSED)

| ID | Verification Check | Result | Live Observed Evidence |
| --- | --- | :---: | --- |
| **O-01** | Dedicated Neon branch isolation (`staging` vs. `production`) | **PASS** | `production` branch confirmed `0` proposals, `0` `org_members` while `staging` holds synthetic `org-scopebrim-sandbox` |
| **O-02** | RFC 9728 (`/mcp`) & RFC 8414 OAuth 2.1 discovery metadata | **PASS** | `/.well-known/oauth-protected-resource/mcp` → `200`; `/.well-known/oauth-authorization-server` → `200` (`pkce=["S256"]`) |
| **O-03** | RFC 7591 Dynamic Client Registration (`POST /oauth/register`) | **PASS** | `201 Created`, issued HMAC-signed `dcr1.*` `client_id` bound to HTTPS `redirect_uris` |
| **O-04** | Interactive OAuth 2.1 sign-in page (`GET /oauth/authorize`) | **PASS** | `200 OK`, `X-Frame-Options: DENY`, strict `Content-Security-Policy`, escaped HTML form |
| **O-05** | Invalid passcode fails closed (`POST /oauth/authorize`) | **PASS** | `401 Unauthorized` (zero open auth bypass) |
| **O-06** | Valid passcode + live Neon `org_members` check (`POST /oauth/authorize`) | **PASS** | `302 Found` redirect carrying signed 5-minute PKCE authorization code |
| **O-07** | Tampered PKCE `S256` `code_verifier` rejected (`POST /oauth/token`) | **PASS** | `400 Bad Request` (`PKCE_VERIFICATION_FAILED`) |
| **O-08** | Matching PKCE `S256` verifier + live Neon check (`POST /oauth/token`) | **PASS** | `200 OK`, issued 3600s HMAC-SHA256 Bearer `access_token` |
| **O-09** | Streamable HTTP `/mcp` notification + `tools/list` | **PASS** | `notifications/initialized` → `202 Accepted`; `tools/list` returned all `4` Zod-validated tools |
| **O-10** | Live Neon `staging` forced-RLS query via `scopebrim_list_proposals` | **PASS** | Returned `org-scopebrim-sandbox` synthetic proposal `prop-sandbox-001` under `SET LOCAL ROLE scopebrim_app` |
| **O-11** | Live `scopebrim_triage_risks`, `scopebrim_render_review_screen`, & `resources/read` | **PASS** | Flagged `R4 + R6 (HIGH)`; returned `ui://scopebrim/proposal-review.html` + plain-text fallback; served `scopebrim://skills/scope-risk-triage` |
| **O-12** | Cross-environment isolation (`staging` token sent to `scopebrim-prod`) | **PASS** | `scopebrim-prod` refused token with `403 MEMBERSHIP_REVOKED_OR_MISSING` because `org-scopebrim-sandbox` does not exist in `production` |
