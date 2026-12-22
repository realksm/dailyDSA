// Vitest global setup. Tests that need Postgres or go-judge skip themselves when it isn't there, which
// is handy locally but would let CI go green while testing nothing. With REQUIRE_SERVICES=1 (set in CI),
// a database that is down or not fully migrated, or a go-judge that doesn't answer, fails the run.
import { readdir } from "node:fs/promises";
import { createPool } from "../src/pool.js";

export default async function requireServices(): Promise<void> {
  if (process.env.REQUIRE_SERVICES !== "1") return;
  const problems: string[] = [];

  const pool = createPool();
  try {
    const files = (await readdir(new URL("../migrations/", import.meta.url))).filter((f) => /^\d{3}_.+\.sql$/.test(f));
    const done = await pool.query<{ n: number }>("SELECT count(*)::int AS n FROM schema_migrations");
    if (done.rows[0]!.n < files.length) problems.push(`database has ${done.rows[0]!.n} of ${files.length} migrations (run pnpm db:migrate)`);
  } catch (e) {
    problems.push(`database not reachable: ${(e as Error).message}`);
  } finally {
    await pool.end();
  }

  const judgeUrl = process.env.JUDGE_URL ?? "http://127.0.0.1:5050";
  const judgeUp = await fetch(`${judgeUrl}/version`).then((r) => r.ok, () => false);
  if (!judgeUp) problems.push(`go-judge not answering at ${judgeUrl}`);

  if (problems.length) throw new Error(`REQUIRE_SERVICES=1 but:\n- ${problems.join("\n- ")}`);
}
