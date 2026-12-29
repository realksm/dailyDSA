// The final test: when it opens, which problems it picks, what is closed meanwhile, and what counts.
// Runs in a rolled-back transaction with its own bank; no judge needed (verdicts are written directly).
import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import session from "express-session";
import type pg from "pg";
import request from "supertest";
import { afterAll, describe, expect, it } from "vitest";
import { createPool } from "@dailydsa/db";
import { writeTests } from "@dailydsa/judge";
import { FINAL_TEST, type Enrolment, type ProblemView, type ProgrammeView, type SubmissionView } from "@dailydsa/shared";
import { createApp } from "../src/app.js";
import { loadConfig } from "../src/config.js";
import { addDays } from "../src/ist.js";
import { memoryMailer } from "../src/mailer.js";
import { createUser } from "../src/users.js";

const dataDir = await mkdtemp(path.join(os.tmpdir(), "dsa-final-test-"));
const config = loadConfig({ NODE_ENV: "test", DATA_DIR: dataDir });
const pool = createPool(config.databaseUrl);
const dbUp = await pool.query("SELECT 1 FROM test_attempts LIMIT 1").then(() => true, () => false);
afterAll(async () => {
  await pool.end();
  await rm(dataDir, { recursive: true, force: true });
});

const START = "2030-01-07";
const WEEK12 = addDays(START, 77);
const at = (day: string) => new Date(`${day}T12:00:00+05:30`);
const PATTERNS = ["two-pointers", "sliding-window", "prefix-sums", "dp-1d"];
let seq = 0;

async function sandbox(fn: (h: Awaited<ReturnType<typeof harness>>) => Promise<void>) {
  const db = await pool.connect();
  try {
    await db.query("BEGIN");
    await db.query("UPDATE problems SET active = false");
    await db.query("UPDATE submissions SET status = 'done' WHERE status <> 'done'");
    await db.query("UPDATE site_features SET enabled = true WHERE feature = 'certifications'");
    await fn(await harness(db));
  } finally {
    await db.query("ROLLBACK");
    db.release();
  }
}

async function harness(db: pg.PoolClient) {
  const clock = { t: at(WEEK12) };
  const nested: Record<string, string> = { BEGIN: "SAVEPOINT s", COMMIT: "RELEASE SAVEPOINT s", ROLLBACK: "ROLLBACK TO SAVEPOINT s" };
  const query = (sql: string, args?: unknown[]) => db.query(nested[sql] ?? sql, args);
  const asPool = { query, connect: async () => ({ query, release: () => {} }) } as unknown as pg.Pool;
  const app = createApp({ config, pool: asPool, sessionStore: new session.MemoryStore(), mailer: memoryMailer(), now: () => clock.t });
  const problem = async (pattern: string, kind: "test" | "track" = "test") => {
    const slug = `zz-final-${Date.now()}-${++seq}`;
    const hash = await writeTests(dataDir, slug, [{ input: "1\n", answer: "1\n" }, { input: "SECRET\n", answer: "2\n" }]);
    await db.query(
      `INSERT INTO problems (slug, title, kind, pattern_slug, statement_md, time_limits, sample_count, test_count, tests_hash, validated_at)
       VALUES ($1, $1, $2, $3, 'Do it.', '{"cpp":500,"java":500,"py":500}', 1, 2, $4, now())`, [slug, kind, pattern, hash]);
    return slug;
  };
  const signIn = async (o: { enrolled?: boolean; role?: "solver" | "admin" } = {}) => {
    const email = `f${Date.now()}-${++seq}@final-test.local`;
    const user = await createUser(db, { email, name: "F", password: "whatever123", role: o.role ?? "solver" });
    if (o.enrolled ?? true) await db.query("INSERT INTO enrolments (user_id, starts_on, amount_inr, paid_on, reference) VALUES ($1, $2, 1, $2, 'x')", [user.id, START]);
    const agent = request.agent(app);
    expect((await agent.post("/api/auth/login").send({ email, password: "whatever123" })).status).toBe(200);
    const view = async () => (await agent.get("/api/programme")).body as ProgrammeView;
    return {
      agent, user, view,
      start: () => agent.post("/api/programme/test/start").send({}),
      finish: () => agent.post("/api/programme/test/finish").send({}),
      page: (slug: string) => agent.get(`/api/problems/${slug}`),
      /** Sends a Submit and writes the judge's answer for it. */
      submit: async (slug: string, verdict: "AC" | "WA" | null) => {
        clock.t = new Date(clock.t.getTime() + 6000); // one every 5 s
        const r = await agent.post(`/api/problems/${slug}/submit`).send({ lang: "py", code: "print(1)" });
        if (r.status !== 202) return r;
        const result = { verdict, maxCpuMs: 1, maxMemoryKb: 1, tests: [
          { index: 0, verdict: "AC", cpuMs: 1, memoryKb: 1, input: "1\n" }, { index: 1, verdict, cpuMs: 1, memoryKb: 1, input: "SECRET\n", expected: "2\n", output: "3\n" }] };
        if (verdict) await db.query("UPDATE submissions SET status = 'done', verdict = $2, result = $3, finished_at = now() WHERE id = $1", [r.body.id, verdict, JSON.stringify(result)]);
        return r;
      },
    };
  };
  const bank = async (n: number) => { for (let i = 0; i < n; i++) await problem(PATTERNS[i % PATTERNS.length]!); };
  return { db, clock, problem, signIn, bank };
}

describe.skipIf(!dbUp)("final test (needs db + migration 020)", () => {
  it("opens in week 12, for enrolled members, once there are enough problems", () =>
    sandbox(async ({ clock, signIn, bank }) => {
      const m = await signIn();
      clock.t = at(addDays(WEEK12, -1));
      expect((await m.view()).test).toMatchObject({ state: "locked", opensOn: WEEK12, attemptsLeft: 2, attempts: [] });
      expect((await m.start()).body.error.code).toBe("test_not_ready");
      clock.t = at(WEEK12);
      await bank(3);
      expect((await m.view()).test!.state).toBe("preparing");
      expect((await m.start()).status).toBe(409);
      await bank(1);
      expect((await m.view()).test!.state).toBe("ready");

      const guest = await signIn({ enrolled: false });
      expect((await guest.view()).test).toBeNull();
      expect((await guest.start()).status).toBe(409);
    }));

  it("gives 4 problems from different patterns, only to that member, only while it runs", () =>
    sandbox(async ({ db, clock, signIn, bank }) => {
      await bank(12);
      const m = await signIn(), other = await signIn();
      const t = ((await m.start()).body as ProgrammeView).test!;
      expect(t).toMatchObject({ state: "running", leftMs: 3 * 3_600_000, attemptsLeft: 1 });
      const slugs = t.attempts[0]!.problems.map((p) => p.slug);
      expect(new Set(slugs).size).toBe(FINAL_TEST.problems);
      const patterns = await db.query("SELECT DISTINCT pattern_slug FROM problems WHERE slug = ANY($1)", [slugs]);
      expect(patterns.rowCount).toBe(4);
      expect((await m.start()).status).toBe(409); // one at a time

      clock.t = new Date(clock.t.getTime() + 60_000);
      const page = (await m.page(slugs[0]!)).body as ProblemView;
      expect(page).toMatchObject({ kind: "test", status: "new", pattern: null, solutionsUnlocked: false, test: { leftMs: 3 * 3_600_000 - 60_000 } });
      expect(page.test!.problems.map((p) => p.slug)).toEqual(slugs);
      expect((await other.page(slugs[0]!)).status).toBe(404);
      expect((await other.submit(slugs[0]!, "AC")).status).toBe(404);

      clock.t = new Date(at(WEEK12).getTime() + 3 * 3_600_000); // the last moment is over
      expect((await m.page(slugs[0]!)).status).toBe(404);
      expect((await m.submit(slugs[0]!, "AC")).status).toBe(404);
      expect((await m.view()).test).toMatchObject({ state: "locked", opensOn: addDays(WEEK12, 7), leftMs: null });
    }));

  it("closes hints, solutions and AI help everywhere while it runs", () =>
    sandbox(async ({ signIn, bank, problem }) => {
      await bank(4);
      const m = await signIn(), other = await signIn();
      const track = await problem("two-pointers", "track");
      const calls = (x: typeof m) => [
        x.agent.post(`/api/problems/${track}/hints`).send({ level: 1 }), x.agent.post(`/api/problems/${track}/unlock-solutions`).send({}),
        x.agent.get(`/api/problems/${track}/solutions`), x.agent.get(`/api/Problems/${track}/Solutions/`), x.agent.get(`/api/problems/${track}/coach`),
        x.agent.post(`/api/problems/${track}/coach`).send({}), x.agent.post("/api/submissions/1/explain").send({}),
      ];
      await m.start();
      for (const c of calls(m)) expect((await c).body.error.code).toBe("test_running");
      for (const c of calls(other)) expect((await c).body.error?.code).not.toBe("test_running");
      await m.finish();
      for (const c of calls(m)) expect((await c).body.error?.code).not.toBe("test_running");
    }));

  it("passes with 3 of 4, counts what was sent in time, and stays out of the member's record", () =>
    sandbox(async ({ db, clock, signIn, bank }) => {
      await bank(8);
      const m = await signIn(), admin = await signIn({ enrolled: false, role: "admin" });
      const slugs = ((await m.start()).body as ProgrammeView).test!.attempts[0]!.problems.map((p) => p.slug);
      const wa = await m.submit(slugs[0]!, "WA");
      const seen = (await m.agent.get(`/api/submissions/${wa.body.id}`)).body as SubmissionView;
      expect(JSON.stringify(seen)).not.toContain("SECRET"); // hidden tests stay hidden
      expect(seen).toMatchObject({ verdict: "WA", explainable: false });
      expect(seen.result!.tests[0]!.input).toBe("1\n"); // the samples don't
      expect(JSON.stringify((await admin.agent.get(`/api/submissions/${wa.body.id}`)).body)).toContain("SECRET");
      expect((await m.page(slugs[0]!)).body.status).toBe("attempted");

      for (const s of slugs.slice(0, 2)) await m.submit(s, "AC");
      await m.submit(slugs[0]!, "AC"); // the same one again doesn't add
      expect((await m.view()).test!.attempts[0]).toMatchObject({ solved: 2, passed: false });
      const late = await m.submit(slugs[2]!, null); // sent in time, judged after the end
      clock.t = new Date(at(WEEK12).getTime() + 4 * 3_600_000);
      expect((await m.view()).test!.attempts[0]).toMatchObject({ solved: 2, running: false, judging: true });
      await db.query("UPDATE submissions SET status = 'done', verdict = 'AC' WHERE id = $1", [late.body.id]);
      expect((await m.view()).test).toMatchObject({ state: "passed", attempts: [{ solved: 3, passed: true, judging: false }] });
      expect((await m.start()).status).toBe(409);

      expect((await m.agent.get("/api/history")).text).not.toContain(slugs[0]);
      expect((await m.agent.get("/api/submissions")).text).not.toContain(slugs[0]);
      expect((await admin.agent.get("/api/admin/problems")).text).not.toContain(slugs[0]);
      const e = ((await admin.agent.get("/api/admin/enrolments")).body as Enrolment[]).find((x) => x.user.id === m.user.id)!;
      expect(e.test).toEqual({ attempts: 1, best: 3, passed: true });
    }));

  it("allows a second attempt 7 days later with other problems, and no third", () =>
    sandbox(async ({ db, clock, signIn, bank }) => {
      await bank(7);
      const m = await signIn();
      const first = ((await m.start()).body as ProgrammeView).test!.attempts[0]!.problems.map((p) => p.slug);
      expect((await m.finish()).status).toBe(204);
      expect((await m.view()).test).toMatchObject({ state: "locked", opensOn: addDays(WEEK12, 7), attemptsLeft: 1 });
      clock.t = at(addDays(WEEK12, 6));
      expect((await m.start()).status).toBe(409);
      clock.t = at(addDays(WEEK12, 7));
      expect((await m.view()).test!.state).toBe("preparing"); // 3 unseen ones left
      await bank(1);
      const second = ((await m.start()).body as ProgrammeView).test!.attempts[1]!.problems.map((p) => p.slug);
      expect(second.filter((s) => first.includes(s))).toEqual([]);

      await db.query("UPDATE enrolments SET cancelled_at = now(), cancel_reason = 'x' WHERE user_id = $1", [m.user.id]);
      expect((await m.page(second[0]!)).status).toBe(404); // cancelling ends it
      await db.query("UPDATE enrolments SET cancelled_at = NULL, cancel_reason = NULL WHERE user_id = $1", [m.user.id]);

      clock.t = at(addDays(WEEK12, 30));
      await bank(8);
      expect((await m.view()).test).toMatchObject({ state: "failed", attemptsLeft: 0 });
      expect((await m.start()).status).toBe(409);
    }));
});
