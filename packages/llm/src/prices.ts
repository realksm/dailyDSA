// The per-model price table (LLM_PRICES) and the cost of one answer. Prices are USD per million tokens;
// thinking is billed as output. A model without a price costs 0 (allowed in development only, see config).
import { z } from "zod";
import type { Usage } from "./types.js";

const price = z.object({
  input: z.number().nonnegative(),
  output: z.number().nonnegative(),
  /** Input read from the provider's prompt cache; the input price when not given. */
  cachedInput: z.number().nonnegative().optional(),
});
export type Price = z.infer<typeof price>;
export type PriceTable = Record<string, Price>;

/** e.g. LLM_PRICES='{"gemini-3.5-flash-lite":{"input":0.1,"output":0.4,"cachedInput":0.025}}' */
export function priceTable(json: string | undefined): PriceTable {
  if (!json?.trim()) return {};
  let raw: unknown;
  try {
    raw = JSON.parse(json);
  } catch {
    throw new Error("LLM_PRICES must be JSON: {\"<model>\": {\"input\": <usd per M>, \"output\": <usd per M>, \"cachedInput\"?: <usd per M>}}");
  }
  return z.record(z.string(), price).parse(raw);
}

/** USD, rounded to the column's 6 decimals. */
export function costUsd(usage: Usage, p: Price | undefined): number {
  if (!p) return 0;
  const cached = Math.min(usage.cachedInputTokens, usage.inputTokens);
  // tokens × USD per million = micro-dollars
  const micro =
    (usage.inputTokens - cached) * p.input +
    cached * (p.cachedInput ?? p.input) +
    (usage.outputTokens + usage.thinkingTokens) * p.output;
  return Math.round(micro) / 1e6;
}
