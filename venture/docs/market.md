# Market & Competitors — ScopeBrim (Step 10)

> **Source verification note:** Pricing, API/marketplace, and review themes below were gathered via web search on `2026-12-19` with zero reviewer names copied. Open each link directly to confirm before final gate reviews (`step-15-done`).

---

## 1. Competitors in Four Tiers

### Tier 1 — Direct Competitors (Proposal, Quoting & Freelance Clientflow)

| Competitor | Serves | Public Pricing (approx., checked 2026-12-19) | API & Marketplace | Strongest Case for Why They Win (Not ScopeBrim) |
| --- | --- | --- | --- | --- |
| **Bonsai** ([hellobonsai.com](https://www.hellobonsai.com/)) *(acquired by Zoom)* | Freelancers, small agencies, consultancies | ~$15–$59/user/mo monthly (~$9–$49/mo annual); no free tier | Limited public API; integrates via QuickBooks, Slack, Google Calendar, Zapier | Bundles proposals, contracts, time tracking, invoicing, and tax tools in one familiar walled garden — freelancers who want one login won't add a separate scoping tool. |
| **HoneyBook** ([honeybook.com](https://www.honeybook.com/)) | Independent service providers & creatives | $29–$109/mo annual (~$36–$129/mo monthly); 7-day trial | Fairly closed API; relies on Zapier + native QuickBooks/Calendly/Zoom | Polished clientflow portals, automated follow-ups, and strong brand trust among solo service providers who pay for presentation and convenience. |
| **PandaDoc** ([pandadoc.com](https://www.pandadoc.com/)) | Sales teams & scaling businesses | Free (5 docs/mo); $19–$49/user/mo annual ($35–$65 monthly); Enterprise custom | **Strong public REST API, webhooks & CRM marketplace** (HubSpot, Salesforce, Pipedrive) | Free tier for low volume, mature e-signatures, deep CRM sync, page-level analytics, and developer-ready APIs. |
| **Proposify** ([proposify.com](https://www.proposify.com/)) | Mid-market sales & agency teams | $39–$65/user/mo annual ($49 monthly on Build); Scale ~$12,800/yr (10 users) | API access on Grow+, CRM & Stripe/QuickBooks integrations | Granular visual design control, formal approval workflows, and brand-heavy agency templates. |
| **Qwilr** ([qwilr.com](https://qwilr.com/)) | Interactive web proposals & quoting | $35–$75/user/mo annual ($49 monthly on Starter) | CRM integrations (HubSpot, Salesforce), QwilrPay | Clean interactive web proposals with built-in payment acceptance and conditional blocks. |
| **ScopePilot (usescopepilot.com)** ([usescopepilot.com](https://usescopepilot.com/)) | Freelancers & small agencies sending proposals | Free editor; $9/mo Pro | Web app (no verified public API/MCP) | Low-price proposal editor with an identical name to our original working title — directly prompted our rename to **ScopeBrim**. |
| **ScopePilot (scope-pilot.com)** ([www.scope-pilot.com](https://www.scope-pilot.com/)) | Quote governance & delivery teams | Custom / not verified | Jira visibility focus | Combines quote governance with Jira visibility, competing on delivery-aligned scope control. |
| **Scopava** ([scopava.com](https://scopava.com/)) | Freelancers locking scope & revisions | Free; $7/mo early-access Pro; $39 lifetime | Lightweight web app (no verified MCP) | Ultra-low entry pricing ($7/mo Pro, $39 lifetime) directly targets freelancers worried about scope creep and unlimited revisions. |

### Tier 2 — Indirect Competitors (The Status Quo — Real Everyday Rivals)

- **Google Docs / Notion / PDF templates + Excel/Sheets:** Free, zero switching cost, total formatting freedom. *Why they win:* Already open on every developer's laptop; good enough when sending 1–2 quotes a month.
- **Generic ChatGPT / Claude chat:** Free or already paid for. *Why they win:* Fast first draft in 30 seconds inside the exact AI tab the freelancer already uses.
- **Doing nothing / ad-hoc WhatsApp or email quotes:** Zero overhead. *Why it wins:* When a repeat client trusts the developer, a 5-line message closes the job faster than any formal proposal app.

### Tier 3 — Possible Acquirers

- **Zoom** (acquired Bonsai to expand SMB/freelancer workflows)
- **PandaDoc / Proposify / HoneyBook / Qwilr** (could acquire technical-scoping rules + MCP App distribution)
- **Stripe / FreshBooks / QuickBooks (Intuit)** (upstream scoping feeding invoicing & payments)

### Tier 4 — Adjacent Players Who Could Move In

- **AI coding/chat hosts (OpenAI ChatGPT, Anthropic Claude):** Native Canvas/Artifacts/templates could absorb basic proposal drafting.
- **Freelance marketplaces (Upwork, Fiverr, Contra):** Already own the brief intake and could bundle AI scoping directly inside their bidding flow.
- **CRM & PM suites (HubSpot, ClickUp, Linear, Notion AI):** Could ship vertical technical-scoping templates backed by existing customer workspaces.

---

## 2. What Their Customers Complain About (Public Reviews — Anonymized)

*Grouped from G2 / public review summaries checked 2026-12-19; **zero reviewer names copied**.*

- **PandaDoc** ([G2 reviews](https://www.g2.com/)): **Cost scales sharply per seat**; editor formatting quirks on complex multi-page tables and custom quotes.
- **Proposify** ([G2 reviews](https://www.g2.com/)): **Overkill and expensive for small teams/solo freelancers**; mobile viewing/editing feels clunky compared to desktop.
- **HoneyBook** ([G2 reviews](https://www.g2.com/)): **Rigid structure**, limited native time tracking/advanced multi-currency workflows, and feature gating across tiers.
- **Bonsai** ([G2 reviews](https://www.g2.com/)): **Inflexible recurring billing limitations**, sluggish support on billing disputes, and shallow module depth compared to specialized tools.

**Recurring gap across reviews (to validate in Step 12 — not yet proven):** Technical web freelancers and tiny agencies complain about *per-seat bloat* and *rigid generic templates*, not lack of e-signature — opening a narrow wedge for **fast, deterministic technical scoping + single-currency math + explicit exclusions** inside Claude/ChatGPT MCP Apps and a lightweight web workspace.

---

## 3. Market Size (Bottom-Up, Smallest Defensible SOM Headline)

> **Headline (smallest defensible SOM, Year 1–2):** **~$36,000 ARR** (**150 paying solo devs/tiny agencies × $20/mo × 12**). Every buyer count below is an explicit, conservative planning **assumption** to be updated with Step 12 evidence — not a claimed industry benchmark.

| Level | Formula (Bottom-Up) | Annual Value (USD) | Assumptions & Sceptical Challenge |
| --- | --- | --- | --- |
| **TAM** *(global English-speaking web devs & tiny agencies quoting custom builds)* | **500,000** active independent web devs / 1–10 person agencies *(assumption — verify against Stack Overflow / Eurostat / SMB stats in Step 15)* × **$348/yr** (`$29/mo` HoneyBook/PandaDoc-class anchor) | **$174.0M / yr** | *Challenge:* Includes many devs who only bid through Upwork or work on retainers and never buy standalone proposal software. |
| **SAM** *(serviceable beachhead: PKT, UAE, UK, EU web devs/agencies quoting 2+ custom builds/mo in USD/AED/PKR)* | **50,000** reachable active quoters *(10% assumption of TAM)* × **$240/yr** (`$20/mo` draft ScopeBrim anchor) | **$12.0M / yr** | *Challenge:* Price sensitivity in PKR differs sharply from UK/EU; willingness to pay `$20/mo` is **unproven until Step 12–13**. |
| **SOM** *(realistic Year 1–2 solo-founder capture)* | **150** paying customers *(0.3% of SAM)* × **$240/yr** (`$20/mo`) | **$36,000 / yr** (`$3,000 MRR`) | *Smallest defensible headline.* Achievable solo at 15–20 hrs/wk **only** if Step 12 validates repeat scoping pain and low churn. |

---

## 4. Who Decides

- **Budget holder (signs & pays):** The **solo web developer** or **agency founder/owner** (1–10 person team). Directly controls card spend (`$15–$50/mo`) with no procurement committee.
- **Influencers:** Senior dev/tech lead estimating hours; sales/account coordinator who formats quotes; peer freelancer communities & MCP directory reviewers.
- **Blockers:** Client NDAs / confidentiality worries (pasting raw briefs), skepticism toward AI accuracy on pricing, and subscription fatigue ("another SaaS bill when I already pay for ChatGPT/Claude").

---

## 5. Three Trends (Tailwind or Headwind)

| Type | Trend | Effect | Source / Note |
| --- | --- | --- | --- |
| **Regulatory** | Tightening client data-protection & AI-disclosure expectations (GDPR in EU/UK, client NDA clauses on AI training) | **Headwind** | Raises trust bar for pasting real client briefs; forces forced RLS, redaction, and no-training guarantees (Steps 24, 30–31). |
| **Technological** | Open **MCP & MCP Apps** standard reaching Claude & ChatGPT | **Tailwind** | Lets ScopeBrim ship inside AI hosts where developers already work without building a heavyweight monolith first ([modelcontextprotocol.io](https://modelcontextprotocol.io/docs/getting-started/intro)). |
| **People / Buyers** | Freelancers & tiny agencies increasingly use **AI coding/chat tools daily** and expect instant drafts | **Tailwind (double-edged)** | Lowers adoption friction for AI scoping, **but** raises the bar because free generic chat is already "good enough" for basic prose. |

---

## 6. The Road to Scale (Work-Back Math + Expansion Path)

> **Founder's honest ambition check:** Aiming first for a **lean, profitable solo/small-team business** (`$36K → $300K ARR`), and testing whether ScopeBrim could scale to a **`$10M` target valuation** over time.

### Work-Back Calculation (Multiple Clearly Labelled as Assumption)
- **Target valuation:** **$10,000,000** *(assumption — realistic micro-SaaS / niche AI-native outcome before chasing $1B)*
- **Assumed revenue multiple:** **5× ARR** *(labelled assumption — multiples move with growth, margin, churn, and market conditions; NOT a benchmark)*
- **Required annual revenue:** `$10,000,000 ÷ 5 =` **`$2,000,000 / year`** (**`$166,667 / month`**)
- **Required paying customers at `$20/mo` (`$240/yr`):** `$2,000,000 ÷ $240 =` **`8,334 customers`**
- **Share of SAM (`50,000`):** `8,334 ÷ 50,000 =` **`16.7%` of SAM** *(far too high for a narrow single-product beachhead alone!)*

### Expansion Path (If Single Beachhead Isn't Enough)
1. **Beachhead (now):** Independent web devs & 1–10 person web agencies quoting custom sites/MVPs (`$12M` SAM assumption, `$20/mo`).
2. **Expansion 1 (same buyer, higher ARPU):** Agency **Team Tier** — multi-seat approval workflow, client shareable approval links, change-request tracking (`$79–$99/mo`; 2,000 agencies × `$84/mo` = **`~$2.0M ARR`** — *far more realistic* than 8,334 solo devs!).
3. **Expansion 2 (same job, adjacent technical verticals):** Mobile app shops, AI/automation consultancies, and UI/UX design studios quoting milestone-based builds (*estimated additional 2× SAM — verify in Step 15*).

### Honest Verdict
**Strong profitable company in a smaller market — NOT yet proven venture-scale.** At `$20/mo` solo-freelancer pricing, hitting even a `$10M` valuation at a `5×` assumed multiple requires `16.7%` of our SAM, which is unrealistic alone. ScopeBrim only scales bigger if **Step 12–13 evidence confirms agencies will pay `$79–$99/mo`** for team approvals, exclusions, and change-request protection — otherwise it is best built as a lean, high-margin solo/indie business inside my `$0–$20/mo` starting budget.
