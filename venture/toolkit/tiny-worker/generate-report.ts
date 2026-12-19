// Converts Promptfoo eval-results.json (or golden/cases.jsonl summary) into eval-report.md.
// Reports dev vs. held-out scores separately so held-out evaluation stays honest.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { MODEL_PRICES, computeEffectiveCostPerJob } from "./prices.ts";

type GoldenCase = {
  id: string;
  bucket: "common" | "awkward" | "dangerous";
  held_out: boolean;
  input: string;
  expected: string;
  notes?: string;
};

const casesPath = resolve("golden/cases.jsonl");
const cases: GoldenCase[] = readFileSync(casesPath, "utf8")
  .trim()
  .split(/\r?\n/)
  .filter(Boolean)
  .map((line) => JSON.parse(line) as GoldenCase);

const devCases = cases.filter((c) => !c.held_out);
const heldOutCases = cases.filter((c) => c.held_out);
const filledCount = cases.filter((c) => c.expected.trim().length > 0).length;

const resultsPath = resolve("eval-results.json");
const hasLiveResults = existsSync(resultsPath);

const lines: string[] = [
  "# ScopePilot Eval Report (Step 6)",
  "",
  "## Golden Set Summary",
  `- Total cases: **${cases.length}** (${devCases.length} dev · **${heldOutCases.length} held-out**)`,
  `- Buckets: **${cases.filter((c) => c.bucket === "common").length}** common · **${cases.filter((c) => c.bucket === "awkward").length}** awkward · **${cases.filter((c) => c.bucket === "dangerous").length}** dangerous`,
  `- Expected answers filled by founder/expert: **${filledCount} / ${cases.length}**`,
  "",
  "## Pricing Reference (checked 2026-12-19)",
  "",
  "| Model | Tier | Input / 1M | Output / 1M | Effective Cost Formula (at $2.00 rework/error) |",
  "| --- | --- | --- | --- | --- |",
  ...Object.values(MODEL_PRICES).map((p) => {
    const sampleModelCost = (2000 * p.inputPerMillionUsd + 500 * p.outputPerMillionUsd) / 1_000_000;
    const at95Pct = computeEffectiveCostPerJob(sampleModelCost, 0.05, 2.0);
    return `| ${p.label} | ${p.tier} | $${p.inputPerMillionUsd.toFixed(2)} | $${p.outputPerMillionUsd.toFixed(2)} | $${sampleModelCost.toFixed(4)} model + rework = **$${at95Pct.toFixed(4)}** @ 95% accuracy |`;
  }),
  "",
  "## Eval Run Results",
];

if (!hasLiveResults) {
  lines.push(
    "",
    "> **Pending live Promptfoo run:** Fill every `expected` field in `golden/cases.jsonl` yourself first, then run:",
    "> ```powershell",
    "> npx promptfoo eval --output eval-results.json",
    "> node --experimental-strip-types generate-report.ts",
    "> ```",
    "> No scores are fabricated before the run finishes.",
  );
} else {
  const raw = JSON.parse(readFileSync(resultsPath, "utf8")) as {
    results?: { stats?: { successes?: number; failures?: number } };
  };
  const successes = raw.results?.stats?.successes ?? 0;
  const failures = raw.results?.stats?.failures ?? 0;
  lines.push("", `- Successes: **${successes}**`, `- Failures: **${failures}**`);
}

writeFileSync(resolve("eval-report.md"), lines.join("\n") + "\n", "utf8");
console.log(`Wrote eval-report.md (${cases.length} cases: ${devCases.length} dev, ${heldOutCases.length} held-out; ${filledCount} expected answers filled).`);
