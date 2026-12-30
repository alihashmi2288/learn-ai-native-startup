import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { loadAllRepoAnswerKeys, scorePracticeAnswers, drawDiagnosticQuestions } from "./scorer.ts";

const cmd = process.argv[2] ?? "score";
const repoRoot = resolve(import.meta.dirname, "../../../..");
const keys = loadAllRepoAnswerKeys(repoRoot);

if (cmd === "draw") {
  const seed = Number(process.argv[3] ?? "2026");
  const drawn = drawDiagnosticQuestions(keys, seed);
  console.log(`Seed ${seed}: drew ${drawn.length} diagnostic questions across Domains 1-8.`);
  drawn.forEach((q, idx) => {
    console.log(`${idx + 1}. step-${String(q.step).padStart(2, "0")} Q${q.number} [D${q.domain} ${q.objective}]`);
  });
} else {
  const answersPath = resolve(import.meta.dirname, "../../my-answers.md");
  if (!existsSync(answersPath)) {
    console.log(`Loaded ${keys.length} answer keys across Steps 01-51. Create exam/my-answers.md to score individual lines.`);
    process.exit(0);
  }
  const userText = readFileSync(answersPath, "utf8");
  const summary = scorePracticeAnswers(keys, userText);
  console.log(JSON.stringify(summary, null, 2));
}
