// Admin review of the certification programme (PLAN §16.3): who is waiting for one, what the reviewer
// sees, and the decision. Being in the queue is worked out from the member's work, never stored.
import type pg from "pg";
import {
  editorTemplate, FINAL_TEST, PROGRAMME, REVIEW_ALIKE, REVIEW_COPIES,
  type InputSpec, type Lang, type ReviewCode, type ReviewCopy, type ReviewDetail, type ReviewItem, type ReviewSolve, type ReviewStatus, type Verdict,
} from "@dailydsa/shared";
import { issueCertificate } from "./certificates.js";
import type { Config } from "./config.js";
import { addDays, istDate } from "./ist.js";
import { COUNTED_AT, OWN_SOLVE, programmeProgress, SOLVED_AGAIN, SOLVED_DAY } from "./programme.js";
import { compare, fingerprint } from "./similarity.js";

type Db = pg.Pool | pg.PoolClient;

interface Who {
  enrolmentId: number;
  userId: number;
  startsOn: string;
  now: Date;
}

const endsOn = (startsOn: string) => addDays(startsOn, 7 * PROGRAMME.weeks);

/** Requirements 1–3. A test counts once it is over. */
async function requirementsMet(db: Db, o: Who): Promise<boolean> {
  if (istDate(o.now) < endsOn(o.startsOn)) return false;
  const t = await db.query(
    `SELECT 1 FROM test_attempts a WHERE a.enrolment_id = $1 AND (a.finished_at IS NOT NULL OR a.ends_at <= $2)
        AND (SELECT count(DISTINCT s.problem_id) FROM submissions s WHERE s.test_attempt_id = a.id AND s.kind = 'submit' AND s.verdict = 'AC') >= $3`,
    [o.enrolmentId, o.now, FINAL_TEST.toPass],
  );
  if (!t.rowCount) return false;
  const p = await programmeProgress(db, o.userId, o.startsOn);
  return p.ladder >= PROGRAMME.ladder && p.practice >= PROGRAMME.practice && p.activeWeeks >= PROGRAMME.activeWeeks;
}

export async function reviewStatus(db: Db, o: Who): Promise<ReviewStatus> {
  const r = await db.query<{ name: string | null; decision: "approved" | "returned" | null; reason: string | null; decided_at: Date | null; asked_again_at: Date | null; cert_id: string | null; sample: boolean; revoked_at: Date | null; revoke_reason: string }>(
    `SELECT e.certificate_name AS name, v.decision, v.reason, v.decided_at, v.asked_again_at, c.id AS cert_id, c.issuer IS NULL AS sample, c.revoked_at, c.revoke_reason
       FROM enrolments e LEFT JOIN certificates c ON c.enrolment_id = e.id LEFT JOIN LATERAL (SELECT * FROM certificate_reviews WHERE enrolment_id = e.id ORDER BY id DESC LIMIT 1) v ON true
      WHERE e.id = $1`,
    [o.enrolmentId],
  );
  const v = r.rows[0]!;
  const certificate = v.cert_id === null ? null : { id: v.cert_id, sample: v.sample, revoked: v.revoked_at ? { at: v.revoked_at.toISOString(), reason: v.revoke_reason } : null };
  // An approval stands, whatever changes in the tracks later.
  if (v.decision && !v.asked_again_at) return { state: v.decision, name: v.name, reason: v.reason, decidedAt: v.decided_at!.toISOString(), certificate };
  return { state: (await requirementsMet(db, o)) ? "waiting" : "not_ready", name: v.name, reason: null, decidedAt: null, certificate };
}

const ORDER = { waiting: 0, returned: 1, approved: 2, not_ready: 3 };

/** Running enrolments with a review waiting or decided. */
export async function reviews(db: Db, now: Date, id?: number): Promise<ReviewItem[]> {
  const r = await db.query<{ id: number; user_id: number; name: string; email: string; starts_on: string }>(
    `SELECT e.id, e.user_id, u.name, u.email::text AS email, e.starts_on FROM enrolments e JOIN users u ON u.id = e.user_id
      WHERE e.cancelled_at IS NULL AND ($1::int IS NULL OR e.id = $1) AND e.starts_on <= $2::date ORDER BY e.starts_on, e.id`,
    [id ?? null, addDays(istDate(now), -7 * PROGRAMME.weeks)],
  );
  const items: ReviewItem[] = [];
  for (const e of r.rows) {
    const status = await reviewStatus(db, { enrolmentId: e.id, userId: e.user_id, startsOn: e.starts_on, now });
    if (status.state !== "not_ready") items.push({ enrolmentId: e.id, user: { id: e.user_id, name: e.name, email: e.email }, startsOn: e.starts_on, ...status });
  }
  return items.sort((a, b) => ORDER[a.state] - ORDER[b.state]);
}

/** Undefined when there is nothing to review: cancelled, unknown, or something is still missing. */
export async function reviewDetail(db: Db, id: number, now: Date): Promise<ReviewDetail | undefined> {
  const item = (await reviews(db, now, id))[0];
  if (!item) return undefined;
  const userId = item.user.id;
  const solves = await countedSolves(db, userId, item.startsOn);
  const tests = await testAttempts(db, id);
  const problems = [...solves.map((s) => s.problemId), ...tests.flatMap((t) => t.problems.map((p) => p.problemId))];
  const weeks = await db.query<{ week: number; n: number }>(
    `SELECT (${SOLVED_DAY} - $2::date) / 7 AS week, count(*)::int AS n FROM user_problems up
      WHERE up.user_id = $1 AND ${SOLVED_DAY} >= $2::date GROUP BY 1`, [userId, item.startsOn]);
  const thisWeek = Math.floor((Date.parse(istDate(now)) - Date.parse(item.startsOn)) / (7 * 86_400_000));
  const decisions = await db.query<{ decision: "approved" | "returned"; reason: string | null; decided_at: Date; by_id: number | null; by_name: string | null; asked_again_at: Date | null }>(
    `SELECT v.decision, v.reason, v.decided_at, b.id AS by_id, b.name AS by_name, v.asked_again_at
       FROM certificate_reviews v LEFT JOIN users b ON b.id = v.decided_by WHERE v.enrolment_id = $1 ORDER BY v.id`, [id]);
  return {
    ...item,
    endsOn: endsOn(item.startsOn),
    progress: await programmeProgress(db, userId, item.startsOn),
    weeks: Array.from({ length: thisWeek + 1 }, (_, w) => weeks.rows.find((x) => x.week === w)?.n ?? 0),
    tests: tests.map((t) => ({ ...t, problems: t.problems.map(({ problemId: _, ...p }) => p) })),
    solves: solves.map(({ problemId: _, ...s }) => s),
    ...(await closeCopies(db, userId, problems)),
    decisions: decisions.rows.map((d) => ({
      decision: d.decision, reason: d.reason, at: d.decided_at.toISOString(), by: d.by_id === null ? null : { id: d.by_id, name: d.by_name! }, askedAgainAt: d.asked_again_at?.toISOString() ?? null,
    })),
  };
}

/** The programme's track problems, and the dailies since the start: the same ones programmeProgress counts. */
async function countedSolves(db: Db, userId: number, startsOn: string): Promise<(ReviewSolve & { problemId: number })[]> {
  const r = await db.query<{ id: number; slug: string; title: string; kind: "track" | "daily"; solved_at: Date; lang: Lang; submits: number; hints: number; ai: boolean; again: boolean }>(
    `SELECT p.id, p.slug, p.title, p.kind, ${COUNTED_AT} AS solved_at, ${SOLVED_AGAIN} AS again, up.solved_verdict_lang AS lang, up.submit_count AS submits,
            CASE WHEN up.first_hint_at > ${COUNTED_AT} THEN 0 ELSE up.hints_used END AS hints,
            coalesce(up.first_ai_help_at < ${COUNTED_AT}, false) AS ai
       FROM user_problems up JOIN problems p ON p.id = up.problem_id
      WHERE up.user_id = $1 AND ${OWN_SOLVE}
        AND ((p.kind = 'daily' AND ${SOLVED_DAY} >= $2::date)
          OR p.id IN (SELECT tp.problem_id FROM track_problems tp JOIN tracks t ON t.id = tp.track_id JOIN programme_weeks pw ON pw.pattern_slug = t.pattern_slug))
      ORDER BY solved_at DESC`,
    [userId, startsOn],
  );
  return r.rows.map((x) => ({ problemId: x.id, slug: x.slug, title: x.title, kind: x.kind, solvedAt: x.solved_at.toISOString(), lang: x.lang, submits: x.submits, hints: x.hints, ai: x.ai, again: x.again }));
}

interface CodeRow {
  sub_id: number;
  created_at: Date;
  lang: Lang;
  verdict: Verdict | null;
  code: string;
}
const codeOf = (x: CodeRow): ReviewCode => ({ submissionId: Number(x.sub_id), at: x.created_at.toISOString(), lang: x.lang, verdict: x.verdict, code: x.code });

async function testAttempts(db: Db, enrolmentId: number) {
  const r = await db.query<Omit<CodeRow, "sub_id"> & { sub_id: number | null; attempt_id: number; started_at: Date; ended_at: Date; problem_id: number; title: string; submits: number }>(
    `SELECT a.id AS attempt_id, a.started_at, coalesce(a.finished_at, a.ends_at) AS ended_at, p.id AS problem_id, p.title,
            (SELECT count(*)::int FROM submissions x WHERE x.test_attempt_id = a.id AND x.problem_id = p.id AND x.kind = 'submit') AS submits,
            s.id AS sub_id, s.created_at, s.lang, s.verdict, s.code
       FROM test_attempts a JOIN test_attempt_problems ap ON ap.attempt_id = a.id JOIN problems p ON p.id = ap.problem_id
       LEFT JOIN LATERAL (SELECT * FROM submissions x WHERE x.test_attempt_id = a.id AND x.problem_id = p.id AND x.kind = 'submit'
                           ORDER BY (x.verdict = 'AC') IS TRUE DESC, CASE WHEN x.verdict = 'AC' THEN x.id ELSE -x.id END LIMIT 1) s ON true
      WHERE a.enrolment_id = $1 ORDER BY a.started_at, a.id, ap.position`,
    [enrolmentId],
  );
  return [...new Set(r.rows.map((x) => x.attempt_id))].map((attempt) => {
    const rows = r.rows.filter((x) => x.attempt_id === attempt);
    const problems = rows.map((x) => ({
      problemId: x.problem_id, title: x.title, submits: x.submits, solved: x.verdict === "AC", code: x.sub_id === null ? null : codeOf({ ...x, sub_id: x.sub_id }),
    }));
    const solved = problems.filter((p) => p.solved).length;
    return { startedAt: rows[0]!.started_at.toISOString(), endsAt: rows[0]!.ended_at.toISOString(), solved, passed: solved >= FINAL_TEST.toPass, problems };
  });
}

/**
 * Every accepted submission of the member against every other member's in the same language, one problem at a
 * time so that other requests get their turn. One pair per other member: the most alike.
 */
async function closeCopies(db: Db, userId: number, problemIds: number[]): Promise<{ copies: ReviewCopy[]; moreCopies: number }> {
  const copies: ReviewCopy[] = [];
  let moreCopies = 0;
  for (const id of new Set(problemIds)) {
    const r = await db.query<CodeRow & { user_id: number; name: string; email: string; slug: string; title: string; input_spec: InputSpec | null }>(
      `SELECT s.id AS sub_id, s.created_at, s.lang, s.verdict, s.code, s.user_id, u.name, u.email::text AS email, p.slug, p.title, p.input_spec
         FROM submissions s JOIN users u ON u.id = s.user_id JOIN problems p ON p.id = s.problem_id
        WHERE s.problem_id = $1 AND s.kind = 'submit' AND s.verdict = 'AC'
          AND s.lang IN (SELECT lang FROM submissions WHERE problem_id = $1 AND user_id = $2 AND kind = 'submit' AND verdict = 'AC')
        ORDER BY s.id`,
      [id, userId],
    );
    const prints = r.rows.map((x) => ({ x, f: fingerprint(x.lang, x.code, editorTemplate(x.lang, x.input_spec ?? undefined)) }));
    const mine = prints.filter((p) => p.x.user_id === userId);
    const best = new Map<number, ReviewCopy>();
    for (const o of prints) {
      if (o.x.user_id === userId) continue;
      for (const m of mine) {
        const c = m.x.lang === o.x.lang ? compare(m.f, o.f) : null;
        if (!c || c.score < REVIEW_ALIKE) continue;
        const had = best.get(o.x.user_id);
        if (had && (had.score > c.score || (had.score === c.score && (had.identical || !c.identical)))) continue;
        best.set(o.x.user_id, {
          problem: { slug: o.x.slug, title: o.x.title }, ...c, mine: codeOf(m.x),
          other: { ...codeOf(o.x), user: { id: o.x.user_id, name: o.x.name, email: o.x.email } },
        });
      }
    }
    const found = [...best.values()].sort(mostAlike);
    copies.push(...found.slice(0, REVIEW_COPIES));
    moreCopies += Math.max(0, found.length - REVIEW_COPIES);
  }
  return { copies: copies.sort(mostAlike), moreCopies };
}
const mostAlike = (a: ReviewCopy, b: ReviewCopy) => Number(b.identical) - Number(a.identical) || b.score - a.score;

/** `reason` null approves, which makes the certificate; otherwise it goes back to the member with it. */
export async function decideReview(pool: pg.Pool, o: { id: number; by: number; reason: string | null; now: Date; issuer: Config["issuer"] }): Promise<"ok" | "self" | "no_name" | "not_waiting"> {
  const db = await pool.connect();
  try {
    await db.query("BEGIN");
    await db.query("SELECT 1 FROM enrolments WHERE id = $1 FOR UPDATE", [o.id]); // two admins at once: the second one sees the first decision
    const item = (await reviews(db, o.now, o.id))[0];
    const bad = item?.state !== "waiting" ? "not_waiting" : item.user.id === o.by ? "self" : o.reason === null && !item.name ? "no_name" : null;
    if (!bad) {
      await db.query("INSERT INTO certificate_reviews (enrolment_id, decision, reason, decided_at, decided_by) VALUES ($1, $2, $3, $4, $5)",
        [o.id, o.reason === null ? "approved" : "returned", o.reason, o.now, o.by]);
      if (o.reason === null) await issueCertificate(db, o.id, o.issuer, o.now);
    }
    await db.query("COMMIT");
    return bad ?? "ok";
  } catch (e) {
    await db.query("ROLLBACK");
    throw e;
  } finally {
    db.release();
  }
}

/** The member's running enrolment and its review; undefined when not enrolled. */
async function own(db: Db, userId: number, now: Date) {
  const e = (await db.query<{ id: number; starts_on: string }>("SELECT id, starts_on FROM enrolments WHERE user_id = $1 AND cancelled_at IS NULL", [userId])).rows[0];
  return e && { id: e.id, state: (await reviewStatus(db, { enrolmentId: e.id, userId, startsOn: e.starts_on, now })).state };
}

/** Once, when the other requirements are met. */
export async function confirmName(db: Db, userId: number, name: string, now: Date): Promise<boolean> {
  const e = await own(db, userId, now);
  if (!e || e.state === "not_ready") return false;
  return (await db.query("UPDATE enrolments SET certificate_name = $2 WHERE id = $1 AND certificate_name IS NULL", [e.id, name])).rowCount === 1;
}

export async function correctName(db: Db, id: number, name: string): Promise<boolean> {
  return (await db.query("UPDATE enrolments SET certificate_name = $2 WHERE id = $1 AND certificate_name IS NOT NULL AND cancelled_at IS NULL", [id, name])).rowCount === 1;
}

export async function askAgain(db: Db, userId: number, now: Date): Promise<boolean> {
  const e = await own(db, userId, now);
  if (e?.state !== "returned") return false;
  return (await db.query("UPDATE certificate_reviews SET asked_again_at = $2 WHERE enrolment_id = $1 AND decision = 'returned' AND asked_again_at IS NULL", [e.id, now])).rowCount === 1;
}
