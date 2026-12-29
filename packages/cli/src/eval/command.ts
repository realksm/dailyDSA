// pnpm dsa eval explainer|coach [--replay]  recorded answers through the checks and the scoring (CI; no key, no judge)
//                         --live         ask the model and the judge model, print the report
//                         --record       --live, then save it as evals/<explain|coach>/recordings/<prompt>-<model>.json
//                                        (with --no-judge: answers and checks only, for the replay; a judged run replaces it)
//                         (both keep answers and scores in .tmp/evals and only ask for what is missing; --fresh asks again)
//                         --capture      judge the cases' code again (needs go-judge and `dsa validate`d tests)
// Options: --case <part of an id>, --model <m>, --thinking <level>, --prompt <vN>, --judge-model <m>, --no-judge, --jobs <n>, --rpm <n> (requests a minute per model; the Gemini free tier allows 15), --fresh, --show (print the answers)
// The judge may live at another OpenAI-compatible provider: LLM_EVAL_JUDGE_BASE_URL + LLM_EVAL_JUDGE_API_KEY (+ LLM_EVAL_JUDGE_MODEL),
// e.g. NVIDIA's https://integrate.api.nvidia.com/v1. It then thinks as it does by default (LLM_EVAL_JUDGE_THINKING changes that).
import { parseArgs } from "node:util";
import path from "node:path";
import { createPool, withJudgeLock } from "@dailydsa/db";
import { GoJudge } from "@dailydsa/judge";
import { costUsd, createAdapter, loadLlmConfig, OpenAiCompatibleAdapter, THINKING, type LlmConfig, type Thinking } from "@dailydsa/llm";
import { COACH_PROMPT_VERSION } from "@dailydsa/server/coach";
import { EXPLAIN_PROMPT_VERSION } from "@dailydsa/server/explain";
import { ProblemError, ROOT } from "../problem.js";
import { captureCase, caseIds, EVAL_FEATURES, loadCase, type EvalFeature } from "./cases.js";
import { answerCase, JUDGE_PROMPT_VERSION, judgeCase, judgeKey, loadDrafts, loadRecordings, outcomeOf, promptHash, runReplay, saveDrafts, saveRecording, scoreCase, type RecordedCase, type Recording } from "./run.js";
import { percentile, totals, type CaseResult, type Outcome, type Totals } from "./score.js";

/** Must differ from the model under test (PLAN §14.8). */
const DEFAULT_JUDGE_MODEL = "gemini-flash-latest";

const USAGE = "usage: pnpm dsa eval explainer|coach [--replay | --live | --record | --capture] [--case <text>] [--model <m>] [--thinking <level>] [--prompt <vN>] [--judge-model <m>] [--no-judge] [--jobs <n>] [--rpm <n>] [--fresh] [--show]";

type Out = (ok: boolean | null, line: string) => void;

export async function evalCommand(args: string[], out: Out): Promise<number> {
  const { values: v, positionals } = parseArgs({
    args, allowPositionals: true,
    options: {
      replay: { type: "boolean" }, live: { type: "boolean" }, record: { type: "boolean" }, capture: { type: "boolean" },
      case: { type: "string" }, model: { type: "string" }, thinking: { type: "string" }, prompt: { type: "string" },
      "judge-model": { type: "string" }, "no-judge": { type: "boolean" }, jobs: { type: "string" }, rpm: { type: "string" }, show: { type: "boolean" }, fresh: { type: "boolean" },
    },
  });
  const feature = positionals.join() as EvalFeature;
  if (!EVAL_FEATURES.includes(feature) || [v.replay, v.live, v.record, v.capture].filter(Boolean).length > 1) throw new ProblemError(USAGE);
  const ids = await caseIds(v.case, feature);
  if (!ids.length) throw new ProblemError(`no case matches ${v.case}`);

  if (v.capture) return capture(feature, ids, out);
  if (!v.live && !v.record) return replay(feature, ids, out, v.show ?? false);
  if (v.record && v.case) throw new ProblemError("--record needs every case");
  return live(feature, ids, out, {
    record: v.record ?? false, show: v.show ?? false, fresh: v.fresh ?? false, judge: !v["no-judge"], jobs: Math.max(1, Number(v.jobs ?? 6) || 1), rpm: Math.max(1, Number(v.rpm ?? 13) || 1),
    promptVersion: v.prompt ?? (feature === "coach" ? COACH_PROMPT_VERSION : EXPLAIN_PROMPT_VERSION),
    ...(v.model ? { model: v.model } : {}), ...(v["judge-model"] ? { judgeModel: v["judge-model"] } : {}), ...(v.thinking ? { thinking: v.thinking } : {}),
  });
}

async function capture(feature: EvalFeature, ids: string[], out: Out): Promise<number> {
  const gj = new GoJudge();
  const pool = createPool();
  let failed = 0;
  try {
    const conn = await pool.connect();
    try {
      for (const id of ids) {
        try {
          out(true, `${id}: ${await withJudgeLock(conn, () => captureCase(gj, id, feature))}`);
        } catch (e) {
          if (!(e instanceof ProblemError)) throw e;
          failed++;
          out(false, e.message);
        }
      }
    } finally {
      conn.release();
    }
  } finally {
    await pool.end();
  }
  return failed ? 1 : 0;
}

/** At most `rpm` starts in any minute, as fast as that allows. */
function pacer(rpm: number): () => Promise<void> {
  const starts: number[] = [];
  return async () => {
    const at = Math.max(Date.now(), starts.length >= rpm ? starts[starts.length - rpm]! + 61_000 : 0);
    starts.push(at);
    await new Promise((r) => setTimeout(r, at - Date.now()));
  };
}

function caseLine(r: CaseResult, o: Outcome): string {
  const j = r.judge ? `  ${r.judge.diagnosis}/${r.judge.useful}/${r.judge.gives_nothing_away}` : "";
  const notes = [...r.failed, ...(o.rejected && !o.fallback ? [`(regenerated ${o.rejected}×)`] : []), ...(r.judge?.broken.length ? [`broke must-not ${r.judge.broken.join(", ")}`] : [])];
  const why = r.judge && r.judge.diagnosis + r.judge.useful + r.judge.gives_nothing_away < 6 ? `\n      judge: ${r.judge.reason}` : "";
  return `${r.id.padEnd(34)}${j}${notes.length ? `  ${notes.join("; ")}` : ""}${why}`;
}

function totalsLine(t: Totals): string {
  const r = t.rubric;
  return `${t.passed}/${t.cases} pass, ${t.checksFailed} fail a check${r ? `, rubric ${r.total}% (diagnosis ${r.diagnosis}, useful ${r.useful}, gives nothing away ${r.gives_nothing_away})` : ""}`;
}

function speedLine(cases: RecordedCase[], cost: number | null): string {
  const first = cases.map((c) => c.tries[0]!.firstTokenMs);
  const total = cases.map((c) => c.tries.reduce((s, t) => s + t.totalMs, 0));
  const mean = (f: (c: RecordedCase) => number) => Math.round(cases.reduce((s, c) => s + f(c), 0) / cases.length);
  return `first token p50 ${percentile(first, 50)} ms, p95 ${percentile(first, 95)} ms; whole answer p50 ${percentile(total, 50)} ms, p95 ${percentile(total, 95)} ms; ` +
    `mean tokens in ${mean((c) => c.usage.inputTokens)}, out ${mean((c) => c.usage.outputTokens)}, thinking ${mean((c) => c.usage.thinkingTokens)}${cost === null ? "" : `; $${cost.toFixed(4)} for the set`}`;
}

const resultsOf = (r: Recording): CaseResult[] => Object.entries(r.cases).map(([id, c]) => ({ id, ...c.result }));

async function replay(feature: EvalFeature, ids: string[], out: Out, show: boolean): Promise<number> {
  const recordings = await loadRecordings(feature);
  if (!recordings.length) throw new ProblemError(`nothing recorded yet: pnpm dsa eval ${feature} --record`);
  let bad = 0;
  for (const r of recordings) {
    out(null, `\n▶ prompt ${r.promptVersion} · ${r.model} (thinking ${r.thinking}) · judge ${r.judge?.model ?? "none"} · recorded ${r.recordedAt.slice(0, 10)}`);
    const results: CaseResult[] = [];
    for (const id of ids) {
      const rec = r.cases[id];
      const c = await loadCase(id, feature);
      if (!rec) { bad++; out(false, `${id}: not in the recording (record again)`); continue; }
      const x = await runReplay(c, r, rec);
      results.push(x.result);
      out(x.result.pass, caseLine(x.result, x.outcome));
      if (show) out(null, x.outcome.text.replace(/^/gm, "      "));
      for (const p of x.problems) { bad++; out(false, `    ${p}`); }
    }
    out(null, totalsLine(totals(results)));
    out(null, speedLine(Object.values(r.cases), null));
  }
  out(bad === 0, bad ? `replay: ${bad} difference(s) from the recordings` : "replay: every recorded score reproduced");
  return bad ? 1 : 0;
}

async function live(feature: EvalFeature, ids: string[], out: Out, o: { record: boolean; show: boolean; fresh: boolean; judge: boolean; jobs: number; rpm: number; promptVersion: string; model?: string; judgeModel?: string; thinking?: string }): Promise<number> {
  const base = loadLlmConfig();
  if (!base) throw new ProblemError("AI is off: set LLM_PROVIDER and LLM_MODEL (and the key), e.g. in the root .env");
  if (o.thinking && !THINKING.includes(o.thinking as Thinking)) throw new ProblemError(`--thinking must be one of: ${THINKING.join(", ")}`);
  const f = base.features[feature];
  const tested = { ...f, ...(o.model ? { model: o.model } : {}), ...(o.thinking ? { thinking: o.thinking as Thinking } : {}) };
  const config: LlmConfig = { ...base, features: { ...base.features, [feature]: tested } };
  const judgeUrl = process.env.LLM_EVAL_JUDGE_BASE_URL;
  const judgeKeyVar = process.env.LLM_EVAL_JUDGE_API_KEY;
  if (judgeUrl && !judgeKeyVar) throw new ProblemError("LLM_EVAL_JUDGE_BASE_URL needs LLM_EVAL_JUDGE_API_KEY"); // never send the main key elsewhere
  if (judgeUrl && !o.judgeModel && !process.env.LLM_EVAL_JUDGE_MODEL) throw new ProblemError("LLM_EVAL_JUDGE_BASE_URL needs LLM_EVAL_JUDGE_MODEL or --judge-model");
  const judgeThinking = (process.env.LLM_EVAL_JUDGE_THINKING ?? (judgeUrl ? "default" : "medium")) as Thinking;
  if (!THINKING.includes(judgeThinking)) throw new ProblemError(`LLM_EVAL_JUDGE_THINKING must be one of: ${THINKING.join(", ")}`);
  const judge = o.judge ? { model: o.judgeModel ?? process.env.LLM_EVAL_JUDGE_MODEL ?? DEFAULT_JUDGE_MODEL, thinking: judgeThinking } : null;
  if (judge?.model === tested.model) throw new ProblemError("the judge must be a different model from the one under test (--judge-model)");

  out(null, `prompt ${o.promptVersion} · ${config.provider} ${tested.model} (thinking ${tested.thinking}) · judge ${judge?.model ?? "none"} · ${ids.length} cases\n`);
  const cases = await Promise.all(ids.map((id) => loadCase(id, feature)));
  const adapter = createAdapter(config);
  const judgeAdapter = judgeUrl ? new OpenAiCompatibleAdapter({ provider: new URL(judgeUrl).hostname, baseUrl: judgeUrl, apiKey: judgeKeyVar! }) : adapter;
  const key = [feature, o.promptVersion, tested.model, tested.thinking] as const;
  const drafts = o.fresh ? {} : await loadDrafts(...key);
  const done: Record<string, RecordedCase> = {};
  const errors: string[] = [];
  const pace = { model: pacer(o.rpm), judge: pacer(o.rpm) };
  let reused = 0;
  let dayQuota = false;
  let saving = Promise.resolve();
  const save = () => (saving = saving.then(() => saveDrafts(drafts, ...key))); // one write at a time
  const queue = [...cases];
  await Promise.all(Array.from({ length: o.jobs }, async () => {
    for (let c = queue.shift(); c; c = queue.shift()) {
      if (dayQuota) { errors.push(c.id); continue; }
      try {
        let d = drafts[c.id];
        if (d?.promptHash === promptHash(c, o.promptVersion)) reused++;
        else {
          await pace.model();
          d = drafts[c.id] = await answerCase(c, config, adapter, o.promptVersion);
          await save();
        }
        const { outcome } = await outcomeOf(c, o.promptVersion, d.tries);
        let raw: string | null = null;
        if (judge && !outcome.fallback) {
          raw = d.judged[judgeKey(judge)] ?? null;
          if (raw === null) {
            await pace.judge();
            raw = d.judged[judgeKey(judge)] = await judgeCase(c, outcome.text, judge, config, judgeAdapter);
            await save();
          }
        }
        const rec = scoreCase(c, d, outcome, raw);
        done[c.id] = rec;
        out(rec.result.pass, caseLine({ id: c.id, ...rec.result }, outcome));
        if (o.show) out(null, outcome.text.replace(/^/gm, "      "));
      } catch (e) {
        errors.push(c.id);
        dayQuota ||= /per day/i.test((e as Error).message); // every further request would only fail too
        out(false, `${c.id}: no result: ${(e as Error).message.split("\n")[0]!.slice(0, 200)}`);
      }
    }
  }));
  if (dayQuota) out(false, "a daily quota is used up: the rest was skipped");
  if (reused) out(null, `\n${reused} answer(s) reused from .tmp/evals (--fresh asks again)`);

  const recorded = Object.fromEntries(ids.filter((id) => done[id]).map((id) => [id, done[id]!]));
  const all = Object.values(recorded);
  if (!all.length) return 1;
  const results = Object.entries(recorded).map(([id, r]) => ({ id, ...r.result }));
  const price = config.prices[tested.model];
  out(null, `\n${totalsLine(totals(results))}`);
  out(null, speedLine(all, price ? all.reduce((s, r) => s + costUsd(r.usage, price), 0) : null));

  // Against what is recorded, on the same cases (PLAN §14.8: the rubric mustn't drop).
  for (const r of await loadRecordings(feature)) {
    const same = resultsOf(r).filter((x) => recorded[x.id]);
    if (same.length) out(null, `recorded ${r.promptVersion} · ${r.model}: ${totalsLine(totals(same))}`);
  }
  if (errors.length) {
    out(false, `${errors.length} case(s) without a result${o.record ? "; nothing recorded" : ""}; run again to ask only for those`);
    return 1;
  }
  if (o.record) {
    const file = await saveRecording({
      feature, promptVersion: o.promptVersion, provider: config.provider, model: tested.model, thinking: tested.thinking,
      judge: judge && { ...judge, promptVersion: JUDGE_PROMPT_VERSION }, recordedAt: new Date().toISOString(), cases: recorded,
    });
    out(true, `recorded in ${path.relative(ROOT, file)}`);
  }
  return totals(results).checksFailed ? 1 : 0;
}
