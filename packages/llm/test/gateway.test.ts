// The gateway against a scripted provider and the in-memory store: retry, timeout, cancel, fallback,
// budget refusal, cache hit, the admin switch, and what each writes to llm_calls.
import { describe, expect, it } from "vitest";
import {
  createGateway, FakeAdapter, FEATURES, istDayStart, istMonthStart, LlmError, MemoryLlmStore,
  type FakeStep, type Feature, type FeatureConfig, type LlmConfig, type LlmRequest,
} from "../src/index.js";

function setup(steps: FakeStep[], over: Partial<LlmConfig> = {}, feature: Partial<FeatureConfig> = {}) {
  const features = Object.fromEntries(
    FEATURES.map((f) => [f, { model: "main-model", thinking: "off", maxTokens: 500, ...feature } satisfies FeatureConfig]),
  ) as Record<Feature, FeatureConfig>;
  const config: LlmConfig = {
    provider: "gemini", baseUrl: "http://x", features,
    prices: { "main-model": { input: 1, output: 4, cachedInput: 0.25 }, "backup-model": { input: 2, output: 8 } },
    firstTokenTimeoutMs: 200, timeoutMs: 1_000, retries: 2, backoffMs: 100, ...over,
  };
  const store = new MemoryLlmStore();
  const adapter = new FakeAdapter(steps);
  const sleeps: number[] = [];
  const gateway = createGateway({
    config, store, adapter, random: () => 1,
    sleep: async (ms, signal) => {
      sleeps.push(ms);
      if (signal?.aborted) throw signal.reason;
    },
  });
  return { gateway, store, adapter, sleeps, config };
}

const req = (over: Partial<LlmRequest> = {}): LlmRequest => ({
  feature: "explainer", promptVersion: "v1", system: "rules + statement", messages: [{ role: "user", content: "why WA?" }], userId: 7, problemId: 3, ...over,
});

async function rejects(p: Promise<unknown>): Promise<LlmError> {
  const e = await p.then(() => null, (e: unknown) => e);
  expect(e).toBeInstanceOf(LlmError);
  return e as LlmError;
}

describe("gateway: answers and logging", () => {
  it("answers, prices tokens incl. thinking and cached input, and logs the call", async () => {
    const { gateway, store, adapter } = setup([{ text: "Off by one.", usage: { inputTokens: 1000, cachedInputTokens: 400, outputTokens: 50, thinkingTokens: 150 } }]);
    const a = await gateway.complete(req());
    expect(a).toMatchObject({ text: "Off by one.", cached: false, model: "main-model", guardrail: null });
    // 600×1 + 400×0.25 + (50+150)×4 = 1500 micro-dollars
    expect(a.costUsd).toBeCloseTo(0.0015, 9);
    expect(adapter.requests[0]).toMatchObject({ model: "main-model", thinking: "off", maxTokens: 500, system: "rules + statement" });
    expect(store.calls).toHaveLength(1);
    expect(store.calls[0]).toMatchObject({
      id: a.callId, status: "ok", userId: 7, problemId: 3, feature: "explainer", promptVersion: "v1", attempts: 1, cacheHit: false,
      fallbackUsed: false, answer: "Off by one.", prompt: { system: "rules + statement" }, usage: { thinkingTokens: 150 },
    });
    expect(store.calls[0]!.latencyMs).toBeGreaterThanOrEqual(0);
  });

  it("streams the answer piece by piece and times the first token", async () => {
    const { gateway } = setup([{ text: "abcdefghij", chunks: 5, firstTokenDelayMs: 20, delayMs: 5 }]);
    const parts: string[] = [];
    const a = await gateway.stream(req(), (d) => parts.push(d));
    expect(parts).toEqual(["ab", "cd", "ef", "gh", "ij"]);
    expect(a.firstTokenMs).toBeGreaterThanOrEqual(15);
    expect(a.latencyMs).toBeGreaterThanOrEqual(a.firstTokenMs);
  });

  it("logs the feature's guardrail result", async () => {
    const { gateway, store } = setup([{ text: "use a hash map" }, { text: "fine" }]);
    expect((await gateway.complete(req({ check: (t) => (t.includes("hash map") ? "names the pattern" : null) }))).guardrail).toBe("names the pattern");
    expect((await gateway.complete(req({ check: () => null }))).guardrail).toBe("pass");
    expect(store.calls.map((c) => c.guardrail)).toEqual(["names the pattern", "pass"]);
  });
});

describe("gateway: retry, fallback, timeout, cancel", () => {
  it("retries 429 and 5xx with growing backoff, honoring Retry-After", async () => {
    const { gateway, store, adapter, sleeps } = setup([{ status: 503 }, { status: 429, retryAfterMs: 3_000 }, { text: "ok" }]);
    const a = await gateway.complete(req());
    expect(a.text).toBe("ok");
    expect(adapter.calls).toBe(3);
    expect(sleeps).toEqual([100, 3_000]); // 100 × 2⁰, then Retry-After beats 200
    expect(store.calls[0]).toMatchObject({ status: "ok", attempts: 3 });
  });

  it("retries a network failure", async () => {
    const { gateway, adapter } = setup([{ network: true }, { text: "ok" }]);
    expect((await gateway.complete(req())).text).toBe("ok");
    expect(adapter.calls).toBe(2);
  });

  it("falls back to the second model when the first keeps failing", async () => {
    const { gateway, store, adapter } = setup([{ status: 500 }, { status: 502 }, { status: 503 }, { text: "from backup", usage: { inputTokens: 1000, outputTokens: 0 } }], {}, { fallbackModel: "backup-model" });
    const a = await gateway.complete(req());
    expect(a).toMatchObject({ text: "from backup", model: "backup-model", costUsd: 0.002 });
    expect(adapter.requests.map((r) => r.model)).toEqual(["main-model", "main-model", "main-model", "backup-model"]);
    expect(store.calls[0]).toMatchObject({ model: "backup-model", fallbackUsed: true, attempts: 4 });
  });

  it("doesn't retry a 4xx other than 429, but tries the fallback", async () => {
    const one = setup([{ status: 400, message: "bad field" }]);
    const e = await rejects(one.gateway.complete(req()));
    expect(e.code).toBe("provider");
    expect(one.adapter.calls).toBe(1);
    expect(one.store.calls[0]).toMatchObject({ status: "error", error: expect.stringContaining("HTTP 400 bad field") });

    const two = setup([{ status: 404 }, { text: "ok" }], {}, { fallbackModel: "backup-model" });
    expect((await two.gateway.complete(req())).model).toBe("backup-model");
  });

  it("gives up as unavailable after the retries, with one row", async () => {
    const { gateway, store, adapter } = setup([{ status: 503 }, { status: 503 }, { status: 503 }, { status: 503 }]);
    const e = await rejects(gateway.complete(req()));
    expect(e.code).toBe("unavailable");
    expect(e.message).toMatch(/isn't answering/);
    expect(adapter.calls).toBe(3);
    expect(store.calls).toHaveLength(1);
    expect(store.calls[0]).toMatchObject({ id: e.callId, status: "error", attempts: 3 });
    expect(store.calls[0]!.answer).toBeUndefined();
  });

  it("aborts an answer whose first token doesn't come in time, and retries it", async () => {
    const { gateway, adapter } = setup([{ hang: true }, { text: "ok" }], { firstTokenTimeoutMs: 30 });
    const t = Date.now();
    expect((await gateway.complete(req())).text).toBe("ok");
    expect(adapter.calls).toBe(2);
    expect(Date.now() - t).toBeLessThan(900);
  });

  it("reports a timeout when every attempt stalls", async () => {
    const { gateway, store } = setup([{ hang: true }, { hang: true }, { hang: true }], { firstTokenTimeoutMs: 20, retries: 2 });
    const e = await rejects(gateway.complete(req()));
    expect(e.code).toBe("timeout");
    expect(store.calls[0]).toMatchObject({ status: "timeout", attempts: 3, error: expect.stringContaining("first token") });
  });

  it("with thinking on, waits for the total timeout instead of the first-token one", async () => {
    const { gateway } = setup([{ text: "thought", firstTokenDelayMs: 60 }], { firstTokenTimeoutMs: 20, timeoutMs: 500 }, { thinking: "low" });
    expect((await gateway.complete(req())).text).toBe("thought");
  });

  it("doesn't retry once part of the answer was shown (it would repeat it)", async () => {
    const parts: string[] = [];
    const { gateway, adapter, store } = setup([{ partial: "The bug is", status: 503 }, { text: "never sent" }]);
    const e = await rejects(gateway.stream(req(), (d) => parts.push(d)));
    expect(e.code).toBe("unavailable");
    expect(parts).toEqual(["The bug is"]);
    expect(adapter.calls).toBe(1);
    expect(store.calls[0]!.error).toMatch(/after part of the answer/);
  });

  it("cancels the provider request when the caller aborts, without retrying", async () => {
    const { gateway, store, adapter } = setup([{ hang: true }, { text: "never" }], { firstTokenTimeoutMs: 5_000 });
    const ac = new AbortController();
    setTimeout(() => ac.abort(new Error("browser closed")), 20);
    const e = await rejects(gateway.stream(req({ signal: ac.signal }), () => {}));
    expect(e.code).toBe("cancelled");
    expect(adapter.calls).toBe(1);
    expect(store.calls[0]).toMatchObject({ status: "cancelled", attempts: 1 });
  });

  it("cancels during the backoff wait too", async () => {
    const ac = new AbortController();
    const { gateway, adapter, store } = setup([{ status: 503 }, { text: "never" }]);
    const p = gateway.complete(req({ signal: ac.signal }));
    ac.abort();
    const e = await rejects(p);
    expect(e.code).toBe("cancelled");
    expect(adapter.calls).toBeLessThanOrEqual(1);
    expect(store.calls[0]!.status).toBe("cancelled");
  });
});

describe("gateway: budgets, cache, switch", () => {
  it("refuses a member over today's tokens, without calling the model", async () => {
    const { gateway, store, adapter } = setup([{ text: "a", usage: { inputTokens: 900, outputTokens: 50, thinkingTokens: 60 } }, { text: "b" }], { dailyTokensPerUser: 1_000 });
    await gateway.complete(req());
    const e = await rejects(gateway.complete(req()));
    expect(e.code).toBe("budget_user");
    expect(e.message).toMatch(/tomorrow/);
    expect(adapter.calls).toBe(1);
    expect(store.calls[1]).toMatchObject({ status: "refused", error: expect.stringContaining("1010 of 1000") });
    // another member is not affected
    expect((await gateway.complete(req({ userId: 8 }))).text).toBe("b");
  });

  it("refuses everyone once the month's money is spent", async () => {
    const { gateway, adapter } = setup([{ text: "a", usage: { inputTokens: 10_000, outputTokens: 0 } }], { monthlyBudgetUsd: 0.01 });
    await gateway.complete(req());
    const e = await rejects(gateway.complete(req({ userId: 8 })));
    expect(e.code).toBe("budget_month");
    expect(adapter.calls).toBe(1);
  });

  it("budget days and months start at midnight IST", () => {
    expect(istDayStart(Date.parse("2026-12-22T18:29:00Z")).toISOString()).toBe("2026-12-21T18:30:00.000Z");
    expect(istDayStart(Date.parse("2026-12-22T18:30:00Z")).toISOString()).toBe("2026-12-22T18:30:00.000Z");
    expect(istMonthStart(Date.parse("2026-12-31T19:00:00Z")).toISOString()).toBe("2026-12-31T18:30:00.000Z"); // already Jan 1 in IST
    expect(istMonthStart(Date.parse("2026-12-15T00:00:00Z")).toISOString()).toBe("2026-11-30T18:30:00.000Z");
  });

  it("serves the same prompt from the cache: no second call, free, logged as a hit", async () => {
    const { gateway, store, adapter } = setup([{ text: "cached answer" }, { text: "fresh" }]);
    await gateway.complete(req({ cache: true }));
    const parts: string[] = [];
    const a = await gateway.stream(req({ cache: true }), (d) => parts.push(d));
    expect(a).toMatchObject({ text: "cached answer", cached: true, costUsd: 0 });
    expect(parts).toEqual(["cached answer"]);
    expect(adapter.calls).toBe(1);
    expect(store.calls[1]).toMatchObject({ cacheHit: true, attempts: 0, costUsd: 0 });
    expect([...store.cache.values()][0]!.hits).toBe(1);
    // a different failing test is a different prompt
    expect((await gateway.complete(req({ cache: true, messages: [{ role: "user", content: "other" }] }))).text).toBe("fresh");
  });

  it("serves a cache hit even over budget, and never caches an answer that failed the check", async () => {
    const { gateway, adapter } = setup([{ text: "leaky" }, { text: "good", usage: { inputTokens: 5_000 } }, { text: "x" }], { dailyTokensPerUser: 1_000 });
    await gateway.complete(req({ cache: true, check: () => "leak" }));
    await gateway.complete(req({ cache: true, check: () => null, userId: 9 })); // not cached before: calls again
    expect(adapter.calls).toBe(2);
    const hit = await gateway.complete(req({ cache: true, userId: 9 })); // user 9 is over budget now
    expect(hit).toMatchObject({ text: "good", cached: true });
  });

  it("is off when the admin switches the feature off, without a call or a row", async () => {
    const { gateway, store, adapter } = setup([{ text: "x" }]);
    store.disabled.add("coach");
    expect(await gateway.enabled("coach")).toBe(false);
    const e = await rejects(gateway.complete(req({ feature: "coach" })));
    expect(e.code).toBe("disabled");
    expect(adapter.calls).toBe(0);
    expect(store.calls).toHaveLength(0);
    expect((await gateway.complete(req())).text).toBe("x"); // the explainer is still on
  });
});
