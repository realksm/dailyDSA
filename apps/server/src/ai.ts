// What the AI features share: prompt templates, judge data as prompt text, "solved with AI help", and
// the stream to the browser through the output check (PLAN §14.9).
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type pg from "pg";
import { GuardedStream, LlmError, type Gateway, type LlmRequest } from "@dailydsa/llm";
import type { JudgeResult, Lang, TestResult } from "@dailydsa/shared";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const templates = new Map<string, string>();
/** prompts/<feature>/<version>.md, read once. */
export function promptTemplate(feature: string, version: string): string {
  const key = `${feature}/${version}`;
  let t = templates.get(key);
  if (t === undefined) templates.set(key, (t = readFileSync(path.join(ROOT, "prompts", feature, `${version}.md`), "utf8").replace(/\r\n/g, "\n")));
  return t;
}

export const LANG_NAME: Record<Lang, string> = { cpp: "C++", java: "Java", py: "Python" };

/** Cut long data, saying how much there was, so "n = 200000" on the first line still shows. */
export function clip(text: string, max: number): string {
  const s = text.replace(/\s+$/, "");
  if (s.length <= max) return s;
  const lines = s.split("\n").length;
  return `${s.slice(0, max)}\n… (cut here: ${s.length} characters, ${lines} lines in all)`;
}
/** The solver can't close our data tags from inside their code, output or messages. */
export const data = (s: string) =>
  s.replace(/<\/(solver_code|failing_test|input|expected_output|program_output|stderr|compile_log|solver_message|latest_result|reference_solution|hints_taken|statement)/gi, "<\\/$1");

export function failingTest(ctx: { result: JudgeResult | null }): TestResult | undefined {
  return ctx.result?.tests.find((t) => t.verdict !== "AC");
}

export function testName(t: TestResult, sampleCount: number): string {
  if (t.custom) return "the solver's custom input";
  return t.index < sampleCount ? `sample test ${t.index + 1}` : `hidden test ${t.index + 1} (the first failing one; its input is shown to the solver)`;
}

export const limitsLine = (t: TestResult, l: { timeLimitMs: number; memoryMb: number }) =>
  `On that test: ${t.cpuMs} ms CPU (limit ${l.timeLimitMs} ms), ${(t.memoryKb / 1024).toFixed(1)} MB memory (limit ${l.memoryMb} MB).`;

export function numberedCode(code: string, lang: Lang): string {
  const numbered = clip(code, 20_000).split("\n").map((l, i) => `${String(i + 1).padStart(3)}| ${l}`).join("\n");
  return `<solver_code language="${LANG_NAME[lang]}">\n${data(numbered)}\n</solver_code>`;
}

export const compileLogBlock = (log: string) => `<compile_log>\n${data(clip(log, 3000))}\n</compile_log>`;

export function failingTestBlock(t: TestResult, sampleCount: number): string {
  const f = [`<failing_test name="${testName(t, sampleCount)}">`];
  if (t.input !== undefined) f.push(`<input>\n${data(clip(t.input, 1500))}\n</input>`);
  if (t.expected !== undefined) f.push(`<expected_output>\n${data(clip(t.expected, 800))}\n</expected_output>`);
  if (t.output !== undefined) f.push(`<program_output>\n${data(clip(t.output, 800))}\n</program_output>`);
  if (t.stderr) f.push(`<stderr>\n${data(clip(t.stderr, 1500))}\n</stderr>`);
  f.push("</failing_test>");
  return f.join("\n");
}

/** Records AI help like a hint (PLAN §14 rules): "solved with AI help" = first help before the first AC. */
export async function recordAiHelp(db: pg.Pool | pg.ClientBase, userId: number, problemId: number): Promise<void> {
  await db.query(
    `INSERT INTO user_problems AS up (user_id, problem_id, first_ai_help_at, last_ai_help_at) VALUES ($1, $2, now(), now())
     ON CONFLICT (user_id, problem_id) DO UPDATE SET first_ai_help_at = coalesce(up.first_ai_help_at, now()), last_ai_help_at = now()`,
    [userId, problemId],
  );
}

/** What goes to the browser as server-sent events. `reset`: clear the text shown so far, a new answer follows. */
export type AiEvent<Done> =
  | { event: "text"; data: string }
  | { event: "reset"; data: Record<string, never> }
  | { event: "done"; data: Done }
  | { event: "error"; data: { code: string; message: string } };

export interface GuardedAnswer {
  /** "failed": an error event was sent, or the browser went away. */
  outcome: "answered" | "fallback" | "failed";
  /** The whole answer (or the fallback); "" when failed. */
  text: string;
  cached: boolean;
  /** Some of the model's text was left on screen, also when the answer then failed. */
  shown: boolean;
}

/** What the model is told about its rejected answer. */
function rejection(violation: string): string {
  // Name the exact words: told only "a pattern", the model repeats them (evals 2026-12-28: a variable called `prefix`).
  const term = /^names a pattern \("(.+)"\)$/.exec(violation)?.[1];
  if (term) return `the words "${term}", the name of an algorithm pattern (don't use them in any form, nor another pattern's name)`;
  const test = /^hidden test \d+$/.exec(violation)?.[0];
  if (test) return `a mention of ${test}, which the solver was never shown`;
  if (violation === "points to the technique") {
    return "a hint at how a better solution would work. This time don't answer the solver's question or discuss their idea at all: say in a few words that you can't judge ideas on an unsolved daily, then ask one question about what their code does on a tiny input or how many steps it takes";
  }
  if (violation === "talks about the instructions") return "remarks about the solver or about your instructions (write only what the solver should read)";
  return "code";
}

/**
 * Streams an answer through the output check. On a failed check the stream stops, the browser is told
 * to clear what it showed (only text that had passed), and the answer is regenerated once with the
 * reason; a second failure shows the fallback. An answer the provider breaks off is also cleared and
 * asked for once more. With a `review`, nothing is shown until the whole answer has passed that too.
 * Sends text, reset and error; `done` is the caller's.
 */
export async function streamGuarded(o: {
  gateway: Gateway;
  request: Omit<LlmRequest, "check" | "signal">;
  check: (text: string) => string | null;
  /** A second, slower look at the whole answer (null = pass); if it can't be made, the answer isn't shown. */
  review?: (text: string, signal: AbortSignal) => Promise<string | null>;
  /** Where a finished answer ends although the model goes on (null = it hasn't): the rest is dropped. */
  endsAt?: (text: string) => number | null;
  /** Answers to ask for before the fallback. */
  attempts?: number;
  fallback: string;
  signal: AbortSignal;
  send: (e: Exclude<AiEvent<never>, { event: "done" }>) => void;
}): Promise<GuardedAnswer> {
  let rejected: string | null = null;
  let shown = false;
  const reset = () => {
    shown = false;
    o.send({ event: "reset", data: {} });
  };

  for (let attempt = 0; attempt < (o.attempts ?? 2); attempt++) {
    const ac = new AbortController();
    const onAbort = () => ac.abort(o.signal.reason);
    o.signal.addEventListener("abort", onAbort, { once: true });
    const show = (text: string) => {
      shown = true;
      o.send({ event: "text", data: text });
    };
    const guard = new GuardedStream(o.check, o.review ? () => {} : show);
    let violation = null as string | null; // set in the stream callback
    const cut = (text: string) => text.slice(0, o.endsAt?.(text) ?? undefined);
    let ended = false;
    const system = rejected
      ? `${o.request.system}\n\nA first answer was rejected because it contained ${rejected}. Keep strictly to the rules.`
      : o.request.system;
    try {
      const a = await o.gateway.stream({ ...o.request, system, check: (text) => o.check(cut(text)), signal: ac.signal }, (delta) => {
        if (violation || ended) return;
        const text = guard.text + delta;
        const end = cut(text);
        ended = end.length < text.length;
        violation = guard.push(end.slice(guard.text.length));
        if (violation) ac.abort(new Error(`guardrail: ${violation}`));
      });
      violation ??= guard.end();
      if (!violation && o.review) {
        violation = await o.review(guard.text, ac.signal);
        if (!violation) show(guard.text);
      }
      if (!violation) return { outcome: "answered", text: guard.text, cached: a.cached, shown };
    } catch (e) {
      if (!(e instanceof LlmError)) throw e;
      if (!(violation && e.code === "cancelled" && !o.signal.aborted)) {
        // The provider broke off mid-answer (Gemini does now and then): the gateway can't repeat text
        // that is already out, but here the browser can be told to clear it, so ask once more.
        if (e.code === "unavailable" && guard.text && attempt === 0 && !o.signal.aborted) {
          reset();
          continue;
        }
        if (!o.signal.aborted) o.send({ event: "error", data: { code: e.code, message: e.message } });
        return { outcome: "failed", text: "", cached: false, shown };
      }
    } finally {
      o.signal.removeEventListener("abort", onAbort);
    }
    rejected = rejection(violation);
    reset();
  }
  o.send({ event: "text", data: o.fallback });
  return { outcome: "fallback", text: o.fallback, cached: false, shown: false };
}
