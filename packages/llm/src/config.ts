// LLM configuration from the environment (PLAN §14.1). Everything is optional in development: without
// LLM_PROVIDER the AI features stay off and the rest of the site works. Production refuses to start
// with a provider but no budget, no key, or a model without a price.
import { z } from "zod";
import { AnthropicAdapter } from "./anthropic.js";
import { OpenAiCompatibleAdapter } from "./openai.js";
import { priceTable, type PriceTable } from "./prices.js";
import { FEATURES, THINKING, type Adapter, type Feature, type Thinking } from "./types.js";

export const PROVIDERS = ["gemini", "openai", "anthropic", "ollama"] as const;
export type Provider = (typeof PROVIDERS)[number];

export interface FeatureConfig {
  model: string;
  fallbackModel?: string;
  thinking: Thinking;
  /** Answer cap; thinking counts against it on OpenAI-compatible APIs. */
  maxTokens: number;
}

export interface LlmConfig {
  provider: Provider;
  baseUrl: string;
  apiKey?: string;
  features: Record<Feature, FeatureConfig>;
  prices: PriceTable;
  /** Tokens (input + output + thinking) a member may use per IST day; unset = no limit. */
  dailyTokensPerUser?: number;
  /** USD per IST calendar month for the whole site; unset = no limit. */
  monthlyBudgetUsd?: number;
  /** No answer text this long after a request is sent: abort and retry. */
  firstTokenTimeoutMs: number;
  /** A whole attempt (sending to the last token) may take this long. */
  timeoutMs: number;
  /** Extra attempts on 429 / 5xx / network / timeout, per model. */
  retries: number;
  /** First backoff; doubles each retry, with jitter, capped at 8 s. */
  backoffMs: number;
}

const DEFAULT_URL: Record<Exclude<Provider, "ollama">, string> = {
  gemini: "https://generativelanguage.googleapis.com/v1beta/openai",
  openai: "https://api.openai.com/v1",
  anthropic: "https://api.anthropic.com/v1",
};
/** The provider's own key variable, used when LLM_API_KEY is unset (the dev .env has GEMINI_API_KEY). */
const KEY_VAR: Record<Provider, string | undefined> = {
  gemini: "GEMINI_API_KEY",
  openai: "OPENAI_API_KEY",
  anthropic: "ANTHROPIC_API_KEY",
  ollama: undefined,
};
/** Explainer and coach answer while the member waits: thinking off (PLAN §14.1). Others default off too until evals say otherwise. */
const DEFAULT_THINKING: Record<Feature, Thinking> = { explainer: "off", coach: "off", review: "off", setter: "off", lesson: "off" };
const DEFAULT_MAX_TOKENS: Record<Feature, number> = { explainer: 800, coach: 600, review: 800, setter: 4000, lesson: 800 };

const int = z.coerce.number().int().positive();
const env = z.object({
  NODE_ENV: z.string().optional(),
  LLM_PROVIDER: z.enum(PROVIDERS).optional(),
  LLM_API_KEY: z.string().min(1).optional(),
  LLM_BASE_URL: z.url().optional(),
  OLLAMA_URL: z.url().default("http://127.0.0.1:11434"),
  LLM_MODEL: z.string().min(1).optional(),
  LLM_FALLBACK_MODEL: z.string().min(1).optional(),
  LLM_PRICES: z.string().optional(),
  LLM_DAILY_TOKENS_PER_USER: int.optional(),
  LLM_MONTHLY_BUDGET: z.coerce.number().positive().optional(),
  LLM_FIRST_TOKEN_TIMEOUT_MS: int.default(15_000),
  LLM_TIMEOUT_MS: int.default(60_000),
  LLM_RETRIES: z.coerce.number().int().min(0).max(5).default(2),
  LLM_BACKOFF_MS: int.default(500),
});

/** null when LLM_PROVIDER is unset: the AI features are off. */
export function loadLlmConfig(source: NodeJS.ProcessEnv = process.env): LlmConfig | null {
  const e = env.parse(source);
  if (!e.LLM_PROVIDER) return null;
  const production = e.NODE_ENV === "production";
  const provider = e.LLM_PROVIDER;

  const features = {} as Record<Feature, FeatureConfig>;
  for (const f of FEATURES) {
    const up = f.toUpperCase();
    const model = source[`LLM_MODEL_${up}`] || e.LLM_MODEL;
    if (!model) throw new Error(`LLM_MODEL (or LLM_MODEL_${up}) must be set when LLM_PROVIDER is set`);
    const fallbackModel = source[`LLM_FALLBACK_MODEL_${up}`] || e.LLM_FALLBACK_MODEL;
    const thinking = z.enum(THINKING).default(DEFAULT_THINKING[f]).parse(source[`LLM_THINKING_${up}`] || undefined);
    const maxTokens = int.default(DEFAULT_MAX_TOKENS[f]).parse(source[`LLM_MAX_TOKENS_${up}`] || undefined);
    features[f] = { model, ...(fallbackModel && fallbackModel !== model ? { fallbackModel } : {}), thinking, maxTokens };
  }
  const prices = priceTable(e.LLM_PRICES);
  const keyVar = KEY_VAR[provider];
  const apiKey = e.LLM_API_KEY ?? (keyVar ? source[keyVar] || undefined : undefined);
  const baseUrl = (e.LLM_BASE_URL ?? (provider === "ollama" ? `${e.OLLAMA_URL.replace(/\/+$/, "")}/v1` : DEFAULT_URL[provider])).replace(/\/+$/, "");

  if (production) {
    if (provider === "ollama") throw new Error("LLM_PROVIDER=ollama is for development only");
    if (!apiKey) throw new Error("LLM_API_KEY must be set in production");
    if (!e.LLM_MONTHLY_BUDGET) throw new Error("LLM_MONTHLY_BUDGET must be set in production");
    if (!e.LLM_DAILY_TOKENS_PER_USER) throw new Error("LLM_DAILY_TOKENS_PER_USER must be set in production");
    const unpriced = [...new Set(FEATURES.flatMap((f) => [features[f].model, features[f].fallbackModel ?? []].flat()))].filter((m) => !prices[m]);
    if (unpriced.length) throw new Error(`LLM_PRICES has no price for: ${unpriced.join(", ")} (the monthly budget can't be kept)`);
  } else if (provider !== "ollama" && !apiKey) {
    throw new Error(`LLM_PROVIDER=${provider} needs LLM_API_KEY${keyVar ? ` or ${keyVar}` : ""}`);
  }

  return {
    provider,
    baseUrl,
    ...(apiKey ? { apiKey } : {}),
    features,
    prices,
    ...(e.LLM_DAILY_TOKENS_PER_USER ? { dailyTokensPerUser: e.LLM_DAILY_TOKENS_PER_USER } : {}),
    ...(e.LLM_MONTHLY_BUDGET ? { monthlyBudgetUsd: e.LLM_MONTHLY_BUDGET } : {}),
    firstTokenTimeoutMs: e.LLM_FIRST_TOKEN_TIMEOUT_MS,
    timeoutMs: e.LLM_TIMEOUT_MS,
    retries: e.LLM_RETRIES,
    backoffMs: e.LLM_BACKOFF_MS,
  };
}

/** The adapter for the configured provider. */
export function createAdapter(config: Pick<LlmConfig, "provider" | "baseUrl" | "apiKey">, fetchFn?: typeof fetch): Adapter {
  const common = { baseUrl: config.baseUrl, ...(config.apiKey ? { apiKey: config.apiKey } : {}), ...(fetchFn ? { fetch: fetchFn } : {}) };
  if (config.provider === "anthropic") return new AnthropicAdapter(common);
  return new OpenAiCompatibleAdapter({
    provider: config.provider,
    ...common,
    maxTokensField: config.provider === "openai" ? "max_completion_tokens" : "max_tokens",
  });
}

/**
 * Loads the git-ignored root .env into process.env in development (variables already set win).
 * Production takes its environment from the container (PLAN §15), so nothing is read there.
 */
export function loadDotEnv(file: string): boolean {
  if (process.env.NODE_ENV === "production") return false;
  try {
    process.loadEnvFile(file);
    return true;
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") return false;
    throw e;
  }
}
