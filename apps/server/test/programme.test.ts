// The members' Certifications tab: the switch, the free week, weeks at the member's own pace, progress and
// referral links. Runs in a rolled-back transaction with the real schedule hidden and its own ladders.
import session from "express-session";
import type pg from "pg";
import request from "supertest";
import { afterAll, describe, expect, it } from "vitest";
import { createPool } from "@dailydsa/db";
import type { Enrolment, InviteCode, ProgrammeView, Role } from "@dailydsa/shared";
import { createApp } from "../src/app.js";
import { loadConfig } from "../src/config.js";
import { addDays } from "../src/ist.js";
import { memoryMailer } from "../src/mailer.js";
import { createUser } from "../src/users.js";

const config = loadConfig({ NODE_ENV: "test", PROGRAMME_CONTACT: "Write to us" });
const pool = createPool(config.databaseUrl);
const dbUp = await pool.query("SELECT 1 FROM programme_weeks LIMIT 1").then(() => true, () => false);
afterAll(() => pool.end());

const MON = "2030-01-07";
const at = (day: string) => new Date(`${day}T12:00:00+05:30`);
let seq = 0;

async function sandbox(fn: (h: Awaited<ReturnType<typeof harness>>) => Promise<void>) {
  const db = await pool.connect();
  try {
    await db.query("BEGIN");
    await db.query("DELETE FROM daily_schedule");
    await db.query("DELETE FROM track_weeks");
    await db.query("DELETE FROM track_problems");
    await db.query("UPDATE site_features SET enabled = true WHERE feature = 'certifications'");
    await fn(await harness(db));
  } finally {
    await db.query("ROLLBACK");
    db.release();
  }
}

async function harness(db: pg.PoolClient) {
  const clock = { t: at(MON) };
  // Signup opens its own transaction: inside this one, that is a savepoint.
  const nested: Record<string, string> = { BEGIN: "SAVEPOINT s", COMMIT: "RELEASE SAVEPOINT s", ROLLBACK: "ROLLBACK TO SAVEPOINT s" };
  const query = (sql: string, args?: unknown[]) => db.query(nested[sql] ?? sql, args);
  const asPool = { query, connect: async () => ({ query, release: () => {} }) } as unknown as pg.Pool;
  const app = createApp({ config, pool: asPool, sessionStore: new session.MemoryStore(), mailer: memoryMailer(), now: () => clock.t });
  const problem = async (kind: "daily" | "track", pattern: string) => {
    const slug = `zz-prog-${Date.now()}-${++seq}`;
    const r = await db.query<{ id: number }>(
      `INSERT INTO problems (slug, title, kind, pool, pattern_slug, statement_md, time_limits, test_count, tests_hash, validated_at, active)
       VALUES ($1, $1, $2, $3, $4, '', '{}', 1, 'x', now(), true) RETURNING id`,
      [slug, kind, kind === "track" ? null : "weekday", pattern],
    );
    return { id: r.rows[0]!.id, slug };
  };
  const ladder = async (pattern: string, size = 5) => {
    const t = await db.query<{ id: number }>("INSERT INTO tracks (pattern_slug, title) VALUES ($1, $1) ON CONFLICT (pattern_slug) DO UPDATE SET title = tracks.title RETURNING id", [pattern]);
    const out = [];
    for (let i = 1; i <= size; i++) {
      const p = await problem("track", pattern);
      await db.query("INSERT INTO track_problems (track_id, position, problem_id) VALUES ($1, $2, $3)", [t.rows[0]!.id, i, p.id]);
      out.push(p);
    }
    return out;
  };
  const signIn = async (role: Role = "solver") => {
    const email = `p${Date.now()}-${++seq}@prog-test.local`;
    const user = await createUser(db, { email, name: `${role} ${seq}`, password: "whatever123", role });
    const agent = request.agent(app);
    expect((await agent.post("/api/auth/login").send({ email, password: "whatever123" })).status).toBe(200);
    return {
      agent, user, email,
      view: async () => (await agent.get("/api/programme")).body as ProgrammeView,
      hint: async (slug: string) => (await agent.post(`/api/problems/${slug}/hints`).send({ level: 1 })).status, // 404 while the problem is closed
      track: async (pattern: string) => (await agent.get(`/api/tracks/${pattern}`)).status,
    };
  };
  const solve = (userId: number, problemId: number, day: string, unlockedDay: string | null = null) =>
    db.query("INSERT INTO user_problems (user_id, problem_id, first_attempt_at, solved_at, solutions_unlocked_at, submit_count) VALUES ($1, $2, $3, $3, $4, 1)", [
      userId, problemId, at(day), unlockedDay && at(unlockedDay),
    ]);
  return { db, clock, app, problem, ladder, signIn, solve };
}

const enrolBody = (email: string, startsOn: string, over = {}) => ({ email, startsOn, amountInr: 2999, taxInr: 457, paidOn: MON, reference: "x", ...over });

describe.skipIf(!dbUp)("certification programme (needs db + migration 018)", () => {
  it("is hidden while switched off, and needs an account", () =>
    sandbox(async ({ db, app, ladder, signIn }) => {
      const [first] = await ladder("two-pointers");
      const m = await signIn();
      expect((await m.agent.get("/api/features")).body).toEqual({ certifications: true });
      expect((await request(app).get("/api/programme")).status).toBe(401);
      expect((await m.agent.get("/api/programme")).status).toBe(200);
      expect(await m.track("two-pointers")).toBe(200);

      await db.query("UPDATE site_features SET enabled = false WHERE feature = 'certifications'");
      expect((await m.agent.get("/api/features")).body).toEqual({ certifications: false });
      expect((await m.agent.get("/api/programme")).status).toBe(404);
      expect((await m.agent.post("/api/programme/referral").send({ code: "ABCDEFGH" })).status).toBe(404);
      expect(await m.track("two-pointers")).toBe(404);
      expect(await m.hint(first!.slug)).toBe(404);
    }));

  it("opens week 1 to everyone and the other weeks to enrolled members, 7 days apart", () =>
    sandbox(async ({ db, clock, ladder, signIn }) => {
      const one = await ladder("two-pointers");
      const two = await ladder("sliding-window");
      await ladder("prefix-sums", 4); // unfinished
      const admin = await signIn("admin");
      const free = await signIn();
      const paid = await signIn();
      const e = (await admin.agent.post("/api/admin/enrolments").send(enrolBody(paid.email, MON))).body as Enrolment;

      expect(await free.track("two-pointers")).toBe(200);
      expect(await free.hint(one[4]!.slug)).not.toBe(404); // the whole ladder at once
      expect((await free.view()).weeks.map((w) => w.open)).toEqual([true, ...Array(7).fill(false)]);
      expect((await free.agent.get("/api/tracks")).body.tracks).toEqual([]); // the library keeps to the site's schedule

      clock.t = at(addDays(MON, 6));
      expect(await paid.track("sliding-window")).toBe(404);
      expect((await paid.view()).weeks[1]).toMatchObject({ open: false, ready: true, opensOn: addDays(MON, 7) });
      clock.t = at(addDays(MON, 7));
      expect(await paid.track("sliding-window")).toBe(200);
      expect(await paid.hint(two[4]!.slug)).not.toBe(404);
      expect(await free.track("sliding-window")).toBe(404);
      expect(await free.hint(two[0]!.slug)).toBe(404);

      clock.t = at(addDays(MON, 14));
      expect((await paid.view()).weeks[2]).toMatchObject({ open: false, ready: false });

      // Paid weeks survive the switch, but not a cancelled enrolment.
      await db.query("UPDATE site_features SET enabled = false WHERE feature = 'certifications'");
      expect(await paid.track("sliding-window")).toBe(200);
      await admin.agent.post(`/api/admin/enrolments/${e.id}/cancel`).send({ reason: "Asked to stop" });
      expect(await paid.track("sliding-window")).toBe(404);
    }));

  it("counts honest solves: the free week too, practice and active weeks from the start day", () =>
    sandbox(async ({ clock, problem, ladder, signIn, solve }) => {
      const one = await ladder("two-pointers");
      const dailies: { id: number }[] = [];
      for (let i = 0; i < 4; i++) dailies.push(await problem("daily", "prefix-sums"));
      const admin = await signIn("admin");
      const m = await signIn();
      const start = addDays(MON, 7);
      expect((await m.view()).enrolment).toBeNull();
      await admin.agent.post("/api/admin/enrolments").send(enrolBody(m.email, start));

      await solve(m.user.id, one[0]!.id, MON); // in the free week
      await solve(m.user.id, one[1]!.id, addDays(start, 1), start); // opened the solution first
      await solve(m.user.id, dailies[0]!.id, MON); // before the start
      await solve(m.user.id, dailies[1]!.id, addDays(start, 1));
      await solve(m.user.id, dailies[2]!.id, addDays(start, 6));
      await solve(m.user.id, dailies[3]!.id, addDays(start, 7));
      clock.t = at(addDays(start, 8));
      const v = await m.view();
      expect(v.progress).toEqual({ ladder: 1, practice: 3, activeWeeks: 2 });
      expect(v.enrolment).toEqual({ startsOn: start, endsOn: addDays(start, 84) });
      expect(v).toMatchObject({ price: { list: 4999, now: 2999 }, contact: "Write to us" });
    }));

  it("counts a problem whose solution was opened once it is solved again 7 days later", () =>
    sandbox(async ({ db, problem, ladder, signIn, solve }) => {
      const one = await ladder("two-pointers"), daily = await problem("daily", "prefix-sums");
      const admin = await signIn("admin"), m = await signIn();
      await admin.agent.post("/api/admin/enrolments").send(enrolBody(m.email, MON));
      const submit = (problemId: number, day: string, verdict = "AC", kind = "submit") =>
        db.query("INSERT INTO submissions (user_id, problem_id, lang, code, kind, status, verdict, created_at) VALUES ($1, $2, 'cpp', 'x', $3, 'done', $4, $5)", [m.user.id, problemId, kind, verdict, at(day)]);
      const now = async () => { const v = await m.view(); return { ladder: v.progress.ladder, practice: v.progress.practice, solved: v.weeks[0]!.solved, again: v.weeks[0]!.again }; };
      const opened = addDays(MON, 1), again = { slug: one[0]!.slug, title: one[0]!.slug, from: addDays(MON, 8) };

      await solve(m.user.id, one[0]!.id, addDays(MON, 2), opened);
      await solve(m.user.id, daily.id, addDays(MON, 2), opened);
      await submit(one[0]!.id, addDays(MON, 2));
      expect(await now()).toEqual({ ladder: 0, practice: 0, solved: 0, again: [again] });
      await submit(one[0]!.id, addDays(MON, 7)); // a day early
      await submit(one[0]!.id, addDays(MON, 8), "WA");
      await submit(one[0]!.id, addDays(MON, 8), "AC", "run");
      expect((await now()).again).toEqual([again]);
      await submit(one[0]!.id, addDays(MON, 8));
      expect(await now()).toEqual({ ladder: 1, practice: 0, solved: 1, again: [] });
      await submit(daily.id, addDays(MON, 9));
      expect((await now()).practice).toBe(1);

      // Opened but never solved before: the first solve counts too, when it comes late enough.
      await db.query("INSERT INTO user_problems (user_id, problem_id, first_attempt_at, solutions_unlocked_at) VALUES ($1, $2, $3, $3)", [m.user.id, one[1]!.id, at(opened)]);
      expect((await now()).again).toEqual([{ slug: one[1]!.slug, title: one[1]!.slug, from: addDays(MON, 8) }]);
    }));

  it("credits the first referral link opened, unless the admin names someone", () =>
    sandbox(async ({ signIn }) => {
      const admin = await signIn("admin");
      const [a, b, buyer, buyer2] = [await signIn(), await signIn(), await signIn(), await signIn()];
      const codeA = (await a.view()).referral.code;
      const codeB = (await b.view()).referral.code;
      expect(codeA).not.toBe(codeB);
      expect((await a.view()).referral.code).toBe(codeA); // stays the same
      const claim = (m: typeof a, code: string) => m.agent.post("/api/programme/referral").send({ code });

      expect((await claim(buyer, "unknown1")).status).toBe(204);
      expect((await claim(a, codeA)).status).toBe(204); // own link: nothing happens
      await claim(buyer, codeA);
      await claim(buyer, codeB);
      const e = (await admin.agent.post("/api/admin/enrolments").send(enrolBody(buyer.email, MON))).body as Enrolment;
      expect(e.referral).toMatchObject({ by: { id: a.user.id }, amountInr: 508 });
      const rewards = (await a.view()).referral.rewards;
      expect(rewards).toEqual([{ id: e.id, enrolledOn: MON, amountInr: 508, state: "due" }]); // and not the buyer's name
      expect((await b.view()).referral.rewards).toEqual([]);

      await claim(buyer2, codeA);
      const e2 = (await admin.agent.post("/api/admin/enrolments").send(enrolBody(buyer2.email, MON, { referredBy: b.email }))).body as Enrolment;
      expect(e2.referral!.by.id).toBe(b.user.id);
      const own = (await admin.agent.post("/api/admin/enrolments").send(enrolBody(a.email, MON))).body as Enrolment;
      expect(own.referral).toBeNull();
    }));

  it("lets a friend sign up with the referral code, counts them and credits the referrer", () =>
    sandbox(async ({ db, app, signIn }) => {
      const admin = await signIn("admin");
      const a = await signIn();
      const { code, joined } = (await a.view()).referral;
      expect(code).toMatch(/^DSA-/);
      expect(joined).toBe(0);
      const email = `f${Date.now()}@prog-test.local`;
      const friend = request.agent(app);
      const made = await friend.post("/api/auth/signup").send({ email, name: "Friend", password: "whatever123", inviteCode: code });
      expect(made.body).toMatchObject({ email, role: "solver" });
      expect((await a.view()).referral.joined).toBe(1);
      const list = (await admin.agent.get("/api/admin/invites")).body as InviteCode[];
      expect(list.find((c) => c.code === code)).toMatchObject({ uses: 1, maxUses: 50, referral: true, createdBy: { id: a.user.id } });
      const e = (await admin.agent.post("/api/admin/enrolments").send(enrolBody(email, MON))).body as Enrolment;
      expect(e.referral!.by.id).toBe(a.user.id);

      await admin.agent.patch(`/api/admin/invites/${code}`).send({ disabled: true });
      expect((await request(app).post("/api/auth/signup").send({ email: "x" + email, name: "Late", password: "whatever123", inviteCode: code })).body.error.code).toBe("invalid_invite");
      expect((await db.query("SELECT 1 FROM users WHERE email = $1", ["x" + email])).rowCount).toBe(0);
    }));
});
