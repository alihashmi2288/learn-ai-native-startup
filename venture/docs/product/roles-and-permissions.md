# Roles & Permissions (`venture/docs/product/roles-and-permissions.md`)

Enforced on **every server call** (Web, API, MCP, Signed Approval Links, and Skills) in `venture/product/src/auth/tenant.ts` (`ROLE_PERMISSIONS`).

| Permission | `viewer` | `reviewer` | `owner` |
| --- | :---: | :---: | :---: |
| `proposal:read` | Yes | Yes | Yes |
| `proposal:draft` | — | Yes | Yes |
| `proposal:approve` (human sign-off) | — | Yes | Yes |
| `workflow:start` | — | Yes | Yes |
| `member:invite` / `member:remove` | — | — | Yes |
| `settings:write` (incl. SSO, audit log, access reviews) | — | — | Yes |

## Immediate Revocation
- Every request re-checks the caller's membership and current role in the database.
- Removing a member or downgrading a role blocks their **very next** tool call, skill read, or mid-run approval (`MEMBERSHIP_REVOKED_OR_MISSING`), even if they still hold an older session token or SSO login.
- WhatsApp/chat text replies (`"yes"`) **cannot** approve proposals; approvals always require a signed, expiring 7-day link or authenticated review screen submission.
