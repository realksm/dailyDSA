// The admin review of the certification programme: who gets into the queue, what the reviewer sees, the
// decision and the name. Runs in a rolled-back transaction; no judge needed (verdicts are written directly).
import session from "express-session";
import type pg from "pg";
import request from "supertest";
import { afterAll, describe, expect, it } from "vitest";
import { createPool } from "@dailydsa/db";
import { PROGRAMME, type ProgrammeView, type ReviewDetail, type ReviewItem } from "@dailydsa/shared";
import { createApp } from "../src/app.js";
import { signSamples } from "../src/certificates.js";
import { loadConfig } from "../src/config.js";
import { addDays } from "../src/ist.js";
import { memoryMailer } from "../src/mailer.js";
import { createUser } from "../src/users.js";

const config = loadConfig({ NODE_ENV: "test", APP_URL: "https://dsa.example" });
const pool = createPool(config.databaseUrl);
const dbUp = await pool.query("SELECT 1 FROM certificates LIMIT 1").then(() => true, () => false);
afterAll(() => pool.end());

const START = "2030-01-07";
const DONE = addDays(START, 7 * PROGRAMME.weeks);
const at = (day: string, time = "12:00:00") => new Date(`${day}T${time}+05:30`);
const CODE = `def solve(n, a):
    best = 0
    left = 0
    seen = {}
    for right in range(n):
        seen[a[right]] = seen.get(a[right], 0) + 1
        while len(seen) > 2:
            seen[a[left]] -= 1
            if seen[a[left]] == 0:
                del seen[a[left]]
            left += 1
        best = max(best, right - left + 1)
    return best
`;
let seq = 0;

async function sandbox(fn: (h: Awaited<ReturnType<typeof harness>>) => Promise<void>) {
  const db = await pool.connect();
  try {
    await db.query("BEGIN");
    await db.query("UPDATE site_features SET enabled = true WHERE feature = 'certifications'");
    await db.query("UPDATE enrolments SET cancelled_at = now(), cancel_reason = 'test' WHERE cancelled_at IS NULL");
    await fn(await harness(db));
  } finally {
    await db.query("ROLLBACK");
    db.release();
  }
}

async function harness(db: pg.PoolClient) {
  const clock = { t: at(DONE) };
  const nested: Record<string, string> = { BEGIN: "SAVEPOINT s", COMMIT: "RELEASE SAVEPOINT s", ROLLBACK: "ROLLBACK TO SAVEPOINT s" };
  const query = (sql: string, args?: unknown[]) => db.query(nested[sql] ?? sql, args);
  const asPool = { query, connect: async () => ({ query, release: () => {} }) } as unknown as pg.Pool;
  const app = createApp({ config, pool: asPool, sessionStore: new session.MemoryStore(), mailer: memoryMailer(), now: () => clock.t });

  const problem = async (kind: "track" | "daily" | "test", pattern = "two-pointers") => {
    const slug = `zz-review-${Date.now()}-${++seq}`;
    const r = await db.query<{ id: number }>(
      `INSERT INTO problems (slug, title, kind, pool, pattern_slug, statement_md, time_limits, sample_count, test_count, tests_hash, validated_at)
       VALUES ($1, $1, $2, $3, $4, 'Do it.', '{"cpp":500,"java":500,"py":500}', 1, 2, 'x', now()) RETURNING id`, [slug, kind, kind === "daily" ? "weekday" : null, pattern]);
    return r.rows[0]!.id;
  };
  // Every week of the programme gets its own ladder, whatever the dev database has.
  await db.query("DELETE FROM track_problems");
  const ladder: number[] = [];
  for (const w of (await db.query<{ pattern_slug: string }>("SELECT pattern_slug FROM programme_weeks ORDER BY week")).rows) {
    const t = await db.query<{ id: number }>("INSERT INTO tracks (pattern_slug, title, lesson_md) VALUES ($1, 'x', 'x') ON CONFLICT (pattern_slug) DO UPDATE SET lesson_md = 'x' RETURNING id", [w.pattern_slug]);
    for (let i = 1; i <= PROGRAMME.ladderSize; i++) {
      ladder.push(await problem("track", w.pattern_slug));
      await db.query("INSERT INTO track_problems (track_id, position, problem_id) VALUES ($1, $2, $3)", [t.rows[0]!.id, i, ladder.at(-1)]);
    }
  }
  const dailies: number[] = [];
  for (let i = 0; i < PROGRAMME.practice; i++) dailies.push(await problem("daily"));
  const bank: number[] = [];
  for (let i = 0; i < 4; i++) bank.push(await problem("test"));

  const signIn = async (role: "solver" | "admin" | "setter" = "solver") => {
    const email = `r${Date.now()}-${++seq}@review.local`;
    const user = await createUser(db, { email, name: "Asha", password: "whatever123", role });
    const agent = request.agent(app);
    expect((await agent.post("/api/auth/login").send({ email, password: "whatever123" })).status).toBe(200);
    return { agent, user, review: async () => ((await agent.get("/api/programme")).body as ProgrammeView).review };
  };
  const submission = async (userId: number, problemId: number, o: { code?: string; verdict?: string; attempt?: number | null; when?: Date; lang?: string } = {}) =>
    Number((await db.query<{ id: string }>(
      `INSERT INTO submissions (user_id, problem_id, lang, code, kind, status, verdict, test_attempt_id, created_at) VALUES ($1, $2, $3, $4, 'submit', 'done', $5, $6, $7) RETURNING id`,
      [userId, problemId, o.lang ?? "py", o.code ?? "print(1)", o.verdict ?? "AC", o.attempt ?? null, o.when ?? at(START)])).rows[0]!.id);
  const enrol = async (userId: number) =>
    (await db.query<{ id: number }>("INSERT INTO enrolments (user_id, starts_on, amount_inr, paid_on, reference) VALUES ($1, $2, 1, $2, 'x') RETURNING id", [userId, START])).rows[0]!.id;
  /** An enrolled member with everything done: 55 problems over 11 weeks and a passed test. */
  const finished = async (role: "solver" | "admin" = "solver") => {
    const m = await signIn(role), enrolment = await enrol(m.user.id);
    for (const [i, id] of [...ladder, ...dailies].entries()) {
      await db.query("INSERT INTO user_problems (user_id, problem_id, first_attempt_at, solved_at, solutions_unlocked_at, solved_verdict_lang, submit_count) VALUES ($1, $2, $3, $3, $3, 'py', 1)",
        [m.user.id, id, at(addDays(START, 7 * (i % 11)))]);
    }
    const a = await db.query<{ id: number }>("INSERT INTO test_attempts (user_id, enrolment_id, started_at, ends_at) VALUES ($1, $2, $3, $4) RETURNING id",
      [m.user.id, enrolment, at(addDays(START, 78)), at(addDays(START, 78), "15:00:00")]);
    const attempt = a.rows[0]!.id;
    for (const [i, id] of bank.entries()) await db.query("INSERT INTO test_attempt_problems (attempt_id, position, problem_id) VALUES ($1, $2, $3)", [attempt, i + 1, id]);
    for (const id of bank.slice(0, 3)) await submission(m.user.id, id, { attempt });
    return { ...m, enrolment, attempt };
  };
  const admin = await signIn("admin");
  const queue = async () => (await admin.agent.get("/api/admin/reviews")).body as ReviewItem[];
  const detail = async (id: number) => (await admin.agent.get(`/api/admin/reviews/${id}`)).body as ReviewDetail;
  const decide = (id: number, reason?: string, who = admin) => who.agent.post(`/api/admin/reviews/${id}/decision`).send(reason === undefined ? { decision: "approved" } : { decision: "returned", reason });
  return { app, db, clock, problem, ladder, dailies, bank, signIn, submission, enrol, finished, admin, queue, detail, decide };
}
type H = Awaited<ReturnType<typeof harness>>;

describe.skipIf(!dbUp)("certificate review (needs db + migration 022)", () => {
  it("opens only when the problems, the weeks and the test are all done", () =>
    sandbox(async ({ db, clock, finished, queue, detail, decide, admin, ladder, dailies }) => {
      const m = await finished();
      expect(await m.review()).toEqual({ state: "waiting", name: null, reason: null, decidedAt: null, certificate: null });
      expect(await queue()).toEqual([expect.objectContaining({ enrolmentId: m.enrolment, state: "waiting", user: { id: m.user.id, name: "Asha", email: m.user.email } })]);

      const without = async (sql: string, args: unknown[]) => {
        await db.query("SAVEPOINT w");
        await db.query(sql, args);
        expect((await m.review())!.state).toBe("not_ready");
        expect(await queue()).toEqual([]);
        expect((await admin.agent.get(`/api/admin/reviews/${m.enrolment}`)).status).toBe(404);
        await db.query("ROLLBACK TO SAVEPOINT w");
      };
      await without("DELETE FROM user_problems WHERE user_id = $1 AND problem_id = $2", [m.user.id, ladder[0]]);
      await without("DELETE FROM user_problems WHERE user_id = $1 AND problem_id = $2", [m.user.id, dailies[0]]);
      // The solution was opened before solving.
      await without("UPDATE user_problems SET solutions_unlocked_at = solved_at - interval '1 minute' WHERE user_id = $1 AND problem_id = $2", [m.user.id, ladder[0]]);
      await without("UPDATE user_problems SET solved_at = $2, solutions_unlocked_at = $2 WHERE user_id = $1", [m.user.id, at(START)]);
      await without("UPDATE submissions SET verdict = 'WA' WHERE id = (SELECT max(id) FROM submissions WHERE test_attempt_id = $1)", [m.attempt]);
      await without("UPDATE test_attempts SET ends_at = $2 WHERE id = $1", [m.attempt, at(addDays(DONE, 1))]); // still running
      clock.t = at(addDays(DONE, -1));
      expect((await m.review())!.state).toBe("not_ready");
      clock.t = at(DONE);
      expect((await detail(m.enrolment)).state).toBe("waiting");

      await db.query("UPDATE enrolments SET cancelled_at = now(), cancel_reason = 'x' WHERE id = $1", [m.enrolment]);
      expect(await m.review()).toBeNull();
      expect(await queue()).toEqual([]);
      expect((await decide(m.enrolment, "x")).body.error.code).toBe("not_waiting");
    }));

  it("needs the member's name, and an approval stands", () =>
    sandbox(async ({ db, finished, queue, detail, decide, admin, ladder }: H) => {
      const m = await finished();
      expect((await decide(m.enrolment)).body.error.code).toBe("no_name");
      expect((await admin.agent.patch(`/api/admin/reviews/${m.enrolment}/name`).send({ name: "Asha Rao" })).status).toBe(409); // the member goes first
      const setName = (name: string) => m.agent.post("/api/programme/review/name").send({ name });
      for (const bad of ["", "A", "x".repeat(81), "<b>Asha</b>", "123 Asha", "आशा राव"]) expect((await setName(bad)).status).toBe(400);
      expect(((await setName("  Asha   R. O'Rao ")).body as ProgrammeView).review).toMatchObject({ state: "waiting", name: "Asha R. O'Rao" });
      expect((await setName("Someone Else")).status).toBe(409);
      expect((await admin.agent.patch(`/api/admin/reviews/${m.enrolment}/name`).send({ name: "Āśā Rao" })).status).toBe(204);

      expect((await decide(m.enrolment)).status).toBe(204);
      expect(await m.review()).toMatchObject({ state: "approved", name: "Āśā Rao", reason: null });
      expect((await decide(m.enrolment)).body.error.code).toBe("not_waiting");
      expect((await decide(m.enrolment, "changed my mind")).body.error.code).toBe("not_waiting");
      expect((await m.agent.post("/api/programme/review/again").send({})).status).toBe(409);
      await db.query("DELETE FROM user_problems WHERE user_id = $1 AND problem_id = $2", [m.user.id, ladder[0]]);
      expect((await queue())[0]!.state).toBe("approved");
      expect((await detail(m.enrolment)).decisions).toEqual([expect.objectContaining({ decision: "approved", by: { id: admin.user.id, name: "Asha" } })]);
    }));

  it("goes back with a reason until the member asks again", () =>
    sandbox(async ({ clock, finished, queue, detail, decide }) => {
      const m = await finished();
      expect((await decide(m.enrolment, "   ")).status).toBe(400);
      expect((await m.agent.post("/api/programme/review/again").send({})).status).toBe(409);
      expect((await decide(m.enrolment, "Explain Even Stacks.")).status).toBe(204);
      expect(await m.review()).toEqual({ state: "returned", name: null, reason: "Explain Even Stacks.", decidedAt: clock.t.toISOString(), certificate: null });
      expect((await decide(m.enrolment, "again")).body.error.code).toBe("not_waiting");
      clock.t = at(addDays(DONE, 2));
      expect(((await m.agent.post("/api/programme/review/again").send({})).body as ProgrammeView).review).toMatchObject({ state: "waiting", reason: null });
      expect((await queue())[0]!.state).toBe("waiting");
      expect((await detail(m.enrolment)).decisions).toEqual([
        { decision: "returned", reason: "Explain Even Stacks.", at: at(DONE).toISOString(), by: expect.anything(), askedAgainAt: clock.t.toISOString() }]);
      expect((await decide(m.enrolment, "Still unclear.")).status).toBe(204);
      expect(await m.review()).toMatchObject({ state: "returned", reason: "Still unclear." });
    }));

  it("is for admins, and nobody reviews their own work", () =>
    sandbox(async ({ finished, signIn, decide, admin }) => {
      const m = await finished("admin");
      expect((await m.agent.post("/api/programme/review/name").send({ name: "Asha Rao" })).status).toBe(200);
      expect((await decide(m.enrolment, undefined, m)).body.error.code).toBe("self");
      expect((await decide(m.enrolment, "bad", m)).body.error.code).toBe("self");
      const setter = await signIn("setter");
      for (const who of [setter, await signIn()]) {
        expect((await who.agent.get("/api/admin/reviews")).status).toBe(403);
        expect((await who.agent.get(`/api/admin/reviews/${m.enrolment}`)).status).toBe(403);
        expect((await decide(m.enrolment, undefined, who)).status).toBe(403);
        expect((await who.agent.patch(`/api/admin/reviews/${m.enrolment}/name`).send({ name: "Asha" })).status).toBe(403);
        expect((await who.agent.post("/api/programme/review/name").send({ name: "Asha" })).status).toBe(409); // not enrolled
      }
      expect((await admin.agent.get("/api/admin/reviews/999999999")).status).toBe(404);
      expect((await decide(m.enrolment)).status).toBe(204);
    }));

  it("makes a certificate anyone can check, until it is revoked", () =>
    sandbox(async ({ app, db, finished, detail, decide, admin }) => {
      const m = await finished();
      await m.agent.post("/api/programme/review/name").send({ name: "Āśā Nguyễn" });
      expect((await decide(m.enrolment)).status).toBe(204);
      const { certificate } = (await m.review())!;
      expect(certificate).toEqual({ id: expect.stringMatching(/^DSA(-[2-9A-Z]{5}){4}$/), sample: true, revoked: null });
      const id = certificate!.id;
      await db.query("UPDATE site_features SET enabled = false WHERE feature = 'certifications'"); // issued ones can still be checked
      const page = () => request(app).get(`/api/certificates/${id}`), pdf = () => request(app).get(`/api/certificates/${id}/pdf`).buffer(true);

      const r = await page();
      expect(r.headers["x-robots-tag"]).toContain("noindex");
      expect(r.body).toEqual({ id, name: "Āśā Nguyễn", startedOn: START, completedOn: DONE, status: "sample", issuer: "dailyDSA", signer: { name: "Sample Signatory", title: "Programme Director" } });
      expect((await request(app).get(`/api/certificates/${id.toLowerCase()}`)).status).toBe(200);
      expect((await request(app).get("/api/certificates/DSA-NOPE")).status).toBe(404);
      const file = await pdf();
      expect(file.headers["content-type"]).toBe("application/pdf");
      const qr = await request(app).get(`/api/certificates/${id}/qr.svg`).buffer(true);
      expect(qr.headers["content-type"]).toContain("image/svg+xml");
      expect(String(qr.body?.length ? qr.body : qr.text)).toContain("<svg");
      expect((file.body as Buffer).subarray(0, 5).toString()).toBe("%PDF-");

      // A business and a signer are configured: samples become real once, then stay as they are.
      const real = loadConfig({ NODE_ENV: "test", CERT_BUSINESS_NAME: "Acme LLP", CERT_SIGNER_NAME: "R. Rao", CERT_SIGNER_TITLE: "Partner" }).issuer;
      expect(await signSamples(db, config.issuer)).toBe(0);
      expect(await signSamples(db, real)).toBeGreaterThan(0);
      await signSamples(db, { ...real, business: "Other" });
      expect((await page()).body).toMatchObject({ status: "valid", issuer: "Acme LLP", signer: { name: "R. Rao", title: "Partner" } });

      const cancel = () => admin.agent.post(`/api/admin/enrolments/${m.enrolment}/cancel`).send({ reason: "x" });
      const revoke = (reason: string, who = admin) => who.agent.post(`/api/admin/reviews/${m.enrolment}/revoke`).send({ reason });
      expect((await cancel()).body.error.code).toBe("has_certificate");
      expect((await revoke("x", m as unknown as typeof admin)).status).toBe(403);
      expect((await revoke(" ")).status).toBe(400);
      expect((await revoke("Copied work.")).status).toBe(204);
      expect((await revoke("Again")).status).toBe(409);
      expect((await page()).body.status).toBe("revoked");
      expect(JSON.stringify((await page()).body)).not.toContain("Copied");
      expect((await pdf()).status).toBe(410);
      expect((await detail(m.enrolment)).certificate).toMatchObject({ id, revoked: { reason: "Copied work." } });
      expect((await cancel()).status).toBe(200);
      expect((await page()).body.status).toBe("revoked");
    }));

  it("shows the help, the test code and the weeks", () =>
    sandbox(async ({ db, problem, finished, detail, submission, ladder, dailies, bank }) => {
      const m = await finished();
      const set = (sql: string, id: number) => db.query(`UPDATE user_problems SET ${sql} WHERE user_id = $1 AND problem_id = $2`, [m.user.id, id]);
      await set("hints_used = 2, first_hint_at = solved_at - interval '1 hour', first_ai_help_at = solved_at - interval '1 hour'", ladder[0]!);
      await set("hints_used = 1, first_hint_at = solved_at + interval '1 hour', first_ai_help_at = solved_at + interval '1 hour'", ladder[1]!); // afterwards: not help
      await submission(m.user.id, bank[3]!, { attempt: m.attempt, verdict: "WA", code: "first" });
      await submission(m.user.id, bank[3]!, { attempt: m.attempt, verdict: "TLE", code: "last" });
      await submission(m.user.id, bank[0]!, { attempt: m.attempt, verdict: "WA", code: "after the accepted one" });
      // Solved before the start: it isn't listed, a later one takes its place.
      await db.query("UPDATE user_problems SET solved_at = $2, solutions_unlocked_at = $2 WHERE user_id = $1 AND problem_id = $3", [m.user.id, at(addDays(START, -3)), dailies[0]]);
      await db.query("INSERT INTO user_problems (user_id, problem_id, solved_at, solved_verdict_lang) VALUES ($1, $2, $3, 'cpp')", [m.user.id, await problem("daily"), at(START)]);

      const d = await detail(m.enrolment);
      expect(d.progress).toEqual({ ladder: 40, practice: 15, activeWeeks: 11 });
      expect(d.solves).toHaveLength(55);
      const slug = async (id: number) => (await db.query("SELECT slug FROM problems WHERE id = $1", [id])).rows[0].slug;
      const [a, b, early] = [await slug(ladder[0]!), await slug(ladder[1]!), await slug(dailies[0]!)];
      expect(d.solves.find((s) => s.slug === early)).toBeUndefined();
      expect(d.solves.find((s) => s.slug === a)).toMatchObject({ kind: "track", hints: 2, ai: true, submits: 1, lang: "py" });
      expect(d.solves.find((s) => s.slug === b)).toMatchObject({ hints: 0, ai: false });
      expect(d.weeks).toHaveLength(13);
      expect(d.weeks.reduce((x, y) => x + y)).toBe(55);
      expect(d.weeks.slice(11)).toEqual([0, 0]);
      expect(d.tests).toHaveLength(1);
      expect(d.tests[0]).toMatchObject({ solved: 3, passed: true });
      expect(d.tests[0]!.problems.map((p) => [p.submits, p.solved, p.code?.code])).toEqual([[2, true, "print(1)"], [1, true, "print(1)"], [1, true, "print(1)"], [2, false, "last"]]);
      expect(JSON.stringify(d)).not.toContain("problemId");
    }));

  it("finds close copies of other members' accepted code", () =>
    sandbox(async ({ finished, detail, signIn, submission, ladder, bank }) => {
      const m = await finished(), friend = await signIn(), other = await signIn();
      const renamed = CODE.replaceAll("best", "answer").replaceAll("seen", "counts").replaceAll("left", "lo").replaceAll("right", "hi");
      await submission(m.user.id, ladder[0]!, { code: "import sys\nprint(sum(map(int, sys.stdin.read().split()[1:])))", when: at(addDays(START, 2)) });
      const mine = await submission(m.user.id, ladder[0]!, { code: CODE });
      await submission(friend.user.id, ladder[0]!, { code: CODE, verdict: "WA" }); // not accepted
      const copy = await submission(friend.user.id, ladder[0]!, { code: renamed });
      const test = await submission(m.user.id, bank[0]!, { code: CODE, attempt: m.attempt });
      const same = await submission(other.user.id, bank[0]!, { code: `${CODE}\n# the end` });
      await submission(other.user.id, ladder[1]!, { code: CODE }); // the member has nothing here
      await submission(m.user.id, ladder[2]!, { code: CODE });
      await submission(m.user.id, ladder[2]!, { code: renamed }); // their own code again
      await submission(friend.user.id, ladder[2]!, { code: CODE, lang: "cpp" });

      const d = await detail(m.enrolment);
      expect(d.copies.map((c) => [c.score, c.identical, c.mine.submissionId, c.other.submissionId, c.other.user.id])).toEqual([
        [100, true, test, same, other.user.id], [100, false, mine, copy, friend.user.id]]);
      expect(d.moreCopies).toBe(0);

      for (let i = 0; i < 4; i++) await submission((await signIn()).user.id, ladder[0]!, { code: CODE });
      const more = await detail(m.enrolment);
      expect(more.copies).toHaveLength(4); // 3 on the first problem, 1 on the test
      expect(more.moreCopies).toBe(2);
    }));
});
