// Shared types of the LLM gateway (PLAN §14.1).

/** The features that call a model. Each has its own model, fallback, thinking level and on/off switch. */
export const FEATURES = ["explainer", "coach", "review", "setter", "lesson"] as const;
export type Feature = (typeof FEATURES)[number];

/**
 * How much the model may think before answering. "off" turns thinking off (explainer and coach: a
 * thinking model took 7–23 s to its first token in the 2026-12-22 tests); "default" sends nothing and
 * leaves it to the model.
 */
export const THINKING = ["off", "low", "medium", "high", "default"] as const;
export type Thinking = (typeof THINKING)[number];

export interface Message {
  role: "user" | "assistant";
  content: string;
}

/** Token counts of one answer, normalised across providers. */
export interface Usage {
  inputTokens: number;
  /** The part of inputTokens read from the provider's prompt cache (cheaper). */
  cachedInputTokens: number;
  /** Visible answer tokens, thinking excluded. */
  outputTokens: number;
  /** Thinking tokens: billed as output, not in outputTokens. */
  thinkingTokens: number;
}

export const ZERO_USAGE: Usage = { inputTokens: 0, cachedInputTokens: 0, outputTokens: 0, thinkingTokens: 0 };

/** What an adapter sends to its provider. */
export interface AdapterRequest {
  model: string;
  /** The long fixed part (rules + statement) goes here, first, so provider prompt caching can reuse it. */
  system: string;
  messages: Message[];
  maxTokens: number;
  thinking: Thinking;
}

export interface AdapterResult {
  text: string;
  usage: Usage;
}

/**
 * One provider API. Always streams (so the gateway can time the first token and cut a stalled
 * answer); `onText` gets each piece of answer text. Throws ProviderError for an HTTP error; a fetch
 * that fails (network) or is aborted throws whatever fetch throws.
 */
export interface Adapter {
  readonly provider: string;
  call(req: AdapterRequest, signal: AbortSignal, onText: (delta: string) => void): Promise<AdapterResult>;
}

/** An HTTP error from a provider. 429 and 5xx are retried. */
export class ProviderError extends Error {
  constructor(
    readonly status: number,
    message: string,
    /** From a Retry-After header, if any. */
    readonly retryAfterMs?: number,
  ) {
    super(message);
    this.name = "ProviderError";
  }
  get retryable(): boolean {
    return this.status === 429 || this.status >= 500;
  }
}

export type LlmErrorCode =
  | "disabled" // no provider configured, or the admin switched the feature off
  | "budget_user" // the member's daily tokens are used up
  | "budget_month" // the site's monthly budget is used up
  | "timeout" // no first token / no end in time, after retries and fallback
  | "cancelled" // the caller aborted (the browser went away)
  | "unavailable" // the provider kept failing (429 / 5xx / network), fallback too
  | "provider"; // the provider refused the request (4xx other than 429): a bug on our side

/** What a feature gets when the gateway can't answer. `message` is safe to show a member. */
export class LlmError extends Error {
  constructor(
    readonly code: LlmErrorCode,
    message: string,
    /** The llm_calls row written for this attempt, if any. */
    readonly callId?: number,
  ) {
    super(message);
    this.name = "LlmError";
  }
}
