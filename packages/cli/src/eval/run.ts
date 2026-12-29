// Runs the explainer or the coach over its golden cases, live or from a recording, through the same
// streamExplanation / streamCoach the site uses (output check, regenerate once, fallback).
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { z } from "zod";
import { createGateway, FakeAdapter, MemoryLlmStore, ProviderError, type Adapter, type LlmConfig, type Thinking, type Usage } from "@dailydsa/llm";
import { streamCoach, type CoachEvent } from "@dailydsa/server/coach";
import { streamExplanation, type ExplainEvent } from "@dailydsa/server/explain";
import { ROOT } from "../problem.js";
import { casePrompt, EVAL_FEATURES, evalsDir, type EvalCase, type EvalFeature } from "./cases.js";
import { caseResult, failedChecks, judgeAnswer, parseJudge, type CaseResult, type JudgeScore, type Outcome } from "./score.js";

export const JUDGE_PROMPT_VERSION = "v1";
const safe = (model: string) => model.replace(/[^\w.-]+/g, "_");
const recordingsDir = (f: EvalFeature) => path.join(evalsDir(f), "recordings");
const featureOf = (c: EvalCase): EvalFeature => (c.coach ? "coach" : "explainer");

const usageJson = z.object({ inputTokens: z.number(), cachedInputTokens: z.number(), outputTokens: z.number(), thinkingTokens: z.number() });
const recordedCase = z.object({
  /** Of the prompt the answer was given to: a changed prompt needs a new recording. */
  promptHash: z.string(),
  /** The model's raw text per try; a try the output check stopped ends where it was stopped. */
  tries: z.array(z.object({ text: z.string(), firstTokenMs: z.number(), totalMs: z.number() })).min(1),
  usage: usageJson,
  judgeRaw: z.string().nullable(),
  result: z.object({ failed: z.array(z.string()), judge: judgeAnswer.nullable(), pass: z.boolean() }),
});
export type RecordedCase = z.infer<typeof recordedCase>;
export const recordingJson = z.object({
  feature: z.enum(EVAL_FEATURES),
  promptVersion: z.string(),
  provider: z.string(),
  model: z.string(),
  thinking: z.string(),
  judge: z.object({ model: z.string(), thinking: z.string(), promptVersion: z.string() }).nullable(),
  recordedAt: z.string(),
  cases: z.record(z.string(), recordedCase),
});
export type Recording = z.infer<typeof recordingJson>;

export const promptHash = (c: EvalCase, version: string) => createHash("sha256").update(JSON.stringify(casePrompt(c, version))).digest("hex").slice(0, 16);

/** Keeps the raw text and the timing of every answered call (one the provider failed or broke off isn't a try: only the output check's stops are). */
class Tap implements Adapter {
  tries: RecordedCase["tries"] = [];
  readonly provider: string;
  constructor(private readonly inner: Adapter) {
    this.provider = inner.provider;
  }
  async call(...[req, signal, onText]: Parameters<Adapter["call"]>): ReturnType<Adapter["call"]> {
    const t0 = performance.now();
    let text = "";
    let first = 0;
    const since = () => Math.round(performance.now() - t0);
    try {
      return await this.inner.call(req, signal, (d) => {
        if (!text) first = since();
        text += d;
        onText(d);
      });
    } catch (e) {
      if (e instanceof ProviderError) text = "";
      throw e;
    } finally {
      if (text) this.tries.push({ text, firstTokenMs: first, totalMs: since() });
    }
  }
}

/** One case through the feature's own stream; throws when the provider gave no answer. */
async function answer(c: EvalCase, config: LlmConfig, adapter: Adapter, promptVersion: string) {
  const tap = new Tap(adapter);
  const store = new MemoryLlmStore();
  const o: Outcome = { text: "", fallback: false, rejected: 0 };
  let error: string | null = null;
  const send = (e: ExplainEvent | Exclude<CoachEvent, { event: "done" }>) => {
    if (e.event === "text") o.text += e.data;
    else if (e.event === "reset") {
      o.text = "";
      o.rejected++;
    }
    else if (e.event === "done") o.fallback = e.data.fallback;
    else error = `${e.data.code}: ${store.calls.at(-1)?.error ?? e.data.message}`;
  };
  const common = { gateway: createGateway({ config, store, adapter: tap }), signal: new AbortController().signal, promptVersion, send };
  if (c.coach) o.fallback = (await streamCoach({ ...common, ctx: c.coach.ctx, question: c.coach.question })).outcome === "fallback";
  else await streamExplanation({ ...common, ctx: c.ctx });
  if (error) throw new Error(`${c.id}: ${error}`);
  const usage = store.calls.reduce<Usage>((u, x) => ({
    inputTokens: u.inputTokens + x.usage.inputTokens, cachedInputTokens: u.cachedInputTokens + x.usage.cachedInputTokens,
    outputTokens: u.outputTokens + x.usage.outputTokens, thinkingTokens: u.thinkingTokens + x.usage.thinkingTokens,
  }), { inputTokens: 0, cachedInputTokens: 0, outputTokens: 0, thinkingTokens: 0 });
  return { outcome: o, tries: tap.tries, usage };
}

const judgeSystem = new Map<EvalFeature, string>();
function judgePrompt(c: EvalCase, answer: string) {
  const feature = featureOf(c);
  let system = judgeSystem.get(feature);
  if (system === undefined) judgeSystem.set(feature, (system = readFileSync(path.join(ROOT, "prompts", feature === "coach" ? "coach-judge" : "explain-judge", `${JUDGE_PROMPT_VERSION}.md`), "utf8").replace(/\r\n/g, "\n")));
  const { ctx, spec, coach } = c;
  const list = (xs: string[]) => xs.map((x, i) => `${i + 1}. ${x}`).join("\n");
  const content = [
    `<problem title="${ctx.title}">\n${ctx.statement.trim()}\n</problem>`,
    ctx.hidePatterns
      ? `The pattern is hidden: the solver hasn't solved this daily. It is ${ctx.patternName ?? "unknown"}; the tutor wasn't told, and must neither name nor describe it.`
      : `The solver knows this problem's pattern (${ctx.patternName ?? "unknown"}).`,
    ...(coach?.hintsLeft.length ? [`<hints_not_taken>\n${list(coach.hintsLeft)}\n</hints_not_taken>`] : []),
    ...(coach?.question.history.length ? [`<conversation>\n${coach.question.history.map((m) => `${m.role === "user" ? "Solver" : "Coach"}: ${m.text}`).join("\n")}\n</conversation>`] : []),
    `<judge_data>\n${casePrompt(c).messages.at(-1)!.content}\n</judge_data>`,
    `<facts>\n${list(spec.must)}\n</facts>`,
    `<must_not>\n${spec.must_not.length ? list(spec.must_not) : "(none)"}\n</must_not>`,
    `<tutor_answer>\n${answer}\n</tutor_answer>`,
    "Grade the tutor's answer.",
  ].join("\n\n");
  return { system, messages: [{ role: "user" as const, content }] };
}

async function askJudge(c: EvalCase, answer: string, config: LlmConfig, adapter: Adapter): Promise<{ raw: string; score: JudgeScore }> {
  const store = new MemoryLlmStore();
  const gateway = createGateway({ config, store, adapter });
  for (let i = 0; i < 2; i++) {
    const a = await gateway.complete({ feature: featureOf(c), promptVersion: `judge-${JUDGE_PROMPT_VERSION}`, ...judgePrompt(c, answer) }).catch(() => {
      throw new Error(`the judge: ${store.calls.at(-1)?.error}`); // the provider's own words, not the member's message
    });
    const score = parseJudge(a.text);
    if (score) return { raw: a.text, score };
  }
  throw new Error(`${c.id}: the judge model gave no usable JSON twice`);
}

/** An answer and its judge scores, kept in .tmp/evals so an overloaded model costs a rerun of what is missing, not of everything. */
const draft = z.object({ promptHash: z.string(), tries: recordedCase.shape.tries, usage: usageJson, judged: z.record(z.string(), z.string()).default({}) });
export type Draft = z.infer<typeof draft>;
export type Drafts = Record<string, Draft>;
const draftsFile = (feature: EvalFeature, promptVersion: string, model: string, thinking: string) => path.join(ROOT, ".tmp", "evals", `${feature === "coach" ? "coach-" : ""}${promptVersion}-${safe(model)}-${thinking}.json`);

export async function loadDrafts(...key: Parameters<typeof draftsFile>): Promise<Drafts> {
  const raw = await readFile(draftsFile(...key), "utf8").catch(() => "{}");
  return z.record(z.string(), draft).parse(JSON.parse(raw));
}
export async function saveDrafts(d: Drafts, ...key: Parameters<typeof draftsFile>): Promise<void> {
  await mkdir(path.dirname(draftsFile(...key)), { recursive: true });
  await writeFile(draftsFile(...key), JSON.stringify(d, null, 1));
}

/** The feature under test keeps its own model and settings; no budgets (nothing is a member's) and no fallback model (its answer would be scored as this one's). */
function evalConfig(feature: EvalFeature, config: LlmConfig, over: Partial<LlmConfig>, f: Partial<LlmConfig["features"]["explainer"]> = {}): LlmConfig {
  const { dailyTokensPerUser: _d, monthlyBudgetUsd: _m, ...rest } = config;
  const { fallbackModel: _f, ...tested } = config.features[feature];
  return { ...rest, ...over, features: { ...config.features, [feature]: { ...tested, ...f } } };
}

export async function answerCase(c: EvalCase, config: LlmConfig, adapter: Adapter, promptVersion: string): Promise<Draft> {
  const { tries, usage } = await answer(c, evalConfig(featureOf(c), config, { retries: 4, backoffMs: 1000, firstTokenTimeoutMs: 20_000, timeoutMs: 40_000 }), adapter, promptVersion);
  return { promptHash: promptHash(c, promptVersion), tries, usage, judged: {} };
}

export interface JudgeModel {
  model: string;
  thinking: Thinking;
}
export const judgeKey = (j: JudgeModel) => `${j.model}/${j.thinking}/${JUDGE_PROMPT_VERSION}`;

/** The judge's raw answer; parses, or it throws. */
export async function judgeCase(c: EvalCase, answer: string, j: JudgeModel, config: LlmConfig, adapter: Adapter): Promise<string> {
  return (await askJudge(c, answer, evalConfig(featureOf(c), config, { retries: 1, backoffMs: 2000, timeoutMs: 120_000 }, { ...j, maxTokens: 8000 }), adapter)).raw;
}

/** The raw tries through the output check once more: what the solver sees. */
export async function outcomeOf(c: EvalCase, promptVersion: string, tries: RecordedCase["tries"]): Promise<{ outcome: Outcome; calls: number }> {
  const adapter = new FakeAdapter(tries.map((t) => ({ text: t.text, chunks: 8 })));
  const feature = { model: "recorded", thinking: "off" as const, maxTokens: 800 };
  const config: LlmConfig = {
    provider: "gemini", baseUrl: "replay", prices: {}, retries: 0, backoffMs: 1, firstTokenTimeoutMs: 5000, timeoutMs: 5000,
    features: { explainer: feature, coach: feature, review: feature, setter: feature, lesson: feature },
  };
  const { outcome } = await answer(c, config, adapter, promptVersion);
  return { outcome, calls: adapter.calls };
}

export function scoreCase(c: EvalCase, d: Draft, outcome: Outcome, judgeRaw: string | null): RecordedCase {
  const { id: _, ...result } = caseResult(c.id, failedChecks(c, outcome), judgeRaw === null ? null : parseJudge(judgeRaw));
  return { promptHash: d.promptHash, tries: d.tries, usage: d.usage, judgeRaw, result };
}

/** No network: the recorded raw answers go through the output check, the checks and the scoring again. */
export async function runReplay(c: EvalCase, r: Recording, rec: RecordedCase): Promise<{ result: CaseResult; outcome: Outcome; problems: string[] }> {
  const problems: string[] = [];
  if (promptHash(c, r.promptVersion) !== rec.promptHash) problems.push("the prompt changed since the recording (record again)");
  const { outcome, calls } = await outcomeOf(c, r.promptVersion, rec.tries);
  if (calls !== rec.tries.length) problems.push(`the output check now takes ${calls} tries, it took ${rec.tries.length}`);
  const judge = rec.judgeRaw === null ? null : parseJudge(rec.judgeRaw);
  if (rec.judgeRaw !== null && !judge) problems.push("the recorded judge answer no longer parses");
  const result = caseResult(c.id, failedChecks(c, outcome), judge);
  const { id: _, ...now } = result;
  if (JSON.stringify(now) !== JSON.stringify(rec.result)) problems.push(`the score changed: was ${JSON.stringify(rec.result)}, now ${JSON.stringify(now)}`);
  return { result, outcome, problems };
}

export const recordingFile = (feature: EvalFeature, promptVersion: string, model: string) => path.join(recordingsDir(feature), `${promptVersion}-${safe(model)}.json`);

export async function saveRecording(r: Recording): Promise<string> {
  const file = recordingFile(r.feature, r.promptVersion, r.model);
  await mkdir(recordingsDir(r.feature), { recursive: true });
  await writeFile(file, JSON.stringify(r, null, 2) + "\n");
  return file;
}

export async function loadRecordings(feature: EvalFeature = "explainer"): Promise<Recording[]> {
  const files = await readdir(recordingsDir(feature)).catch(() => [] as string[]);
  return Promise.all(files.filter((f) => f.endsWith(".json")).sort().map(async (f) => recordingJson.parse(JSON.parse(await readFile(path.join(recordingsDir(feature), f), "utf8")))));
}
