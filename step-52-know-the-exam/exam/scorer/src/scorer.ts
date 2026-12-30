import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

/**
 * Step 52 — PCSF-F Practice Answer Scorer & Seeded 35-Question Diagnostic Drawer
 * Zero external runtime dependencies — runs natively on Node 24 (`node --test`).
 * Never answers questions on its own; strictly parses keys & compares user submissions.
 */

export interface AnswerKeyEntry {
  readonly step: number;
  readonly number: number;
  readonly key: readonly string[]; // sorted uppercase letters (length 1 or 2)
  readonly domain: number; // 1..8
  readonly objective: string; // e.g. "4.7"
}

export interface ParsedUserAnswerLine {
  readonly step: number;
  readonly number: number;
  readonly letters: readonly string[];
}

export interface MalformedLineError {
  readonly lineNumber: number;
  readonly raw: string;
  readonly reason: string;
}

export interface ScoreSummary {
  readonly totalQuestions: number;
  readonly answeredCount: number;
  readonly correctCount: number;
  readonly missingSteps: readonly number[];
  readonly malformedLines: readonly MalformedLineError[];
  readonly byDomain: Readonly<Record<number, { readonly correct: number; readonly total: number }>>;
  readonly byObjective: Readonly<Record<string, { readonly correct: number; readonly total: number }>>;
}

export const DIAGNOSTIC_DOMAIN_COUNTS: Readonly<Record<number, number>> = Object.freeze({
  1: 2,
  2: 4,
  3: 2,
  4: 17,
  5: 3,
  6: 2,
  7: 4,
  8: 1,
}); // Total = 35

export function normalizeLetters(raw: readonly string[]): string[] {
  return [...new Set(raw.map((s) => s.trim().toUpperCase()).filter(Boolean))].sort();
}

/** Exact match only: choose-two is right ONLY when BOTH letters match (any order). */
export function isAnswerCorrect(expected: readonly string[], submitted: readonly string[]): boolean {
  const e = normalizeLetters(expected);
  const s = normalizeLetters(submitted);
  if (e.length !== s.length) return false;
  return e.every((letter, idx) => letter === s[idx]);
}

/**
 * Parses `### Answers` inside one step README.md.
 * Expected format per line: `**N. K.**` or `**N. B, D.**` followed by `*Domain d, ... (x.y ...).*`
 */
export function parseReadmeAnswerKey(step: number, markdown: string): AnswerKeyEntry[] {
  const idx = markdown.indexOf("### Answers");
  if (idx === -1) return [];
  const section = markdown.slice(idx);
  const entries: AnswerKeyEntry[] = [];
  const re = /^\*\*(\d+)\.\s+([A-D](?:,\s*[A-D])?)\.\*\*.*?\*Domain\s+(\d+),.*?\((\d+\.\d+)\s+/gm;
  for (const match of section.matchAll(re)) {
    const num = Number(match[1]);
    const keyRaw = match[2] ?? "";
    const domain = Number(match[3]);
    const objective = match[4] ?? "";
    const key = normalizeLetters(keyRaw.split(","));
    if (Number.isInteger(num) && Number.isInteger(domain) && key.length >= 1 && objective) {
      entries.push(Object.freeze({ step, number: num, key, domain, objective }));
    }
  }
  return entries;
}

/**
 * Parses user answer lines in the format `step.question: A` or `step.question: B, D`.
 * Malformed lines are REPORTED (never silently guessed or dropped).
 */
export function parseUserAnswers(text: string): {
  readonly answers: readonly ParsedUserAnswerLine[];
  readonly malformed: readonly MalformedLineError[];
} {
  const answers: ParsedUserAnswerLine[] = [];
  const malformed: MalformedLineError[] = [];
  const lines = text.split(/\r?\n/);

  lines.forEach((rawLine, idx) => {
    const trimmed = rawLine.trim();
    if (!trimmed || trimmed.startsWith("#") || trimmed.startsWith(">") || trimmed.startsWith("-")) {
      return;
    }
    const m = /^(\d+)\.(\d+)\s*:\s*([A-Da-d](?:\s*,\s*[A-Da-d])*)$/.exec(trimmed);
    if (!m) {
      malformed.push({
        lineNumber: idx + 1,
        raw: trimmed,
        reason: "Expected format 'step.question: A' or 'step.question: B, D'",
      });
      return;
    }
    answers.push({
      step: Number(m[1]),
      number: Number(m[2]),
      letters: normalizeLetters((m[3] ?? "").split(",")),
    });
  });

  return { answers, malformed };
}

/** Scores all parsed user answers against extracted README keys, reporting missing steps explicitly. */
export function scorePracticeAnswers(
  keys: readonly AnswerKeyEntry[],
  userText: string,
  expectedSteps: readonly number[] = Array.from({ length: 51 }, (_, i) => i + 1)
): ScoreSummary {
  const { answers, malformed } = parseUserAnswers(userText);
  const answerMap = new Map<string, readonly string[]>();
  const answeredSteps = new Set<number>();
  for (const a of answers) {
    answerMap.set(`${a.step}.${a.number}`, a.letters);
    answeredSteps.add(a.step);
  }

  const missingSteps = expectedSteps.filter((st) => !answeredSteps.has(st));
  const byDomain: Record<number, { correct: number; total: number }> = {};
  const byObjective: Record<string, { correct: number; total: number }> = {};
  let answeredCount = 0;
  let correctCount = 0;

  for (const entry of keys) {
    const dom = (byDomain[entry.domain] ??= { correct: 0, total: 0 });
    const obj = (byObjective[entry.objective] ??= { correct: 0, total: 0 });
    dom.total += 1;
    obj.total += 1;

    const submitted = answerMap.get(`${entry.step}.${entry.number}`);
    if (submitted) {
      answeredCount += 1;
      if (isAnswerCorrect(entry.key, submitted)) {
        correctCount += 1;
        dom.correct += 1;
        obj.correct += 1;
      }
    }
  }

  return {
    totalQuestions: keys.length,
    answeredCount,
    correctCount,
    missingSteps,
    malformedLines: malformed,
    byDomain,
    byObjective,
  };
}

/** Deterministic PRNG (Mulberry32) for seeded diagnostic draws. */
function mulberry32(seed: number): () => number {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

/** Draws 35 questions matching DIAGNOSTIC_DOMAIN_COUNTS (2, 4, 2, 17, 3, 2, 4, 1). */
export function drawDiagnosticQuestions(
  keys: readonly AnswerKeyEntry[],
  seed: number
): readonly AnswerKeyEntry[] {
  const rand = mulberry32(seed);
  const picked: AnswerKeyEntry[] = [];

  for (let domain = 1; domain <= 8; domain++) {
    const need = DIAGNOSTIC_DOMAIN_COUNTS[domain] ?? 0;
    const pool = keys.filter((k) => k.domain === domain);
    const shuffled = [...pool];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      const tmp = shuffled[i];
      shuffled[i] = shuffled[j]!;
      shuffled[j] = tmp!;
    }
    if (shuffled.length < need) {
      throw new Error(`INSUFFICIENT_POOL_FOR_DOMAIN_${domain}: need ${need}, have ${shuffled.length}`);
    }
    picked.push(...shuffled.slice(0, need));
  }

  return picked;
}

/** Loads all `step-01-*`..`step-51-*` README answer keys from the repository root. */
export function loadAllRepoAnswerKeys(repoRoot: string): AnswerKeyEntry[] {
  const entries: AnswerKeyEntry[] = [];
  const dirs = readdirSync(repoRoot, { withFileTypes: true })
    .filter((d) => d.isDirectory() && /^step-(0[1-9]|[1-4]\d|5[01])-/.test(d.name))
    .sort((a, b) => a.name.localeCompare(b.name));

  for (const dir of dirs) {
    const stepNum = Number(dir.name.slice(5, 7));
    const md = readFileSync(join(repoRoot, dir.name, "README.md"), "utf8");
    entries.push(...parseReadmeAnswerKey(stepNum, md));
  }
  return entries;
}
