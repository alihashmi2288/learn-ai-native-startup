# Deletion & Retention Policy — ScopeBrim (`venture/product/docs/deletion.md`)

> Written honestly: states both **what deletion removes and verifies** AND **where the guarantee stops**.

## 1. Retention Periods (`Who decided: Me`, logged in `venture/docs/decision-log.md`)
- **Active workspace proposals, briefs & R2 files:** Pilot duration + **30 days** (or deleted within **24 hours** of written request).
- **Application & MCP call logs (IDs only, zero brief text):** **30 days**.
- **Append-only decision/audit IDs (no personal text):** **1 year** (integrity/dispute trail).
- **Billing invoices & append-only credits (`BillingLedger`, Store #13):** retained for the **statutory accounting/tax period** required in the registered entity's jurisdiction (confirm exact retention years with accountant/lawyer before first real invoice; never delete financial history, erase optional mutable contact notes instead).

## 2. How Deletion Works (Lineage + Proof)
1. Follow the lineage record across every store listed in [stores.md](./stores.md).
2. Hard-delete mutable stores: R2 prefix `org:<companyId>/`, `TenantCache` prefix, `ConnectorCredentialVault`, DO conversation/draft keys, and WhatsApp phone links.
3. For append-only **SSoR case files & DSoR audit records**: never rewrite history — erase personal content and append an **`erasure` record** noting what was removed, when, and at whose request.
4. Re-query every mutable store to verify `0` remaining rows, and emit a **lineage proof** listing every deleted item **and** every item that could not be deleted.

## 3. Where the Guarantee Stops (What Cannot Yet Be Deleted)
- **Messaging platform copies (WhatsApp / Meta):** Meta retains message copies on its servers under its own terms.
- **Third-party model provider logs:** Free/unpaid-tier Gemini API prompts may be retained by Google (which is why unpaid testing uses **synthetic data only**, and Paid Services are mandatory before EEA/CH/UK users).
- **Immutable decision/audit IDs:** Matter shapes and decision IDs remain in append-only tables with personal content erased.
- **Follow-up item:** Read-side personal-content suppression inside `resumeMatterFromCaseFile()` projections after an appended `ERASURE RECORD` is logged as a live-deploy hardening task.
