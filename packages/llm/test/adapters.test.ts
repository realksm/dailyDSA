// The two adapters against a fake fetch (request shape, SSE parsing, usage, errors), the config and prices.
import { describe, expect, it } from "vitest";
import { AnthropicAdapter, costUsd, loadLlmConfig, OpenAiCompatibleAdapter, priceTable, ProviderError, type AdapterRequest } from "../src/index.js";

function sse(events: unknown[], { split = 7 } = {}): Response {
  const text = events.map((e) => `data: ${typeof e === "string" ? e : JSON.stringify(e)}\r\n\r\n`).join("");
  const bytes = new TextEncoder().encode(text);
  // deliver in odd-sized pieces so lines and multibyte characters are split across reads
  const body = new ReadableStream<Uint8Array>({
    start(c) {
      for (let i = 0; i < bytes.length; i += split) c.enqueue(bytes.slice(i, i + split));
      c.close();
    },
  });
  return new Response(body, { status: 200, headers: { "content-type": "text/event-stream" } });
}

function fakeFetch(res: Response | (() => Response)) {
  const sent: { url: string; init: RequestInit; body: Record<string, unknown> }[] = [];
  const f = (async (url: string, init: RequestInit) => {
    sent.push({ url, init, body: JSON.parse(init.body as string) });
    return typeof res === "function" ? res() : res;
  }) as unknown as typeof fetch;
  return { f, sent };
}

const req: AdapterRequest = { model: "m", system: "sys", messages: [{ role: "user", content: "q" }], maxTokens: 300, thinking: "off" };
const signal = new AbortController().signal;

describe("OpenAI-compatible adapter", () => {
  it("sends system first, thinking off as reasoning_effort none, asks for usage in the stream", async () => {
    const { f, sent } = fakeFetch(sse([{ choices: [{ delta: { content: "hi" }, finish_reason: "stop" }] }, "[DONE]"]));
    await new OpenAiCompatibleAdapter({ provider: "gemini", baseUrl: "https://g.test/v1beta/openai/", apiKey: "k", fetch: f }).call(req, signal, () => {});
    expect(sent[0]!.url).toBe("https://g.test/v1beta/openai/chat/completions");
    expect((sent[0]!.init.headers as Record<string, string>).authorization).toBe("Bearer k");
    expect(sent[0]!.body).toEqual({
      model: "m", stream: true, stream_options: { include_usage: true }, max_tokens: 300, reasoning_effort: "none",
      messages: [{ role: "system", content: "sys" }, { role: "user", content: "q" }],
    });
  });

  it("reads Gemini's stream: cumulative usage, thinking only in total_tokens, unicode split across reads", async () => {
    const { f } = fakeFetch(sse([
      { choices: [{ delta: { content: "No, 2", role: "assistant" } }], usage: { completion_tokens: 4, prompt_tokens: 18, total_tokens: 300 } },
      { choices: [{ delta: { content: "21 = 13 × 17 ✓" } }], usage: { completion_tokens: 23, prompt_tokens: 18, total_tokens: 364 } },
      { choices: [{ delta: { extra_content: { google: { thought_signature: "abc" } } }, finish_reason: "stop" }], usage: { completion_tokens: 23, prompt_tokens: 18, total_tokens: 364 } },
      "[DONE]",
    ], { split: 5 }));
    const parts: string[] = [];
    const r = await new OpenAiCompatibleAdapter({ provider: "gemini", baseUrl: "https://g.test", fetch: f }).call({ ...req, thinking: "low" }, signal, (d) => parts.push(d));
    expect(r.text).toBe("No, 221 = 13 × 17 ✓");
    expect(parts).toEqual(["No, 2", "21 = 13 × 17 ✓"]);
    expect(r.usage).toEqual({ inputTokens: 18, cachedInputTokens: 0, outputTokens: 23, thinkingTokens: 323 });
  });

  it("reads OpenAI's usage: reasoning inside completion_tokens, cached prompt tokens", async () => {
    const { f, sent } = fakeFetch(sse([
      { choices: [{ delta: { content: "x" }, finish_reason: "stop" }] },
      { choices: [], usage: { prompt_tokens: 1000, completion_tokens: 300, total_tokens: 1300, prompt_tokens_details: { cached_tokens: 800 }, completion_tokens_details: { reasoning_tokens: 250 } } },
    ]));
    const r = await new OpenAiCompatibleAdapter({ provider: "openai", baseUrl: "https://o.test/v1", maxTokensField: "max_completion_tokens", fetch: f })
      .call({ ...req, thinking: "default" }, signal, () => {});
    expect(r.usage).toEqual({ inputTokens: 1000, cachedInputTokens: 800, outputTokens: 50, thinkingTokens: 250 });
    expect(sent[0]!.body).toMatchObject({ max_completion_tokens: 300 });
    expect(sent[0]!.body).not.toHaveProperty("reasoning_effort");
  });

  it("turns an HTTP error into a ProviderError with the message and Retry-After", async () => {
    const { f } = fakeFetch(() => new Response(JSON.stringify([{ error: { code: 429, message: "Resource exhausted" } }]), { status: 429, headers: { "retry-after": "2" } }));
    const e = await new OpenAiCompatibleAdapter({ provider: "gemini", baseUrl: "https://g.test", fetch: f }).call(req, signal, () => {}).catch((e: unknown) => e);
    expect(e).toBeInstanceOf(ProviderError);
    expect(e).toMatchObject({ status: 429, message: "Resource exhausted", retryAfterMs: 2000, retryable: true });
    expect(new ProviderError(400, "x").retryable).toBe(false);
  });
});

describe("a stream that breaks off", () => {
  const openai = (events: unknown[]) => new OpenAiCompatibleAdapter({ provider: "gemini", baseUrl: "https://x", fetch: fakeFetch(sse(events)).f }).call(req, signal, () => {});
  const half = { choices: [{ delta: { content: "The loop on line 11 checks each" } }], usage: { completion_tokens: 8, prompt_tokens: 9, total_tokens: 17 } };

  it("is an error, never a finished answer", async () => {
    await expect(openai([half])).rejects.toMatchObject({ status: 502, retryable: true });
    await expect(openai([half, "[DONE]"])).rejects.toMatchObject({ status: 502 });
    const a = new AnthropicAdapter({ apiKey: "k", baseUrl: "https://x", fetch: fakeFetch(sse([{ type: "content_block_delta", delta: { type: "text_delta", text: "half" } }])).f });
    await expect(a.call(req, signal, () => {})).rejects.toMatchObject({ status: 502 });
  });
  it("reports an error event sent in the middle, plain or in Gemini's array", async () => {
    const error = { error: { code: 503, message: "high demand", status: "UNAVAILABLE" } };
    await expect(openai([half, error])).rejects.toMatchObject({ status: 503, message: "high demand" });
    await expect(openai([half, [error]])).rejects.toMatchObject({ status: 503 });
  });
});

describe("Anthropic adapter", () => {
  it("sends the system part for prompt caching, maps thinking, and reads text + usage", async () => {
    const { f, sent } = fakeFetch(sse([
      { type: "message_start", message: { usage: { input_tokens: 20, cache_read_input_tokens: 900, cache_creation_input_tokens: 0, output_tokens: 1 } } },
      { type: "content_block_start", index: 0, content_block: { type: "text", text: "" } },
      { type: "content_block_delta", index: 0, delta: { type: "text_delta", text: "Hello" } },
      { type: "content_block_delta", index: 0, delta: { type: "text_delta", text: " there" } },
      { type: "message_delta", delta: { stop_reason: "end_turn" }, usage: { output_tokens: 42 } },
      { type: "message_stop" },
    ]));
    const a = new AnthropicAdapter({ apiKey: "k", fetch: f });
    const r = await a.call({ ...req, thinking: "medium" }, signal, () => {});
    expect(r).toEqual({ text: "Hello there", usage: { inputTokens: 920, cachedInputTokens: 900, outputTokens: 42, thinkingTokens: 0 } });
    expect(sent[0]!.url).toBe("https://api.anthropic.com/v1/messages");
    expect(sent[0]!.init.headers).toMatchObject({ "x-api-key": "k", "anthropic-version": "2023-06-01" });
    expect(sent[0]!.body).toMatchObject({
      model: "m", max_tokens: 300, stream: true, thinking: { type: "adaptive" }, output_config: { effort: "medium" },
      system: [{ type: "text", text: "sys", cache_control: { type: "ephemeral" } }], messages: [{ role: "user", content: "q" }],
    });
  });

  it("treats a mid-stream overloaded error as retryable", async () => {
    const { f } = fakeFetch(sse([{ type: "error", error: { type: "overloaded_error", message: "Overloaded" } }]));
    const e = await new AnthropicAdapter({ fetch: f }).call(req, signal, () => {}).catch((e: unknown) => e);
    expect(e).toMatchObject({ status: 529, retryable: true });
  });
});

describe("config and prices", () => {
  it("is off without LLM_PROVIDER", () => {
    expect(loadLlmConfig({ GEMINI_API_KEY: "k" })).toBeNull();
  });

  it("uses the provider's own key variable, per-feature models, thinking and fallback", () => {
    const c = loadLlmConfig({
      LLM_PROVIDER: "gemini", GEMINI_API_KEY: "k", LLM_MODEL: "gemini-3.5-flash-lite", LLM_MODEL_SETTER: "big",
      LLM_THINKING_SETTER: "medium", LLM_FALLBACK_MODEL: "gemini-3.5-flash-lite", LLM_FALLBACK_MODEL_COACH: "other",
    })!;
    expect(c.apiKey).toBe("k");
    expect(c.baseUrl).toBe("https://generativelanguage.googleapis.com/v1beta/openai");
    expect(c.features.explainer).toEqual({ model: "gemini-3.5-flash-lite", thinking: "off", maxTokens: 800 }); // fallback = model: dropped
    expect(c.features.coach.fallbackModel).toBe("other");
    expect(c.features.setter).toMatchObject({ model: "big", thinking: "medium", fallbackModel: "gemini-3.5-flash-lite" });
    expect(loadLlmConfig({ LLM_PROVIDER: "ollama", LLM_MODEL: "qwen", OLLAMA_URL: "http://h:11434/" })!.baseUrl).toBe("http://h:11434/v1");
  });

  it("refuses a provider without a key or a model", () => {
    expect(() => loadLlmConfig({ LLM_PROVIDER: "gemini", LLM_MODEL: "m" })).toThrow(/GEMINI_API_KEY/);
    expect(() => loadLlmConfig({ LLM_PROVIDER: "gemini", GEMINI_API_KEY: "k" })).toThrow(/LLM_MODEL/);
  });

  it("in production wants the budgets, a price for every model, and no Ollama", () => {
    const base = { NODE_ENV: "production", LLM_PROVIDER: "gemini", LLM_API_KEY: "k", LLM_MODEL: "m", LLM_FALLBACK_MODEL: "f" };
    expect(() => loadLlmConfig(base)).toThrow(/LLM_MONTHLY_BUDGET/);
    const budgets = { ...base, LLM_MONTHLY_BUDGET: "20", LLM_DAILY_TOKENS_PER_USER: "50000" };
    expect(() => loadLlmConfig({ ...budgets, LLM_PRICES: '{"m":{"input":0.1,"output":0.4}}' })).toThrow(/no price for: f/);
    const c = loadLlmConfig({ ...budgets, LLM_PRICES: '{"m":{"input":0.1,"output":0.4},"f":{"input":1,"output":2}}' })!;
    expect(c).toMatchObject({ monthlyBudgetUsd: 20, dailyTokensPerUser: 50_000 });
    expect(() => loadLlmConfig({ ...budgets, LLM_PROVIDER: "ollama" })).toThrow(/development only/);
  });

  it("parses the price table and prices thinking as output", () => {
    expect(() => priceTable("{nope")).toThrow(/must be JSON/);
    expect(() => priceTable('{"m":{"input":-1,"output":1}}')).toThrow();
    const p = priceTable('{"m":{"input":0.1,"output":0.4,"cachedInput":0.025}}').m!;
    // 600×0.1 + 400×0.025 + (50+150)×0.4 = 150 micro-dollars
    expect(costUsd({ inputTokens: 1000, cachedInputTokens: 400, outputTokens: 50, thinkingTokens: 150 }, p)).toBe(0.00015);
    expect(costUsd({ inputTokens: 1000, cachedInputTokens: 0, outputTokens: 0, thinkingTokens: 0 }, undefined)).toBe(0);
  });
});
