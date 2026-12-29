// The final test of the certification programme (PLAN §16.3): 4 unseen problems in 3 hours, 3 to pass, two
// attempts. The server's clock decides everything. A submission belongs to an attempt because it was sent
// while that attempt ran (submissions.test_attempt_id), so a slow judge never costs anyone a problem.
import type { RequestHandler } from "express";
import type pg from "pg";
import { FINAL_TEST, type TestAttempt, type TestProblem, type TestView } from "@dailydsa/shared";
import { HttpError } from "./errors.js";
import { addDays, istDate } from "./ist.js";

type Db = pg.Pool | pg.PoolClient;

/** SQL: attempt `a` (joined to its enrolment `en`) is running at `now`. Cancelling the enrolment ends it. */
const runs = (now: string) => `a.finished_at IS NULL AND a.started_at <= ${now}::timestamptz AND ${now}::timestamptz < a.ends_at AND en.cancelled_at IS NULL`;
const ATTEMPTS = "test_attempts a JOIN enrolments en ON en.id = a.enrolment_id";

/** SQL: the running attempt of `user` that has problem `p`, or null. */
export const runningAttemptFor = (user: string, now: string) =>
  `(SELECT a.id FROM ${ATTEMPTS} JOIN test_attempt_problems ap ON ap.attempt_id = a.id
     WHERE ap.problem_id = p.id AND a.user_id = ${user}::int AND ${runs(now)} LIMIT 1)`;
export const inRunningTest = (user: string, now: string) => `(${runningAttemptFor(user, now)} IS NOT NULL)`;

interface AttemptRow {
  id: number;
  started_at: Date;
  ends_at: Date;
  finished_at: Date | null;
  judging: boolean;
  problems: TestProblem[];
}

/** The member's attempts in their current enrolment, and what they can do next. `startsOn` null: just the attempts. */
export async function finalTest(db: Db, o: { userId: number; startsOn: string | null; today: string; now: Date }): Promise<TestView> {
  const r = await db.query<AttemptRow>(
    `SELECT a.id, a.started_at, a.ends_at, a.finished_at,
            EXISTS (SELECT 1 FROM submissions s WHERE s.test_attempt_id = a.id AND s.kind = 'submit' AND s.status <> 'done') AS judging,
            (SELECT jsonb_agg(jsonb_build_object('slug', p.slug, 'title', p.title, 'solved', s.solved, 'submits', s.submits) ORDER BY ap.position)
               FROM test_attempt_problems ap JOIN problems p ON p.id = ap.problem_id
               CROSS JOIN LATERAL (SELECT count(*)::int AS submits, coalesce(bool_or(verdict = 'AC'), false) AS solved
                                     FROM submissions WHERE test_attempt_id = a.id AND problem_id = p.id AND kind = 'submit') s
              WHERE ap.attempt_id = a.id) AS problems
       FROM ${ATTEMPTS}
      WHERE a.user_id = $1 AND en.cancelled_at IS NULL
      ORDER BY a.started_at, a.id`,
    [o.userId],
  );
  const attempts = r.rows.map((x): TestAttempt => {
    const running = !x.finished_at && o.now < x.ends_at;
    const solved = x.problems.filter((p) => p.solved).length;
    return {
      id: x.id, startedAt: x.started_at.toISOString(), endsAt: (x.finished_at ?? x.ends_at).toISOString(), running,
      judging: !running && x.judging, problems: x.problems, solved, passed: solved >= FINAL_TEST.toPass,
    };
  });
  const last = attempts.at(-1);
  const attemptsLeft = Math.max(0, FINAL_TEST.attempts - attempts.length);
  const view = (state: TestView["state"], opensOn: string | null = null): TestView => ({
    state, opensOn, attemptsLeft, attempts, leftMs: state === "running" ? Date.parse(last!.endsAt) - o.now.getTime() : null,
  });

  if (last?.running) return view("running");
  if (attempts.some((a) => a.passed)) return view("passed");
  if (attemptsLeft === 0) return view("failed");
  let opensOn = o.startsOn ? addDays(o.startsOn, 7 * (FINAL_TEST.week - 1)) : o.today;
  if (last) {
    const again = addDays(istDate(new Date(last.startedAt)), FINAL_TEST.gapDays);
    if (again > opensOn) opensOn = again;
  }
  if (o.today < opensOn) return view("locked", opensOn);
  const bank = await db.query<{ n: number }>(`SELECT count(*)::int AS n FROM problems p WHERE ${unseen("$1")}`, [o.userId]);
  return view(bank.rows[0]!.n >= FINAL_TEST.problems ? "ready" : "preparing");
}

/** SQL: test problem `p` can go into a new attempt of `user`: in use, and in none of their attempts so far. */
const unseen = (user: string) => `p.kind = 'test' AND p.active AND NOT EXISTS (
  SELECT 1 FROM test_attempt_problems ap JOIN test_attempts a ON a.id = ap.attempt_id WHERE ap.problem_id = p.id AND a.user_id = ${user}::int)`;

/** Starts an attempt with random unseen problems, from different patterns as far as possible. False: not allowed now. */
export async function startTest(pool: pg.Pool, o: { userId: number; today: string; now: Date }): Promise<boolean> {
  const db = await pool.connect();
  try {
    await db.query("BEGIN");
    // The lock makes a double click wait here, and then find the attempt running.
    const e = await db.query<{ id: number; starts_on: string }>("SELECT id, starts_on FROM enrolments WHERE user_id = $1 AND cancelled_at IS NULL FOR UPDATE", [o.userId]);
    const enrolment = e.rows[0];
    if (!enrolment || (await finalTest(db, { ...o, startsOn: enrolment.starts_on })).state !== "ready") {
      await db.query("ROLLBACK");
      return false;
    }
    const a = await db.query<{ id: number }>(
      "INSERT INTO test_attempts (user_id, enrolment_id, started_at, ends_at) VALUES ($1, $2, $3, $4) RETURNING id",
      [o.userId, enrolment.id, o.now, new Date(o.now.getTime() + FINAL_TEST.hours * 3_600_000)],
    );
    await db.query(
      `INSERT INTO test_attempt_problems (attempt_id, position, problem_id)
       SELECT $2, row_number() OVER (ORDER BY random()), id FROM (
         SELECT id FROM (SELECT p.id, row_number() OVER (PARTITION BY p.pattern_slug ORDER BY random()) AS nth FROM problems p WHERE ${unseen("$1")}) x
          ORDER BY nth, random() LIMIT $3) picked`,
      [o.userId, a.rows[0]!.id, FINAL_TEST.problems],
    );
    await db.query("COMMIT");
    return true;
  } catch (e) {
    await db.query("ROLLBACK");
    throw e;
  } finally {
    db.release();
  }
}

export async function finishTest(db: Db, userId: number, now: Date): Promise<void> {
  await db.query("UPDATE test_attempts SET finished_at = $2 WHERE user_id = $1 AND finished_at IS NULL AND started_at <= $2 AND $2 < ends_at", [userId, now]);
}

/** Hints, solutions, the coach and the explainer, on any problem. */
const HELP = /^\/(problems\/[^/]+\/(hints|unlock-solutions|solutions|coach)|submissions\/[^/]+\/explain)\/?$/i; // Express ignores case too

/** Closes every kind of help, on the whole site, while the member's final test runs. */
export const testLockdown = (pool: pg.Pool, now: () => Date): RequestHandler => async (req, _res, next) => {
  const user = req.user;
  if (user && HELP.test(req.path)) {
    const r = await pool.query(`SELECT 1 FROM ${ATTEMPTS} WHERE a.user_id = $1 AND ${runs("$2")} LIMIT 1`, [user.id, now()]);
    if (r.rowCount) throw new HttpError(403, "test_running", "Hints, solutions and AI help are off while your final test is running.");
  }
  next();
};
