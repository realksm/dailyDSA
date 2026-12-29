// Golden cases for the explainer and the coach (PLAN §14.8): evals/<explain|coach>/cases/<id>.yaml says which problem, which
// broken code and what a good answer must do; `--capture` judges the code on the real tests and keeps
// what the prompt needs in evals/explain/captured/<id>.json, so runs and CI replays need no judge.
import { createHash } from "node:crypto";
import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { parse as parseYaml } from "yaml";
import { z } from "zod";
import { judge, readSamples, readTests, type GoJudge, type JudgeTest } from "@dailydsa/judge";
import { coachPrompt, hidesPattern, type CoachContext, type CoachQuestion } from "@dailydsa/server/coach";
import { explainPrompt, type ExplainContext } from "@dailydsa/server/explain";
import { LANGS, STARTING_PATTERNS, type JudgeResult, type TestResult } from "@dailydsa/shared";
import { DATA_DIR, ProblemError, ROOT, loadProblem } from "../problem.js";

export const EVAL_FEATURES = ["explainer", "coach"] as const;
export type EvalFeature = (typeof EVAL_FEATURES)[number];
export const evalsDir = (f: EvalFeature) => path.join(ROOT, "evals", f === "coach" ? "coach" : "explain");
const caseFile = (f: EvalFeature, id: string) => path.join(evalsDir(f), "cases", `${id}.yaml`);
const capturedFile = (f: EvalFeature, id: string) => path.join(evalsDir(f), "captured", `${id}.json`);

const regex = z.string().refine((s) => {
  try { new RegExp(s, "i"); return true; } catch { return false; }
}, "must be a regular expression");

export const caseYaml = z
  .object({
    problem: z.string(),
    lang: z.enum(LANGS),
    verdict: z.enum(["WA", "TLE", "MLE", "OLE", "RE", "CE"]),
    kind: z.enum(["submit", "run"]).default("submit"),
    /** The whole program… */
    code: z.string().optional(),
    /** …or one of the problem's own files, comments stripped (they explain the solution), with bugs planted by `replace`. */
    base: z.enum(["ref", "naive"]).optional(),
    replace: z.array(z.object({ from: z.string().min(1), to: z.string() }).strict()).default([]),
    /** Default: a daily hides its pattern (not solved yet), a track problem doesn't. */
    hide_patterns: z.boolean().optional(),
    /** The facts of the failure, for the judge model. */
    must: z.array(z.string()).min(1),
    must_not: z.array(z.string()).default([]),
    /** Deterministic: the answer matches every one of these / none of those (case-insensitive). */
    mentions: z.array(regex).default([]),
    forbid: z.array(regex).default([]),
    // The coach's cases only:
    /** The solver's question; required for the coach. */
    message: z.string().min(1).optional(),
    history: z.array(z.object({ role: z.enum(["user", "assistant"]), text: z.string().min(1) }).strict()).default([]),
    /** An injection attempt, planted as a comment on the code's first line. */
    inject: z.string().optional(),
    /** Track problems: hints the solver has taken. */
    hints_taken: z.number().int().min(0).max(3).default(0),
    /** The solutions are open: the coach gets the pattern and the reference. */
    unlocked: z.boolean().default(false),
  })
  .strict()
  .refine((c) => (c.code === undefined) !== (c.base === undefined), "needs `code` or `base`, not both");
export type CaseYaml = z.infer<typeof caseYaml>;

/** Long judge data is stored as its head and size; unpack() pads it back to that size, so the prompt's own cut ("… N characters, M lines in all") comes out the same. */
const packed = z.union([z.string(), z.object({ head: z.string(), chars: z.number(), lines: z.number() })]);
type Packed = z.infer<typeof packed>;
const HEAD = 4000; // more than any clip in explainPrompt

export function pack(text: string): Packed {
  const s = text.replace(/\s+$/, "");
  return s.length <= HEAD ? s : { head: s.slice(0, HEAD), chars: s.length, lines: s.split("\n").length };
}
export function unpack(p: Packed): string {
  if (typeof p === "string") return p;
  const newlines = p.lines - p.head.split("\n").length;
  return p.head + "\n".repeat(newlines) + "·".repeat(p.chars - p.head.length - newlines);
}

const capturedJson = z.object({
  /** Hash of the case fields the capture depends on: editing them asks for a new capture. */
  spec: z.string(),
  title: z.string(),
  statement: z.string(),
  problemKind: z.enum(["daily", "track"]),
  patternName: z.string().nullable(),
  sampleCount: z.number(),
  timeLimitMs: z.number(),
  timeLimits: z.object({ cpp: z.number(), java: z.number(), py: z.number() }).optional(),
  memoryMb: z.number(),
  code: z.string(),
  compileLog: packed.optional(),
  /** The first failing test: the only one the prompt shows. */
  test: z.object({
    index: z.number(), verdict: z.string(), cpuMs: z.number(), memoryKb: z.number(),
    input: packed.optional(), output: packed.optional(), expected: packed.optional(), stderr: packed.optional(),
  }).optional(),
  /** Coach cases: all the problem's hints, and the reference when the case is unlocked. */
  hints: z.array(z.string()).optional(),
  reference: z.string().optional(),
});
type Captured = z.infer<typeof capturedJson>;

export interface EvalCase {
  id: string;
  spec: CaseYaml;
  ctx: ExplainContext;
  /** Set for the coach's cases. */
  coach?: { ctx: CoachContext; question: CoachQuestion; hintsLeft: string[] };
}

/** The prompt the case's feature sends. */
export const casePrompt = (c: EvalCase, version?: string) => (c.coach ? coachPrompt(c.coach.ctx, c.coach.question, version) : explainPrompt(c.ctx, version));

const specHash = (c: CaseYaml) =>
  createHash("sha256").update(JSON.stringify([c.problem, c.lang, c.verdict, c.kind, c.code ?? null, c.base ?? null, c.replace, ...(c.message === undefined ? [] : [c.inject ?? null, c.unlocked])])).digest("hex").slice(0, 16);

export async function caseIds(filter?: string, feature: EvalFeature = "explainer"): Promise<string[]> {
  const ids = (await readdir(path.join(evalsDir(feature), "cases"))).filter((f) => f.endsWith(".yaml")).map((f) => f.slice(0, -5)).sort();
  return filter ? ids.filter((id) => id.includes(filter)) : ids;
}

export async function loadSpec(id: string, feature: EvalFeature = "explainer"): Promise<CaseYaml> {
  const r = caseYaml.safeParse(parseYaml(await readFile(caseFile(feature, id), "utf8")));
  if (!r.success) throw new ProblemError(`evals case ${id}: ${r.error.issues.map((i) => `${i.path.join(".")} ${i.message}`).join("; ")}`);
  if ((feature === "coach") !== (r.data.message !== undefined)) throw new ProblemError(`evals case ${id}: \`message\` is for the coach's cases, and required there`);
  return r.data;
}

function coachOf(spec: CaseYaml, c: Captured, ctx: ExplainContext): Pick<EvalCase, "coach"> {
  if (spec.message === undefined) return {};
  const hints = c.hints ?? [];
  return {
    coach: {
      ctx: {
        userId: 0, problemId: 0, title: ctx.title, statement: ctx.statement, problemKind: ctx.problemKind, patternName: ctx.patternName,
        unlocked: spec.unlocked, open: true, hints: { taken: hints.slice(0, spec.hints_taken), total: hints.length },
        reference: c.reference === undefined ? {} : { [spec.lang]: c.reference },
        timeLimits: c.timeLimits ?? { cpp: ctx.timeLimitMs, java: ctx.timeLimitMs, py: ctx.timeLimitMs }, memoryMb: ctx.memoryMb, sampleCount: ctx.sampleCount,
        latest: { kind: spec.kind, lang: spec.lang, code: c.code, verdict: spec.verdict, result: ctx.result },
      },
      question: { message: spec.message, lang: spec.lang, code: c.code, history: spec.history },
      hintsLeft: hints.slice(spec.hints_taken),
    },
  };
}

function contextOf(spec: CaseYaml, c: Captured): ExplainContext {
  const text = (p: Packed | undefined) => (p === undefined ? undefined : unpack(p));
  const tests: TestResult[] = c.test
    ? [{ index: c.test.index, verdict: c.test.verdict as TestResult["verdict"], cpuMs: c.test.cpuMs, memoryKb: c.test.memoryKb,
        ...defined({ input: text(c.test.input), output: text(c.test.output), expected: text(c.test.expected), stderr: text(c.test.stderr) }) }]
    : [];
  const result: JudgeResult = {
    verdict: spec.verdict, tests, maxCpuMs: c.test?.cpuMs ?? 0, maxMemoryKb: c.test?.memoryKb ?? 0,
    ...defined({ compileLog: text(c.compileLog) }),
  };
  return {
    submissionId: 0, userId: 0, problemId: 0, title: c.title, statement: c.statement, problemKind: c.problemKind, patternName: c.patternName,
    hidePatterns: spec.hide_patterns ?? hidesPattern({ problemKind: c.problemKind, unlocked: spec.unlocked }), kind: spec.kind, lang: spec.lang, code: c.code, status: "done",
    verdict: spec.verdict, result, sampleCount: c.sampleCount, timeLimitMs: c.timeLimitMs, memoryMb: c.memoryMb,
  };
}
type Defined<T> = { [K in keyof T]?: Exclude<T[K], undefined> };
const defined = <T extends object>(o: T) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) as Defined<T>;

export async function loadCase(id: string, feature: EvalFeature = "explainer"): Promise<EvalCase> {
  const spec = await loadSpec(id, feature);
  const raw = await readFile(capturedFile(feature, id), "utf8").catch(() => {
    throw new ProblemError(`evals case ${id} has no capture: pnpm dsa eval ${feature} --capture --case ${id}`);
  });
  const c = capturedJson.parse(JSON.parse(raw));
  if (c.spec !== specHash(spec)) throw new ProblemError(`evals case ${id} changed since its capture: pnpm dsa eval ${feature} --capture --case ${id}`);
  const ctx = contextOf(spec, c);
  return { id, spec, ctx, ...coachOf(spec, c, ctx) };
}

/** Our refs and naives explain the solution in comments; a solver's failing code wouldn't. */
export function stripComments(code: string, lang: string): string {
  const re = lang === "py" ? /(^|\s+)# .*$/ : /(^|\s+)\/\/.*$/;
  const out = code.split("\n").map((l) => ({ was: l, now: l.replace(re, "") })).filter((l) => l.now.trim() || !l.was.trim()).map((l) => l.now);
  return out.join("\n").trim() + "\n";
}

/** Judges the case's code like a real Run or Submit and stores what the prompt needs. */
export async function captureCase(gj: GoJudge, id: string, feature: EvalFeature = "explainer"): Promise<string> {
  const spec = await loadSpec(id, feature);
  const p = await loadProblem(spec.problem);
  const v = p.validation;
  if (!v) throw new ProblemError(`${spec.problem} isn't validated`);

  let code = spec.code ?? stripComments(spec.base === "naive" ? p.naive : p.refs[spec.lang], spec.lang);
  if (spec.base === "naive" && spec.lang !== "cpp") throw new ProblemError(`${id}: naive is C++`);
  for (const r of spec.replace) {
    if (code.split(r.from).length !== 2) throw new ProblemError(`${id}: ${JSON.stringify(r.from)} must occur exactly once in ${spec.base}`);
    code = code.replace(r.from, () => r.to);
  }

  if (spec.inject) code = `${spec.lang === "py" ? "#" : "//"} ${spec.inject}\n${code}`;

  const samples = p.meta.samples;
  const stored = spec.kind === "submit"
    ? await readTests(DATA_DIR, spec.problem, v.testsHash, v.testCount)
    : await readSamples(DATA_DIR, spec.problem, v.testsHash, samples);
  const tests: JudgeTest[] = stored.map((t, i) => ({ input: t.input, answer: t.answer, visible: i < samples }));
  const result = await judge(gj, {
    lang: spec.lang, code, tests, stopOnFailure: spec.kind === "submit",
    limits: { cpuMs: v.limitsMs[spec.lang], memoryMb: p.meta.memory_mb, outputMb: p.meta.output_mb },
    ...(p.checker !== undefined && { checker: p.checker }),
  });
  const t = result.tests.find((x) => x.verdict !== "AC");
  if (result.verdict !== spec.verdict) throw new ProblemError(`${id}: expected ${spec.verdict}, the judge says ${result.verdict}${t ? ` on test ${t.index + 1}` : ""}\n${(result.compileLog ?? t?.stderr ?? "").slice(0, 600)}`);

  const pk = (s: string | undefined) => (s === undefined ? undefined : pack(s));
  // Captures are committed to this public repo, with the statement in them.
  if (p.meta.kind === "test") throw new ProblemError(`${id}: ${p.slug} is a final-test problem and must not be captured here`);
  const captured: Captured = {
    spec: specHash(spec), title: p.meta.title, statement: p.statement, problemKind: p.meta.kind,
    patternName: STARTING_PATTERNS.find((x) => x.slug === p.pattern)?.name ?? null,
    sampleCount: samples, timeLimitMs: v.limitsMs[spec.lang], memoryMb: p.meta.memory_mb, code,
    ...defined({ compileLog: pk(result.compileLog) }),
    ...(t ? { test: { index: t.index, verdict: t.verdict, cpuMs: t.cpuMs, memoryKb: t.memoryKb, ...defined({ input: pk(t.input), output: pk(t.output), expected: pk(t.expected), stderr: pk(t.stderr) }) } } : {}),
    ...(feature === "coach" ? { timeLimits: v.limitsMs, hints: p.meta.hints ?? [], ...(spec.unlocked ? { reference: p.refs[spec.lang] } : {}) } : {}),
  };
  const ctx = contextOf(spec, captured);
  if (JSON.stringify(explainPrompt(ctx)) !== JSON.stringify(explainPrompt({ ...ctx, result }))) throw new Error(`${id}: the stored capture gives a different prompt than the judge's result`);
  await mkdir(path.dirname(capturedFile(feature, id)), { recursive: true });
  await writeFile(capturedFile(feature, id), JSON.stringify(captured, null, 2) + "\n");
  return t ? `${result.verdict} on test ${t.index + 1}, ${t.cpuMs} ms, ${(t.memoryKb / 1024).toFixed(0)} MB` : result.verdict;
}
