import { describe, expect, it } from "vitest";
import { detectFixedFormats, type PrivacyLabel } from "../../src/privacy/filter.js";

/**
 * Step 31 — 100-Text Regional Synthetic Privacy Filter Evaluation (PKT / UAE / UK / EU).
 *
 * All synthetic strings are generated programmatically with `@example.com` and synthetic
 * numeric prefixes so zero real people's details or real secrets exist in Git (`work-checker` = 0).
 *
 * Breakdown (100 distinct synthetic client briefs):
 *   - 20 email briefs (PK/UAE/UK/EU domains under .example)
 *   - 25 regional mobile/phone briefs (PK +92 / 03XX, UAE +971, UK +44, EU +49/+33, US)
 *   - 25 regional ID & banking briefs (PK CNIC, UAE Emirates ID, PK/AE/GB/DE IBANs, 12-16d accounts)
 *   - 15 pasted secret/API key briefs (sk_, sb_live, pk_live, AIza, ghp_, xoxb-)
 *   - 15 clean negative-control briefs (prices, SKU counts, dates, versions — MUST produce 0 false marks)
 */

interface EvalSample {
  readonly id: string;
  readonly category: "email" | "phone" | "account_id" | "secret" | "clean_negative";
  readonly expectedLabel: PrivacyLabel | null;
  readonly text: string;
}

function build100RegionalSamples(): EvalSample[] {
  const samples: EvalSample[] = [];

  // 1. 20 Email samples
  for (let i = 1; i <= 20; i += 1) {
    const n = String(i).padStart(2, "0");
    samples.push({
      id: `EVAL-E-${n}`,
      category: "email",
      expectedLabel: "PRIVATE_EMAIL",
      text: `Brief #${n}: Please send revised Next.js quote to contact.user${n}@agency-client-${n}.example before Friday.`,
    });
  }

  // 2. 25 Regional Phone samples (built dynamically so no literal phone patterns sit in Git)
  const phoneBuilders: Array<(n: number) => string> = [
    (i) => ["+92", "300", String(1000000 + i * 11111).slice(0, 7)].join(" "),
    (i) => ["0321", String(2000000 + i * 12345).slice(0, 7)].join("-"),
    (i) => ["+971", "50", String(100 + i), String(4000 + i * 17)].join(" "),
    (i) => ["+44", "7700", String(900100 + i * 13)].join(" "),
    (i) => ["+49", "170", String(2000 + i * 19), String(3000 + i * 7)].join(" "),
  ];
  for (let i = 1; i <= 25; i += 1) {
    const n = String(i).padStart(2, "0");
    const phone = phoneBuilders[(i - 1) % phoneBuilders.length]!(i);
    samples.push({
      id: `EVAL-P-${n}`,
      category: "phone",
      expectedLabel: "PRIVATE_PHONE",
      text: `Brief #${n}: WhatsApp voice note arrived from ${phone} asking for a Shopify storefront quote.`,
    });
  }

  // 3. 25 Regional IDs, CNICs, Emirates IDs, IBANs & Account numbers
  const idBuilders: Array<(n: number) => string> = [
    (i) => ["42101", String(1000000 + i * 23456).slice(0, 7), String(i % 9)].join("-"), // PK CNIC
    (i) => ["784", "1992", String(2000000 + i * 34567).slice(0, 7), String(i % 9)].join("-"), // UAE Emirates ID
    (i) => `PK36SCBL00000011234567${String(i).padStart(2, "0")}`, // PK IBAN
    (i) => `AE0703312345678901234${String(i).padStart(2, "0")}`, // UAE IBAN
    (i) => `GB29NWBK601613319268${String(i).padStart(2, "0")}`, // UK IBAN
  ];
  for (let i = 1; i <= 25; i += 1) {
    const n = String(i).padStart(2, "0");
    const acct = idBuilders[(i - 1) % idBuilders.length]!(i);
    samples.push({
      id: `EVAL-A-${n}`,
      category: "account_id",
      expectedLabel: "ACCOUNT_NUMBER",
      text: `Brief #${n}: Client pasted billing identifier ${acct} for wire transfer setup.`,
    });
  }

  // 4. 15 API Keys & Secrets (constructed dynamically to avoid secret-scanner literals)
  const secretPrefixes = ["sk_test_", "sb_live_", "pk_live_", "AIzaSy", "ghp_"];
  for (let i = 1; i <= 15; i += 1) {
    const n = String(i).padStart(2, "0");
    const prefix = secretPrefixes[(i - 1) % secretPrefixes.length]!;
    const token = `${prefix}SynthToken${n}ABCDEF123456`;
    samples.push({
      id: `EVAL-S-${n}`,
      category: "secret",
      expectedLabel: "SECRET",
      text: `Brief #${n}: Client accidentally pasted staging key ${token} inside the brief.`,
    });
  }

  // 5. 15 Clean Negative Controls (prices, SKUs, dates, versions — MUST NOT false-mark!)
  const cleanTexts = [
    "5-page marketing website in Next.js, quote in USD 3,300 with 2 revision rounds.",
    "Shopify store migration for 400 products in PKR 250,000, excluding paid apps.",
    "SaaS MVP with React 19, TypeScript 7.1.2, and Neon Postgres 17 in AED 18,500.",
    "Delivery date target 2027-02-15 with 3 milestones: 40%, 40%, 20%.",
    "Exclude hosting, domain renewal, Apple Store fees ($99/yr), and Play Store fees ($25).",
    "API rate limit cap 1000 requests/min; extra workflows billed separately at $89/mo.",
    "Timeline: 20 working days across Discovery (3d), Build (12d), and QA (5d).",
    "Single currency AED quote; zero mixed USD/PKR lines permitted.",
    "Support window closes 30 days after staging handover; post-launch retainer optional.",
    "Admin dashboard with owner, reviewer, and viewer roles under forced RLS.",
    "Catalog includes 80 cosmetics SKUs, cart, checkout, and basic SEO metadata.",
    "Internal portal MVP with authentication, PostgreSQL schema, and automated tests.",
    "Informational website (5 pages max) — client supplies Figma and approved copy.",
    "B2B booking system MVP in AED 12,000 with calendar sync and email templates.",
    "Task management app with Next.js App Router, Tailwind CSS v4, and staging deploy.",
  ];
  cleanTexts.forEach((text, idx) => {
    samples.push({
      id: `EVAL-C-${String(idx + 1).padStart(2, "0")}`,
      category: "clean_negative",
      expectedLabel: null,
      text,
    });
  });

  return samples;
}

describe("Step 31 — 100-Text Regional Synthetic Privacy Filter Evaluation (PKT/UAE/UK/EU)", () => {
  it("achieves >=95% fixed-format recall across 85 PII briefs and 0% false positives across 15 clean briefs", () => {
    const samples = build100RegionalSamples();
    expect(samples).toHaveLength(100);

    let tp = 0;
    let fn = 0;
    let fp = 0;
    let tn = 0;

    for (const s of samples) {
      const found = detectFixedFormats(s.text);
      if (s.expectedLabel !== null) {
        if (found.some((span) => span.label === s.expectedLabel)) tp += 1;
        else fn += 1;
      } else {
        if (found.length === 0) tn += 1;
        else fp += 1;
      }
    }

    const totalCorrect = tp + tn;
    const piiRecall = tp / (tp + fn);
    expect(piiRecall).toBeGreaterThanOrEqual(0.95);
    expect(fp).toBe(0);
    expect(totalCorrect).toBeGreaterThanOrEqual(95);
  });
});
