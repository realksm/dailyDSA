import type pg from "pg";
import { createAdapter, loadLlmConfig } from "./config.js";
import { createGateway, type Gateway } from "./gateway.js";
import { PgLlmStore } from "./store.js";

export * from "./types.js";
export * from "./config.js";
export * from "./prices.js";
export * from "./store.js";
export * from "./gateway.js";
export * from "./guard.js";
export { OpenAiCompatibleAdapter, openAiUsage } from "./openai.js";
export { AnthropicAdapter } from "./anthropic.js";
export { FakeAdapter, type FakeStep } from "./fake.js";

/** The gateway from the environment and the database, or null when no provider is configured (AI off). */
export function gatewayFromEnv(db: pg.Pool, env: NodeJS.ProcessEnv = process.env): Gateway | null {
  const config = loadLlmConfig(env);
  if (!config) return null;
  return createGateway({ config, store: new PgLlmStore(db), adapter: createAdapter(config) });
}
