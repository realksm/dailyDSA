// The Anthropic adapter (Messages API, streamed). Thinking: "off" sends no thinking field and the
// lowest effort; low / medium / high turn on adaptive thinking at that effort. Older models that only
// take thinking.type "enabled" with a token budget are not supported here.
// Anthropic reports thinking inside output_tokens without a separate count, so thinkingTokens is 0 and
// the thinking cost is already in the output cost.
import { errorText, retryAfterMs, sseData } from "./sse.js";
import { ProviderError, type Adapter, type AdapterRequest, type AdapterResult, type Usage } from "./types.js";

export interface AnthropicOptions {
  apiKey?: string;
  baseUrl?: string;
  fetch?: typeof fetch;
}

interface Event {
  type: string;
  message?: { usage?: AnthropicUsage };
  delta?: { type?: string; text?: string };
  usage?: AnthropicUsage;
  error?: { type?: string; message?: string };
}
interface AnthropicUsage {
  input_tokens?: number;
  output_tokens?: number;
  cache_read_input_tokens?: number;
  cache_creation_input_tokens?: number;
}

export class AnthropicAdapter implements Adapter {
  readonly provider = "anthropic";
  private readonly url: string;
  private readonly fetch: typeof fetch;

  constructor(private readonly opts: AnthropicOptions) {
    this.url = `${(opts.baseUrl ?? "https://api.anthropic.com/v1").replace(/\/+$/, "")}/messages`;
    this.fetch = opts.fetch ?? fetch;
  }

  async call(req: AdapterRequest, signal: AbortSignal, onText: (delta: string) => void): Promise<AdapterResult> {
    const body: Record<string, unknown> = {
      model: req.model,
      max_tokens: req.maxTokens,
      stream: true,
      // The fixed part is marked for prompt caching (PLAN §14.1: rules + statement first).
      system: [{ type: "text", text: req.system, cache_control: { type: "ephemeral" } }],
      messages: req.messages,
    };
    if (req.thinking === "off") body.output_config = { effort: "low" };
    else if (req.thinking !== "default") {
      body.thinking = { type: "adaptive" };
      body.output_config = { effort: req.thinking };
    }

    const res = await this.fetch(this.url, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "anthropic-version": "2023-06-01",
        ...(this.opts.apiKey ? { "x-api-key": this.opts.apiKey } : {}),
      },
      body: JSON.stringify(body),
      signal,
    });
    if (!res.ok || !res.body) throw new ProviderError(res.status, await errorText(res), retryAfterMs(res));

    let text = "";
    let input = 0, cacheRead = 0, cacheWrite = 0, output = 0;
    let finished = false;
    for await (const data of sseData(res.body)) {
      const ev = JSON.parse(data) as Event;
      if (ev.type === "message_start" && ev.message?.usage) {
        const u = ev.message.usage;
        input = u.input_tokens ?? 0;
        cacheRead = u.cache_read_input_tokens ?? 0;
        cacheWrite = u.cache_creation_input_tokens ?? 0;
        output = u.output_tokens ?? 0;
      } else if (ev.type === "content_block_delta" && ev.delta?.type === "text_delta" && ev.delta.text) {
        text += ev.delta.text;
        onText(ev.delta.text);
      } else if (ev.type === "message_delta" && ev.usage) {
        output = ev.usage.output_tokens ?? output;
      } else if (ev.type === "message_stop") {
        finished = true;
      } else if (ev.type === "error") {
        // overloaded_error mid-stream: treat like a 529 so it is retried (if nothing was shown yet)
        throw new ProviderError(ev.error?.type === "overloaded_error" ? 529 : 500, ev.error?.message ?? "stream error");
      }
    }
    if (!finished) throw new ProviderError(502, "the stream ended before the answer did"); // see openai.ts
    // input_tokens excludes cached reads and cache writes; the gateway's input count includes them.
    const usage: Usage = {
      inputTokens: input + cacheRead + cacheWrite,
      cachedInputTokens: cacheRead,
      outputTokens: output,
      thinkingTokens: 0,
    };
    return { text, usage };
  }
}
