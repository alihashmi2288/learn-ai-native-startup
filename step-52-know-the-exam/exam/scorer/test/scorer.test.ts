import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  DIAGNOSTIC_DOMAIN_COUNTS,
  drawDiagnosticQuestions,
  isAnswerCorrect,
  parseReadmeAnswerKey,
  parseUserAnswers,
  scorePracticeAnswers,
  type AnswerKeyEntry,
} from "../src/scorer.ts";

describe("PCSF-F Scorer (Step 52)", () => {
  it("matches choose-one keys and choose-two keys in any order (rejects partial)", () => {
    assert.equal(isAnswerCorrect(["B"], ["B"]), true);
    assert.equal(isAnswerCorrect(["B"], ["b"]), true);
    assert.equal(isAnswerCorrect(["B"], ["C"]), false);
    assert.equal(isAnswerCorrect(["A", "C"], ["C", "A"]), true);
    assert.equal(isAnswerCorrect(["A", "C"], ["A"]), false);
    assert.equal(isAnswerCorrect(["A", "C"], ["A", "B"]), false);
  });

  it("extracts choose-one and choose-two keys from ### Answers markdown", () => {
    const md = [
      "## Practice",
      "### Answers",
      "**1. D.** Explanation. *Domain 8, Scaling (8.1 The Founder Bottleneck).* Re-read.",
      "**2. A, C.** Explanation. *Domain 4, Building (4.7 Multi-Tenant Data).* Re-read.",
    ].join("\n");
    const parsed = parseReadmeAnswerKey(46, md);
    assert.equal(parsed.length, 2);
    assert.deepEqual(parsed[0], { step: 46, number: 1, key: ["D"], domain: 8, objective: "8.1" });
    assert.deepEqual(parsed[1], { step: 46, number: 2, key: ["A", "C"], domain: 4, objective: "4.7" });
  });

  it("reports missing steps and malformed lines without guessing", () => {
    const keys: AnswerKeyEntry[] = [
      { step: 1, number: 1, key: ["B"], domain: 1, objective: "1.1" },
      { step: 2, number: 1, key: ["C"], domain: 4, objective: "4.2" },
    ];
    const userText = [
      "# My answers",
      "1.1: B",
      "bad line here",
      "1.2: Z",
    ].join("\n");

    const parsed = parseUserAnswers(userText);
    assert.equal(parsed.answers.length, 1);
    assert.equal(parsed.malformed.length, 2);

    const summary = scorePracticeAnswers(keys, userText, [1, 2]);
    assert.equal(summary.correctCount, 1);
    assert.equal(summary.answeredCount, 1);
    assert.deepEqual(summary.missingSteps, [2]);
    assert.equal(summary.malformedLines.length, 2);
  });

  it("draws exactly 35 diagnostic questions matching guide domain counts (2,4,2,17,3,2,4,1)", () => {
    const totalNeeded = Object.values(DIAGNOSTIC_DOMAIN_COUNTS).reduce((a, b) => a + b, 0);
    assert.equal(totalNeeded, 35);

    const pool: AnswerKeyEntry[] = [];
    for (let d = 1; d <= 8; d++) {
      for (let i = 1; i <= 25; i++) {
        pool.push({ step: d, number: i, key: ["A"], domain: d, objective: `${d}.1` });
      }
    }
    const drawA = drawDiagnosticQuestions(pool, 42);
    const drawB = drawDiagnosticQuestions(pool, 42);
    assert.equal(drawA.length, 35);
    assert.deepEqual(drawA, drawB); // deterministic by seed

    for (let d = 1; d <= 8; d++) {
      assert.equal(drawA.filter((q) => q.domain === d).length, DIAGNOSTIC_DOMAIN_COUNTS[d]);
    }
  });
});
