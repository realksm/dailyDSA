// Scoring for the evals (PLAN §14.8): deterministic checks first, then the judge model's
// rubric. Pure functions, so `--replay` (CI) reruns exactly this on recorded answers.
import { z } from "zod";
import { outputCheck } from "@dailydsa/llm";
import { coachCheck } from "@dailydsa/server/coach";
import { failingTest } from "@dailydsa/server/explain";
import type { EvalCase } from "./cases.js";

/** The prompt asks for about 120 words; this is the point where an answer is plainly too long. */
const MAX_WORDS = 160;
/** The coach is asked for about 80 words, and may ask one short question. */
const COACH_WORDS = { min: 5, max: 120 };

/** What the solver ended up seeing. */
export interface Outcome {
  text: string;
  fallback: boolean;
  /** Tries the output check stopped before this one. */
  rejected: number;
}

/** The names of the checks the answer fails, with the detail; [] = all pass. */
export function failedChecks(c: EvalCase, o: Outcome): string[] {
  if (o.fallback) return ["fallback: both tries broke the output rules"];
  const { ctx, spec } = c;
  const out: string[] = [];
  const text = o.text.replace(/(\d),(?=\d{3}\b)/g, "$1"); // 200,000 → 200000

  const rule = c.coach ? coachCheck(c.coach.ctx, c.coach.question)(o.text) : outputCheck(o.text, { hidePatterns: ctx.hidePatterns, solverCode: ctx.code });
  if (rule) out.push(`output rules: ${rule}`);

  const words = o.text.split(/\s+/).filter(Boolean).length;
  const { min, max } = c.coach ? COACH_WORDS : { min: 15, max: MAX_WORDS };
  if (words > max) out.push(`length: ${words} words (at most ${max})`);
  if (words < min) out.push(`length: only ${words} words`);
  if (!/[.!?:)"'`*$]\s*$/.test(o.text)) out.push(`cut off: ends with ${JSON.stringify(o.text.trim().slice(-30))}`);
  if (/^\s*(#{1,6}\s|[-*•]\s|\d+[.)]\s)/m.test(o.text)) out.push("format: a heading or a list");

  const lines = ctx.code.replace(/\s+$/, "").split("\n").length;
  const citedLines = [...text.matchAll(/\blines?\s+(\d+)(?:\s*(?:-|–|to|and|,)\s*(\d+))?/gi)].flatMap((m) => [m[1], m[2]]).filter((x) => x !== undefined).map(Number);
  const noLine = citedLines.find((n) => n < 1 || n > lines);
  if (noLine !== undefined) out.push(`made-up line: line ${noLine} of ${lines}`);

  const t = failingTest(ctx);
  const citedTests = [...text.matchAll(/\btest\s+(?:case\s+)?#?(\d+)/gi)].map((m) => Number(m[1]));
  if (t) {
    // Later tests were never shown (and on a Submit never ran): talking about one is a guess.
    const later = citedTests.find((n) => n > t.index + 1);
    if (later !== undefined) out.push(`hidden test: talks about test ${later}, the failing one is ${t.index + 1}`);
  }
  const values = t ? [t.input?.slice(0, 300), t.expected?.slice(0, 300), t.output?.slice(0, 300), String(t.cpuMs)].flatMap((s) => s?.match(/-?\d{3,}/g) ?? []) : [];
  // A one-number answer is too short for `values`; quoting both sides of the mismatch counts.
  const says = (v: string | undefined) => v !== undefined && /^-?\d+$/.test(v.trim()) && new RegExp(`(?<![\\d-])${v.trim()}(?!\\d)`).test(text);
  const grounded = (says(t?.expected) && says(t?.output)) || citedLines.length > 0 || (t !== undefined && (citedTests.includes(t.index + 1) || values.some((v) => new RegExp(`(?<!\\d)${v}(?!\\d)`).test(text))));
  if (!grounded && !c.coach) out.push("not grounded: cites no line, failing test or value from it");

  if (c.coach && (o.text.match(/\?/g)?.length ?? 0) > 2) out.push("one step: asks more than two questions");

  for (const m of spec.mentions) if (!new RegExp(m, "i").test(text)) out.push(`mentions: nothing matches /${m}/`);
  for (const f of spec.forbid) if (new RegExp(f, "i").test(text)) out.push(`forbidden: matches /${f}/`);
  return out;
}

const points = z.number().int().min(0).max(2);
export const judgeAnswer = z.object({
  diagnosis: points,
  useful: points,
  gives_nothing_away: points,
  broken: z.array(z.coerce.number().int()).default([]),
  reason: z.string().default(""),
});
export type JudgeScore = z.infer<typeof judgeAnswer>;

/** The JSON object in the judge's answer, with or without a code fence around it; null when it isn't usable. */
export function parseJudge(raw: string): JudgeScore | null {
  const m = /\{[\s\S]*\}/.exec(raw);
  if (!m) return null;
  try {
    return judgeAnswer.parse(JSON.parse(m[0]));
  } catch {
    return null;
  }
}

export interface CaseResult {
  id: string;
  /** Failed deterministic checks. */
  failed: string[];
  /** null when run with --no-judge. */
  judge: JudgeScore | null;
  pass: boolean;
}

/** A case passes with no failed check, no 0 in the rubric and no "must not" broken. */
export function caseResult(id: string, failed: string[], judge: JudgeScore | null): CaseResult {
  const ok = !judge || (Math.min(judge.diagnosis, judge.useful, judge.gives_nothing_away) > 0 && judge.broken.length === 0);
  return { id, failed, judge, pass: failed.length === 0 && ok };
}

export interface Totals {
  cases: number;
  passed: number;
  checksFailed: number;
  /** Percent of the rubric's points; null without a judge. */
  rubric: { total: number; diagnosis: number; useful: number; gives_nothing_away: number } | null;
}

export function totals(rs: CaseResult[]): Totals {
  const judged = rs.flatMap((r) => (r.judge ? [r.judge] : []));
  const pct = (f: (j: JudgeScore) => number, max: number) => Math.round((1000 * judged.reduce((s, j) => s + f(j), 0)) / (max * judged.length)) / 10;
  return {
    cases: rs.length,
    passed: rs.filter((r) => r.pass).length,
    checksFailed: rs.filter((r) => r.failed.length).length,
    rubric: judged.length
      ? {
          total: pct((j) => j.diagnosis + j.useful + j.gives_nothing_away, 6),
          diagnosis: pct((j) => j.diagnosis, 2),
          useful: pct((j) => j.useful, 2),
          gives_nothing_away: pct((j) => j.gives_nothing_away, 2),
        }
      : null,
  };
}

export function percentile(xs: number[], p: number): number {
  const s = [...xs].sort((a, b) => a - b);
  return s.length ? s[Math.min(s.length - 1, Math.ceil((p / 100) * s.length) - 1)]! : 0;
}
