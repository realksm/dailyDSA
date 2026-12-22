// pnpm dsa llm ping [--feature <f>] [question…]   one real call through the gateway, streamed, then the
//                                                  llm_calls row it wrote (tokens incl. thinking, latency, cost)
// pnpm dsa llm purge                                clear prompts/answers older than 30 days now (the server does it daily)
import { createPool } from "@dailydsa/db";
import { FEATURES, gatewayFromEnv, LlmError, purgeOldLlmText, type Feature } from "@dailydsa/llm";
import { ProblemError } from "./problem.js";

export async function llmCommand(args: string[], out: (s: string) => void): Promise<number> {
  const [sub, ...rest] = args;
  const pool = createPool();
  try {
    if (sub === "purge") {
      const r = await purgeOldLlmText(pool);
      out(`cleared ${r.calls} old prompts and ${r.cache} cached answers`);
      return 0;
    }
    if (sub !== "ping") throw new ProblemError("usage: pnpm dsa llm ping [--feature <feature>] [question…] | llm purge");

    const fi = rest.indexOf("--feature");
    const feature = (fi >= 0 ? rest.splice(fi, 2)[1] : "explainer") as Feature;
    if (!FEATURES.includes(feature)) throw new ProblemError(`--feature must be one of: ${FEATURES.join(", ")}`);
    const question = rest.join(" ") || "In one sentence: why does a binary search loop `while (lo < hi)` need `hi = mid`, not `hi = mid - 1`, when searching for the first true?";

    const gateway = gatewayFromEnv(pool);
    if (!gateway) throw new ProblemError("AI is off: set LLM_PROVIDER and LLM_MODEL (and the key), e.g. in the root .env");
    const f = gateway.config.features[feature];
    out(`${gateway.config.provider} · ${f.model} · thinking ${f.thinking} · feature ${feature}\n`);
    try {
      const a = await gateway.stream(
        { feature, promptVersion: "ping", system: "You are a concise programming tutor. Answer briefly.", messages: [{ role: "user", content: question }] },
        (d) => process.stdout.write(d),
      );
      process.stdout.write("\n\n");
      const row = (await pool.query(
        `SELECT id, status, attempts, input_tokens, cached_input_tokens, output_tokens, thinking_tokens, first_token_ms, latency_ms, cost_usd
           FROM llm_calls WHERE id = $1`,
        [a.callId],
      )).rows[0];
      out(`llm_calls #${row.id}: ${row.status}, ${row.attempts} attempt(s); tokens in ${row.input_tokens} (cached ${row.cached_input_tokens}), ` +
        `out ${row.output_tokens}, thinking ${row.thinking_tokens}; first token ${row.first_token_ms} ms, total ${row.latency_ms} ms; $${row.cost_usd}` +
        (gateway.config.prices[a.model] ? "" : ` (no price for ${a.model} in LLM_PRICES)`));
      return 0;
    } catch (e) {
      if (e instanceof LlmError) {
        const row = e.callId ? (await pool.query("SELECT error FROM llm_calls WHERE id = $1", [e.callId])).rows[0] : null;
        throw new ProblemError(`${e.code}: ${row?.error ?? e.message}`);
      }
      throw e;
    }
  } finally {
    await pool.end();
  }
}
