# Subprocessor List — ScopeBrim (`venture/docs/security/subprocessors.md`)

> Updated on every release via `venture/product/docs/deploy.md`. Lists every external company that processes customer data on ScopeBrim's behalf.
> **Note:** ScopeBrim's Step 31 privacy filter runs inside our own infrastructure (Cloudflare Container target), so it is **not** a separate subprocessor — Cloudflare (the Container host) is listed below.

| Subprocessor | Purpose | Data Seen | Location / Terms Notes | Trust / Documentation |
| --- | --- | --- | --- | --- |
| **Cloudflare** | Workers, Durable Objects, Workflows, R2 storage, Queues, AI Gateway, Workers AI (`bge-m3`), and Containers host (Step 31 privacy filter target) | Encrypted traffic, workflow state, brief attachments, masked embedding inputs, gateway metadata | Global edge network; DPA available; Workers Paid required for Containers (`standard-1`) | https://www.cloudflare.com/trust-hub/ |
| **Neon** | Managed PostgreSQL + `pgvector` database | Workspace records, SSoR case files, DSoR audit, masked search passages & embeddings, hashed API keys | Region pinned at project creation (`[PENDING live prod region]`); forced RLS enabled | https://neon.com/security |
| **Google (Gemini API via AI Gateway)** | Model inference (`gemini-3.5-flash-lite` dev/baseline) | Prompts and tool inputs allowed by data-class router (`routeModel()`) | **Dev/free tier strictly synthetic only;** Paid Services tier required before any real customer or EEA/CH/UK data | https://cloud.google.com/security/privacy |
| **Anthropic (optional / future routed tier)** | Optional future model provider via AI Gateway (not currently active in `$0–$20/mo` baseline) | Only requests routed by `routeModel()` if enabled in production | Not active yet; listed proactively for release review | https://trust.anthropic.com/ |
| **OpenAI (optional / future routed tier)** | Optional future model provider via AI Gateway (not currently active in `$0–$20/mo` baseline) | Only requests routed by `routeModel()` if enabled in production | Not active yet; listed proactively for release review | https://trust.openai.com/ |
| **Meta (WhatsApp Cloud API)** | Optional message delivery & notification channel (signed links only, no chat approvals) | Recipient phone link + short notification text (no full brief attachments) | External platform retains copies under Meta's terms (`notDeleted[]` disclosed) | https://www.whatsapp.com/legal/business-data-processing-terms |
| **Stripe (planned — Step 37)** | Billing & subscription payments | Customer billing contact & payment metadata (**not** client project briefs) | Not yet integrated; added here ahead of Step 37 | https://stripe.com/privacy |
