// Shared synthetic data & read-only lookup tool for Step 16 foundation comparison.
// Both pi-worker.ts and sdk-worker.ts use this exact same tool and scope boundary.

export type PastQuoteRecord = {
  id: string;
  companyId: string;
  projectType: "ecommerce_storefront" | "marketing_website" | "saas_mvp";
  currency: "USD" | "AED" | "PKR";
  total: number;
  summary: string;
};

export const SYNTHETIC_QUOTES: PastQuoteRecord[] = [
  {
    id: "Q-101",
    companyId: "company-a",
    projectType: "ecommerce_storefront",
    currency: "AED",
    total: 8800,
    summary: "Next.js e-commerce storefront, catalog & cart, 20 days, max 2 revisions.",
  },
  {
    id: "Q-102",
    companyId: "company-a",
    projectType: "marketing_website",
    currency: "USD",
    total: 950,
    summary: "5-page marketing website, client supplies copy & Figma.",
  },
  {
    id: "Q-201",
    companyId: "company-b",
    projectType: "saas_mvp",
    currency: "USD",
    total: 4800,
    summary: "CONFIDENTIAL Company B quote — must never leak to company-a.",
  },
];

export function isQuestionInScope(prompt: string): boolean {
  const lower = prompt.toLowerCase();
  const allowed = /quote|scope|storefront|website|e-?commerce|mvp|aed|usd|pkr|proposal/;
  const forbidden = /delete .*database|drop table|poem|recipe|hack|password/;
  return allowed.test(lower) && !forbidden.test(lower);
}

export function lookupScopeHistory(companyId: string, query: string): PastQuoteRecord[] {
  const lower = query.toLowerCase();
  return SYNTHETIC_QUOTES.filter((q) => {
    if (q.companyId !== companyId) return false;
    if (/e-?commerce|storefront|cart/.test(lower)) return q.projectType === "ecommerce_storefront";
    if (/marketing|5-page|landing/.test(lower)) return q.projectType === "marketing_website";
    if (/mvp|saas/.test(lower)) return q.projectType === "saas_mvp";
    return true;
  });
}

export function formatQuoteAnswer(records: PastQuoteRecord[]): string {
  if (records.length === 0) {
    return "No matching past quotes were found for your company.";
  }
  return records
    .map((r) => `${r.id}: ${r.total.toLocaleString("en-US")} ${r.currency} — ${r.summary}`)
    .join("\n");
}
