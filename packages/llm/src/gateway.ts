// The LLM gateway (PLAN §14.1): every feature calls a model through here. It checks the admin switch
// and the budgets, serves cached answers, times out stalled answers, retries 429 / 5xx / network
// failures with backoff, falls back to a second model, stops when the caller aborts (the browser went
// away), and writes one llm_calls row for every call, refusal and failure.
// It runs in the API process and never touches the judge worker.
import { createHash } from "node:crypto";
import type { FeatureConfig, LlmConfig } from "./config.js";
import { costUsd } from "./prices.js";
import type { CallRecord, CallStatus, LlmStore } from "./store.js";
import { LlmError, ProviderError, ZERO_USAGE, type Adapter, type Feature, type LlmErrorCode, type Message, type Usage } from "./types.js";

export interface LlmRequest {
  feature: Feature;
  /** e.g. "v3": the prompts/<feature>/vN.md the system text was built from. Logged and part of the cache key. */
  promptVersion: string;
  /** Fixed part first (rules + statement), so provider prompt caching can reuse it. */
  system: string;
  messages: Message[];
  userId?: number | null;
  problemId?: number | null;
  /** Reuse an earlier answer to the very same prompt (explainer, review), and store this one. */
  cache?: boolean;
  /**
   * The feature's output check (PLAN §14.9), run on a fresh answer: null = pass, else the reason.
   * Logged as the call's guardrail result; a failing answer is never cached. What to do next
   * (regenerate once, then a safe message) is the feature's choice.
   */
  check?: (answer: string) => string | null;
  /** Abort when the browser disconnects: the provider request is cancelled and logged as such. */
  signal?: AbortSignal;
}

export interface LlmAnswer {
  text: string;
  callId: number;
  cached: boolean;
  model: string;
  usage: Usage;
  costUsd: number;
  /** From the request to the first answer text (a cache hit: to the answer). */
  firstTokenMs: number;
  latencyMs: number;
  /** null when the request had no check; "pass" or the failure reason. */
  guardrail: string | null;
}

export interface Gateway {
  readonly config: LlmConfig;
  /** Whether the admin has the feature on (the provider being configured is implied). */
  enabled(feature: Feature): Promise<boolean>;
  complete(req: LlmRequest): Promise<LlmAnswer>;
  /** Like complete, but hands over the answer as it arrives (SSE to the browser). A cache hit comes in one piece. */
  stream(req: LlmRequest, onText: (delta: string) => void): Promise<LlmAnswer>;
}

export interface GatewayDeps {
  config: LlmConfig;
  store: LlmStore;
  adapter: Adapter;
  now?: () => number;
  /** Backoff wait; rejects when the signal aborts. */
  sleep?: (ms: number, signal?: AbortSignal) => Promise<void>;
  random?: () => number;
}

const IST_MS = 330 * 60_000;
/** Midnight IST that started the day `now` is in. */
export function istDayStart(now: number): Date {
  const ist = now + IST_MS;
  return new Date(ist - (ist % 86_400_000) - IST_MS);
}
/** Midnight IST on the 1st of the month `now` is in. */
export function istMonthStart(now: number): Date {
  const d = new Date(now + IST_MS);
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1) - IST_MS);
}

export function cacheKey(req: LlmRequest, f: FeatureConfig): string {
  return createHash("sha256")
    .update(JSON.stringify([req.feature, req.promptVersion, f.model, f.thinking, req.system, req.messages]))
    .digest("hex");
}

const MESSAGES: Record<LlmErrorCode, string> = {
  disabled: "AI help is switched off right now.",
  budget_user: "You've used today's AI help. It comes back tomorrow; everything else works as usual.",
  budget_month: "AI help is paused for the rest of the month; everything else works as usual.",
  timeout: "The AI took too long to answer. Try again in a moment.",
  cancelled: "Cancelled.",
  unavailable: "The AI service isn't answering right now. Try again in a moment.",
  provider: "AI help failed. It has been logged.",
};

const defaultSleep = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    if (signal?.aborted) return reject(signal.reason);
    const t = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(t);
      reject(signal!.reason);
    };
    signal?.addEventListener("abort", onAbort, { once: true });
  });

class AttemptTimeout extends Error {
  constructor(readonly which: "first token" | "total") {
    super(`no ${which === "first token" ? "first token" : "end of answer"} in time`);
  }
}

export function createGateway(deps: GatewayDeps): Gateway {
  const { config, store, adapter } = deps;
  const now = deps.now ?? Date.now;
  const sleep = deps.sleep ?? defaultSleep;
  const random = deps.random ?? Math.random;

  async function run(req: LlmRequest, onText?: (delta: string) => void): Promise<LlmAnswer> {
    const f = config.features[req.feature];
    const t0 = now();
    const base = {
      userId: req.userId ?? null,
      feature: req.feature,
      problemId: req.problemId ?? null,
      provider: adapter.provider,
      model: f.model,
      promptVersion: req.promptVersion,
      thinking: f.thinking,
    };
    const prompt = { system: req.system, messages: req.messages };
    const fail = async (status: CallStatus, code: LlmErrorCode, detail: string, extra: Partial<CallRecord> = {}): Promise<never> => {
      const id = await store.logCall({
        ...base, status, error: `${code}: ${detail}`.slice(0, 1000), attempts: 0, fallbackUsed: false, cacheHit: false,
        usage: ZERO_USAGE, latencyMs: now() - t0, costUsd: 0, prompt, ...extra,
      });
      throw new LlmError(code, MESSAGES[code], id);
    };

    /** The caller's abort reason, e.g. a guardrail stopping the stream: logged with the cancel. */
    const why = () => {
      const r: unknown = req.signal?.reason;
      const m = r instanceof Error ? r.message : typeof r === "string" ? r : "";
      return m && !/aborted/i.test(m) ? ` (${m})` : "";
    };
    if (!(await store.featureEnabled(req.feature))) throw new LlmError("disabled", MESSAGES.disabled);

    // 1. Cache: free, so it is served even when a budget has run out.
    const key = req.cache ? cacheKey(req, f) : null;
    if (key) {
      const hit = await store.cacheGet(key);
      if (hit !== null) {
        onText?.(hit);
        const ms = now() - t0;
        const callId = await store.logCall({
          ...base, status: "ok", attempts: 0, fallbackUsed: false, cacheHit: true, usage: ZERO_USAGE,
          firstTokenMs: ms, latencyMs: ms, costUsd: 0, guardrail: req.check ? "pass" : null, prompt, answer: hit,
        });
        return { text: hit, callId, cached: true, model: f.model, usage: ZERO_USAGE, costUsd: 0, firstTokenMs: ms, latencyMs: ms, guardrail: req.check ? "pass" : null };
      }
    }

    // 2. Budgets (PLAN §14 rules): when either runs out, AI help says so and the site goes on.
    if (req.userId != null && config.dailyTokensPerUser) {
      const used = await store.userTokensSince(req.userId, istDayStart(t0));
      if (used >= config.dailyTokensPerUser) await fail("refused", "budget_user", `${used} of ${config.dailyTokensPerUser} tokens today`);
    }
    if (config.monthlyBudgetUsd) {
      const spent = await store.costSince(istMonthStart(t0));
      if (spent >= config.monthlyBudgetUsd) await fail("refused", "budget_month", `$${spent.toFixed(2)} of $${config.monthlyBudgetUsd} this month`);
    }

    // 3. The model, then the fallback; each with retries and backoff.
    const models = f.fallbackModel ? [f.model, f.fallbackModel] : [f.model];
    let attempts = 0;
    let firstTokenMs: number | null = null;
    let shown = false; // answer text already handed to the caller: a retry would repeat it
    let last: { code: LlmErrorCode; detail: string } = { code: "unavailable", detail: "no attempt" };
    let lastRetryAfter: number | undefined;
    // With thinking on, the first text comes after the thinking: only the total timeout applies.
    const firstTokenTimeout = f.thinking === "off" ? config.firstTokenTimeoutMs : config.timeoutMs;

    for (const [mi, model] of models.entries()) {
      for (let retry = 0; retry <= config.retries; retry++) {
        if (retry > 0) {
          const wait = Math.min(8_000, config.backoffMs * 2 ** (retry - 1)) * (0.5 + random() / 2);
          const after = last.code === "unavailable" ? lastRetryAfter : undefined;
          try {
            await sleep(Math.min(8_000, Math.max(wait, after ?? 0)), req.signal);
          } catch {
            await fail("cancelled", "cancelled", `while waiting to retry${why()}`, { attempts, model, fallbackUsed: mi > 0 });
          }
        }
        if (req.signal?.aborted) await fail("cancelled", "cancelled", `before sending${why()}`, { attempts, model, fallbackUsed: mi > 0 });

        attempts++;
        const ac = new AbortController();
        let timedOut: AttemptTimeout | null = null;
        const onAbort = () => ac.abort(req.signal!.reason);
        req.signal?.addEventListener("abort", onAbort, { once: true });
        const firstTimer = setTimeout(() => ac.abort((timedOut = new AttemptTimeout("first token"))), firstTokenTimeout);
        const totalTimer = setTimeout(() => ac.abort((timedOut = new AttemptTimeout("total"))), config.timeoutMs);
        let res: { text: string; usage: Usage };
        try {
          res = await adapter.call(
            { model, system: req.system, messages: req.messages, maxTokens: f.maxTokens, thinking: f.thinking },
            ac.signal,
            (delta) => {
              if (firstTokenMs === null) {
                firstTokenMs = now() - t0;
                clearTimeout(firstTimer);
              }
              shown = true;
              onText?.(delta);
            },
          );
          clearTimeout(firstTimer);
          clearTimeout(totalTimer);
          req.signal?.removeEventListener("abort", onAbort);
        } catch (e) {
          clearTimeout(firstTimer);
          clearTimeout(totalTimer);
          req.signal?.removeEventListener("abort", onAbort);
          if (req.signal?.aborted) {
            await fail("cancelled", "cancelled", `${shown ? "during the answer" : "before the answer"}${why()}`, { attempts, model, fallbackUsed: mi > 0, firstTokenMs });
          }
          const err = timedOut ?? e;
          lastRetryAfter = undefined;
          if (err instanceof AttemptTimeout) last = { code: "timeout", detail: `${model}: ${err.message}` };
          else if (err instanceof ProviderError) {
            last = { code: err.retryable ? "unavailable" : "provider", detail: `${model}: HTTP ${err.status} ${err.message}` };
            lastRetryAfter = err.retryAfterMs;
          } else last = { code: "unavailable", detail: `${model}: ${(err as Error)?.message ?? String(err)}` };

          // Text already shown can't be taken back: stop here rather than repeat it.
          if (shown) await fail(last.code === "timeout" ? "timeout" : "error", last.code, `${last.detail} (after part of the answer)`, { attempts, model, fallbackUsed: mi > 0, firstTokenMs });
          if (last.code === "provider") break; // the same request won't work on this model: try the fallback
          continue;
        }
        // Outside the try: a store error here is ours, not the provider's, and must not be retried.
        return await succeed(res.text, res.usage, model, mi > 0);
      }
    }
    return fail(last.code === "timeout" ? "timeout" : "error", last.code, last.detail, { attempts, model: models.at(-1)!, fallbackUsed: models.length > 1, firstTokenMs });

    async function succeed(text: string, usage: Usage, model: string, fallbackUsed: boolean): Promise<LlmAnswer> {
      const latencyMs = now() - t0;
      const cost = costUsd(usage, config.prices[model]);
      const reason = req.check ? req.check(text) : undefined;
      const guardrail = reason === undefined ? null : reason ?? "pass";
      if (key && (guardrail === null || guardrail === "pass") && !fallbackUsed) await store.cachePut(key, req.feature, model, text);
      const callId = await store.logCall({
        ...base, model, status: "ok", attempts, fallbackUsed, cacheHit: false, usage,
        firstTokenMs: firstTokenMs ?? latencyMs, latencyMs, costUsd: cost, guardrail, prompt, answer: text,
      });
      return { text, callId, cached: false, model, usage, costUsd: cost, firstTokenMs: firstTokenMs ?? latencyMs, latencyMs, guardrail };
    }
  }

  return {
    config,
    enabled: (feature) => store.featureEnabled(feature),
    complete: (req) => run(req),
    stream: (req, onText) => run(req, onText),
  };
}
