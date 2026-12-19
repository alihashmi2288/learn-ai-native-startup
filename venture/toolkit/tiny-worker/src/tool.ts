// One domain tool for ScopePilot: lookupScopeTemplates.
// All data below is synthetic (made up) for the Founder's Toolkit.
import type { ToolDefinition } from "./types.ts";

export type ScopeTemplate = {
  projectType: "ecommerce_storefront" | "marketing_website" | "saas_mvp";
  typicalMilestones: Array<{ name: string; days: number }>;
  baseEstimate: {
    USD: number;
    AED: number;
    PKR: number;
  };
  standardExclusions: string[];
};

const TEMPLATES: Record<ScopeTemplate["projectType"], ScopeTemplate> = {
  ecommerce_storefront: {
    projectType: "ecommerce_storefront",
    typicalMilestones: [
      { name: "Discovery & Sitemap", days: 3 },
      { name: "UI Implementation & Product Catalog", days: 10 },
      { name: "Cart, Checkout & QA", days: 7 },
    ],
    baseEstimate: { USD: 2400, AED: 8800, PKR: 670000 },
    standardExclusions: [
      "Cloud hosting and domain renewal fees",
      "Third-party payment gateway or shipping API fees",
      "Copywriting, product photography, and beyond-two revision rounds",
    ],
  },
  marketing_website: {
    projectType: "marketing_website",
    typicalMilestones: [
      { name: "Structure & Wireframes", days: 2 },
      { name: "Responsive Build (up to 5 pages)", days: 6 },
      { name: "SEO Basics & Handover", days: 2 },
    ],
    baseEstimate: { USD: 950, AED: 3500, PKR: 265000 },
    standardExclusions: [
      "Cloud hosting and domain registration",
      "Paid stock assets or custom illustrations",
      "More than two revision rounds after sign-off",
    ],
  },
  saas_mvp: {
    projectType: "saas_mvp",
    typicalMilestones: [
      { name: "Spec, Schema & Auth Setup", days: 5 },
      { name: "Core Workflow & Dashboard", days: 14 },
      { name: "Testing, Docs & Staging Deploy", days: 6 },
    ],
    baseEstimate: { USD: 4800, AED: 17600, PKR: 1340000 },
    standardExclusions: [
      "Production cloud hosting, database, and LLM API usage bills",
      "Third-party SaaS subscriptions or app-store fees",
      "Post-launch SLA support and unapproved feature additions",
    ],
  },
};

export const LOOKUP_SCOPE_TEMPLATES_TOOL: ToolDefinition = {
  name: "lookupScopeTemplates",
  description:
    "Look up ScopePilot's standard project milestones, multi-currency base estimates (USD, AED, PKR), and explicit exclusions for a project type before drafting a client scope summary.",
  input_schema: {
    type: "object",
    properties: {
      projectType: {
        type: "string",
        enum: ["ecommerce_storefront", "marketing_website", "saas_mvp"],
        description: "The type of web project being scoped.",
      },
      currency: {
        type: "string",
        enum: ["USD", "AED", "PKR"],
        description: "Optional preferred currency to highlight in the result.",
      },
    },
    required: ["projectType"],
  },
};

export function executeLookupScopeTemplates(
  input: Record<string, unknown>,
): string {
  const projectType = input["projectType"];
  if (
    projectType !== "ecommerce_storefront" &&
    projectType !== "marketing_website" &&
    projectType !== "saas_mvp"
  ) {
    return JSON.stringify({
      error: "Unsupported projectType. Choose ecommerce_storefront, marketing_website, or saas_mvp.",
    });
  }

  const template = TEMPLATES[projectType];
  const currency = input["currency"];
  if (currency === "USD" || currency === "AED" || currency === "PKR") {
    return JSON.stringify({
      projectType: template.projectType,
      selectedCurrency: currency,
      estimate: template.baseEstimate[currency],
      typicalMilestones: template.typicalMilestones,
      standardExclusions: template.standardExclusions,
    });
  }

  return JSON.stringify(template);
}
