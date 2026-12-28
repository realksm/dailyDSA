// The OpenAI-compatible adapter: OpenAI, Gemini (generativelanguage.googleapis.com/v1beta/openai) and
// Ollama (/v1) all speak /chat/completions, so each is only a base URL and a key (PLAN §14.1).
import { errorText, retryAfterMs, sseData } from "./sse.js";
import { ProviderError, type Adapter, type AdapterRequest, type AdapterResult, type Usage } from "./types.js";

export interface OpenAiOptions {
  provider: string;
  baseUrl: string;
  apiKey?: string;
  /** OpenAI's own reasoning models want max_completion_tokens; Gemini and Ollama take max_tokens. */
  maxTokensField?: "max_tokens" | "max_completion_tokens";
  fetch?: typeof fetch;
}

interface Chunk {
  choices?: { delta?: { content?: string | null }; finish_reason?: string | null }[];
  error?: { code?: number | string | null; message?: string };
  usage?: {
    prompt_tokens?: number;
    completion_tokens?: number;
    total_tokens?: number;
    prompt_tokens_details?: { cached_tokens?: number };
    completion_tokens_details?: { reasoning_tokens?: number };
  } | null;
}

/**
 * Providers count thinking differently: OpenAI puts reasoning_tokens inside completion_tokens; Gemini
 * leaves them out of completion_tokens and only total_tokens shows them (checked 2026-12-22: "low"
 * gave prompt 18, completion 23, total 364).
 */
export function openAiUsage(u: NonNullable<Chunk["usage"]>): Usage {
  const input = u.prompt_tokens ?? 0;
  const completion = u.completion_tokens ?? 0;
  const reasoning = u.completion_tokens_details?.reasoning_tokens;
  const thinking = reasoning ?? Math.max(0, (u.total_tokens ?? 0) - input - completion);
  return {
    inputTokens: input,
    cachedInputTokens: u.prompt_tokens_details?.cached_tokens ?? 0,
    outputTokens: reasoning !== undefined ? Math.max(0, completion - reasoning) : completion,
    thinkingTokens: thinking,
  };
}

export class OpenAiCompatibleAdapter implements Adapter {
  readonly provider: string;
  private readonly url: string;
  private readonly fetch: typeof fetch;

  constructor(private readonly opts: OpenAiOptions) {
    this.provider = opts.provider;
    this.url = `${opts.baseUrl.replace(/\/+$/, "")}/chat/completions`;
    this.fetch = opts.fetch ?? fetch;
  }

  async call(req: AdapterRequest, signal: AbortSignal, onText: (delta: string) => void): Promise<AdapterResult> {
    const body: Record<string, unknown> = {
      model: req.model,
      stream: true,
      stream_options: { include_usage: true },
      [this.opts.maxTokensField ?? "max_tokens"]: req.maxTokens,
      messages: [{ role: "system", content: req.system }, ...req.messages],
    };
    if (req.thinking !== "default") body.reasoning_effort = req.thinking === "off" ? "none" : req.thinking;

    const res = await this.fetch(this.url, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        ...(this.opts.apiKey ? { authorization: `Bearer ${this.opts.apiKey}` } : {}),
      },
      body: JSON.stringify(body),
      signal,
    });
    if (!res.ok || !res.body) throw new ProviderError(res.status, await errorText(res), retryAfterMs(res));

    let text = "";
    let usage: Usage | undefined;
    let finished = false;
    for await (const data of sseData(res.body)) {
      const parsed = JSON.parse(data) as Chunk | Chunk[]; // Gemini wraps its errors in an array
      const chunk = (Array.isArray(parsed) ? parsed[0] : parsed) ?? {};
      if (chunk.error) {
        const status = Number(chunk.error.code);
        throw new ProviderError(status >= 400 ? status : 500, chunk.error.message ?? "stream error");
      }
      if (chunk.choices?.[0]?.finish_reason) finished = true;
      const delta = chunk.choices?.[0]?.delta?.content;
      if (delta) {
        text += delta;
        onText(delta);
      }
      if (chunk.usage) usage = openAiUsage(chunk.usage); // cumulative on Gemini, last chunk only on OpenAI
    }
    // Every whole answer names its finish reason. Without one the connection ended early, and half an
    // answer must not be shown as done, or cached (seen on Gemini, 2026-12-28).
    if (!finished) throw new ProviderError(502, "the stream ended before the answer did");
    // No usage (an old Ollama): count nothing rather than guess.
    return { text, usage: usage ?? { inputTokens: 0, cachedInputTokens: 0, outputTokens: 0, thinkingTokens: 0 } };
  }
}
