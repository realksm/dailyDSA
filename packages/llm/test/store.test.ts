// PgLlmStore against the real tables (migration 011), inside a rolled-back transaction.
import fs from "node:fs";
import type pg from "pg";
import { afterAll, describe, expect, it } from "vitest";
import { createPool } from "@dailydsa/db";
import { purgeOldLlmText, PgLlmStore, setFeatureEnabled, ZERO_USAGE, type CallRecord } from "../src/index.js";

const pool = createPool();
const dbUp = await pool.query("SELECT 1 FROM llm_calls LIMIT 1").then(() => true, () => false);
afterAll(() => pool.end());

async function sandbox(fn: (db: pg.PoolClient) => Promise<void>) {
  const db = await pool.connect();
  try {
    await db.query("BEGIN");
    await db.query("DELETE FROM llm_calls");
    await db.query("DELETE FROM llm_cache");
    await fn(db);
  } finally {
    await db.query("ROLLBACK");
    db.release();
  }
}

const rec = (over: Partial<CallRecord> = {}): CallRecord => ({
  feature: "explainer", provider: "gemini", model: "m", promptVersion: "v1", thinking: "off", status: "ok",
  attempts: 1, fallbackUsed: false, cacheHit: false, usage: ZERO_USAGE, latencyMs: 900, costUsd: 0, ...over,
});

describe.skipIf(!dbUp)("PgLlmStore (needs db + migration 011)", () => {
  it("logs calls and sums a member's tokens (thinking included) and the month's cost", () =>
    sandbox(async (db) => {
      const s = new PgLlmStore(db);
      const user = (await db.query<{ id: number }>("SELECT id FROM users ORDER BY id LIMIT 1")).rows[0]?.id ?? null;
      const id = await s.logCall(rec({
        userId: user, usage: { inputTokens: 1000, cachedInputTokens: 200, outputTokens: 50, thinkingTokens: 150 }, costUsd: 0.000123,
        firstTokenMs: 640, guardrail: "pass", prompt: { system: "sys", messages: [{ role: "user", content: "q" }] }, answer: "a",
      }));
      await s.logCall(rec({ status: "refused", error: "budget_user: x", attempts: 0, costUsd: 0.5 }));
      const row = (await db.query("SELECT * FROM llm_calls WHERE id = $1", [id])).rows[0];
      expect(row).toMatchObject({ thinking_tokens: 150, cached_input_tokens: 200, first_token_ms: 640, cost_usd: "0.000123", guardrail: "pass", answer: "a" });
      expect(row.prompt).toEqual({ system: "sys", messages: [{ role: "user", content: "q" }] });
      const hourAgo = new Date(Date.now() - 3_600_000);
      if (user !== null) expect(await s.userTokensSince(user, hourAgo)).toBe(1200);
      expect(await s.costSince(hourAgo)).toBeCloseTo(0.500123, 6);
      expect(await s.costSince(new Date(Date.now() + 60_000))).toBe(0);
    }));

  it("caches answers and counts hits", () =>
    sandbox(async (db) => {
      const s = new PgLlmStore(db);
      expect(await s.cacheGet("k1")).toBeNull();
      await s.cachePut("k1", "explainer", "m", "answer");
      expect(await s.cacheGet("k1")).toBe("answer");
      expect(await s.cacheGet("k1")).toBe("answer");
      expect((await db.query("SELECT hits FROM llm_cache WHERE key = 'k1'")).rows[0].hits).toBe(2);
    }));

  it("has a switch per feature; the coach starts off (migration 014)", () =>
    sandbox(async (db) => {
      const s = new PgLlmStore(db);
      await db.query(fs.readFileSync(new URL("../../db/migrations/014_coach_off.sql", import.meta.url), "utf8"));
      expect(await s.featureEnabled("coach")).toBe(false);
      await setFeatureEnabled(db, "coach", true, null);
      expect(await s.featureEnabled("coach")).toBe(true);
      await setFeatureEnabled(db, "coach", false, null);
      expect(await s.featureEnabled("coach")).toBe(false);
      expect(await s.featureEnabled("explainer")).toBe(true);
    }));

  it("clears prompts and answers after 30 days, keeps the numbers, and drops old cache entries", () =>
    sandbox(async (db) => {
      const s = new PgLlmStore(db);
      const old = await s.logCall(rec({ prompt: { system: "s", messages: [] }, answer: "old", usage: { ...ZERO_USAGE, outputTokens: 9 } }));
      const fresh = await s.logCall(rec({ prompt: { system: "s", messages: [] }, answer: "new" }));
      await db.query("UPDATE llm_calls SET created_at = now() - interval '31 days' WHERE id = $1", [old]);
      await s.cachePut("old", "explainer", "m", "x");
      await db.query("UPDATE llm_cache SET created_at = now() - interval '31 days' WHERE key = 'old'");
      await s.cachePut("new", "explainer", "m", "y");
      expect(await purgeOldLlmText(db)).toEqual({ calls: 1, cache: 1 });
      const rows = (await db.query("SELECT id, prompt, answer, output_tokens FROM llm_calls ORDER BY id")).rows;
      expect(rows).toEqual([
        { id: String(old), prompt: null, answer: null, output_tokens: 9 },
        { id: String(fresh), prompt: { system: "s", messages: [] }, answer: "new", output_tokens: 0 },
      ]);
      expect(await s.cacheGet("old")).toBeNull();
      expect(await s.cacheGet("new")).toBe("y");
    }));
});
