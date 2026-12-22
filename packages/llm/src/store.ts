// Where the gateway keeps its state: the llm_calls log, the answer cache, the per-feature switch and the
// budget sums. PgLlmStore is the real one (migration 011); MemoryLlmStore is for tests.
import type pg from "pg";
import type { Feature, Message, Thinking, Usage } from "./types.js";

export type CallStatus = "ok" | "error" | "timeout" | "cancelled" | "refused";

export interface CallRecord {
  userId?: number | null;
  feature: Feature;
  problemId?: number | null;
  provider: string;
  model: string;
  promptVersion: string;
  thinking: Thinking;
  status: CallStatus;
  error?: string | null;
  attempts: number;
  fallbackUsed: boolean;
  cacheHit: boolean;
  usage: Usage;
  firstTokenMs?: number | null;
  latencyMs: number;
  costUsd: number;
  guardrail?: string | null;
  prompt?: { system: string; messages: Message[] } | null;
  answer?: string | null;
}

export interface LlmStore {
  featureEnabled(feature: Feature): Promise<boolean>;
  /** Input + output + thinking tokens of a member's calls since `since`. */
  userTokensSince(userId: number, since: Date): Promise<number>;
  /** Cost of every call since `since`, USD. */
  costSince(since: Date): Promise<number>;
  /** A cached answer (and counts the hit), or null. */
  cacheGet(key: string): Promise<string | null>;
  cachePut(key: string, feature: Feature, model: string, answer: string): Promise<void>;
  /** Writes one llm_calls row; returns its id. */
  logCall(rec: CallRecord): Promise<number>;
}

type Db = pg.Pool | pg.ClientBase;

export class PgLlmStore implements LlmStore {
  constructor(private readonly db: Db) {}

  async featureEnabled(feature: Feature): Promise<boolean> {
    const r = await this.db.query<{ enabled: boolean }>("SELECT enabled FROM llm_features WHERE feature = $1", [feature]);
    return r.rows[0]?.enabled ?? true; // a feature without a row is on
  }

  async userTokensSince(userId: number, since: Date): Promise<number> {
    const r = await this.db.query<{ n: string }>(
      `SELECT coalesce(sum(input_tokens + output_tokens + thinking_tokens), 0) AS n
         FROM llm_calls WHERE user_id = $1 AND created_at >= $2`,
      [userId, since],
    );
    return Number(r.rows[0]!.n);
  }

  async costSince(since: Date): Promise<number> {
    const r = await this.db.query<{ usd: string }>("SELECT coalesce(sum(cost_usd), 0) AS usd FROM llm_calls WHERE created_at >= $1", [since]);
    return Number(r.rows[0]!.usd);
  }

  async cacheGet(key: string): Promise<string | null> {
    const r = await this.db.query<{ answer: string }>(
      "UPDATE llm_cache SET hits = hits + 1, last_hit_at = now() WHERE key = $1 RETURNING answer",
      [key],
    );
    return r.rows[0]?.answer ?? null;
  }

  async cachePut(key: string, feature: Feature, model: string, answer: string): Promise<void> {
    await this.db.query(
      `INSERT INTO llm_cache (key, feature, model, answer) VALUES ($1, $2, $3, $4)
       ON CONFLICT (key) DO UPDATE SET answer = EXCLUDED.answer, created_at = now()`,
      [key, feature, model, answer],
    );
  }

  async logCall(c: CallRecord): Promise<number> {
    const r = await this.db.query<{ id: string }>(
      `INSERT INTO llm_calls (user_id, feature, problem_id, provider, model, prompt_version, thinking, status, error,
         attempts, fallback_used, cache_hit, input_tokens, cached_input_tokens, output_tokens, thinking_tokens,
         first_token_ms, latency_ms, cost_usd, guardrail, prompt, answer)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22) RETURNING id`,
      [
        c.userId ?? null, c.feature, c.problemId ?? null, c.provider, c.model, c.promptVersion, c.thinking, c.status, c.error ?? null,
        c.attempts, c.fallbackUsed, c.cacheHit, c.usage.inputTokens, c.usage.cachedInputTokens, c.usage.outputTokens, c.usage.thinkingTokens,
        c.firstTokenMs ?? null, c.latencyMs, c.costUsd, c.guardrail ?? null, c.prompt ? JSON.stringify(c.prompt) : null, c.answer ?? null,
      ],
    );
    return Number(r.rows[0]!.id);
  }
}

/** The admin switch (PLAN §14.10): takes effect on the next call, no restart. */
export async function setFeatureEnabled(db: Db, feature: Feature, enabled: boolean, by: number | null): Promise<void> {
  await db.query(
    `INSERT INTO llm_features (feature, enabled, updated_by) VALUES ($1, $2, $3)
     ON CONFLICT (feature) DO UPDATE SET enabled = $2, updated_by = $3, updated_at = now()`,
    [feature, enabled, by],
  );
}

/**
 * PLAN §14.1: full prompts and answers are kept 30 days, the numbers for good. Cached answers can
 * hold a member's code too, so they go after the same time.
 */
export async function purgeOldLlmText(db: Db, days = 30): Promise<{ calls: number; cache: number }> {
  const calls = await db.query(
    `UPDATE llm_calls SET prompt = NULL, answer = NULL
      WHERE created_at < now() - make_interval(days => $1) AND (prompt IS NOT NULL OR answer IS NOT NULL)`,
    [days],
  );
  const cache = await db.query("DELETE FROM llm_cache WHERE created_at < now() - make_interval(days => $1)", [days]);
  return { calls: calls.rowCount ?? 0, cache: cache.rowCount ?? 0 };
}

/** In-memory store for tests (and for features' own tests later). */
export class MemoryLlmStore implements LlmStore {
  calls: (CallRecord & { id: number; at: Date })[] = [];
  cache = new Map<string, { answer: string; hits: number }>();
  disabled = new Set<Feature>();
  now: () => Date = () => new Date();

  async featureEnabled(feature: Feature) {
    return !this.disabled.has(feature);
  }
  async userTokensSince(userId: number, since: Date) {
    return this.calls
      .filter((c) => c.userId === userId && c.at >= since)
      .reduce((n, c) => n + c.usage.inputTokens + c.usage.outputTokens + c.usage.thinkingTokens, 0);
  }
  async costSince(since: Date) {
    return this.calls.filter((c) => c.at >= since).reduce((n, c) => n + c.costUsd, 0);
  }
  async cacheGet(key: string) {
    const e = this.cache.get(key);
    if (!e) return null;
    e.hits++;
    return e.answer;
  }
  async cachePut(key: string, _feature: Feature, _model: string, answer: string) {
    this.cache.set(key, { answer, hits: 0 });
  }
  async logCall(rec: CallRecord) {
    const id = this.calls.length + 1;
    this.calls.push({ ...rec, id, at: this.now() });
    return id;
  }
}
