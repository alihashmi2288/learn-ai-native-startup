# Frequently Asked Questions (`venture/docs/product/faq.md`)

**Does ScopeBrim bill for rejected drafts?**
No. Only proposals a human **accepts** count toward your plan (`Solo Starter $20/mo` incl. 5 + `$4.00` overage; `Agency Team $89/mo` incl. 30 + `$3.50` overage). Rejected drafts cost `$0`.

**Can our IT team use Single Sign-On (SSO)?**
Yes — ScopeBrim models per-company OIDC and SAML SSO through Better Auth's organization-linked SSO model (`venture/product/src/auth/sso-and-sandbox.ts`). Each provider is locked to one company's organization ID and verified domain. Live IdP testing is `[PENDING staging deploy]`.

**Can a WhatsApp reply approve a proposal?**
No. Approvals require an authenticated review screen or a signed, expiring 7-day approval link so borrowed phones or forwarded messages can never approve client work.

**Is ScopeBrim SOC 2 certified?**
No. ScopeBrim is pre-launch; controls are mapped honestly as preparation (`venture/docs/security/framework-review.md`).

**Can we try ScopeBrim without uploading real client briefs?**
Yes. Use the nightly-reset sandbox tenant (`org-scopebrim-sandbox`), which contains **made-up data only** and is blocked in code from accessing any real customer workspace.

**What happens if our AI app doesn't support interactive screens?**
ScopeBrim returns a full plain-text summary plus your signed approval link — every core step still works.
