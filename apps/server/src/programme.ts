// The certification programme as a member sees it (PLAN §16): weeks at their own pace, progress on the
// requirements, and referral links.
import type pg from "pg";
import { PROGRAMME, PROGRAMME_PRICE_INR, REFERRAL_SIGNUPS, type ProgrammeView } from "@dailydsa/shared";
import { enrolments } from "./enrolments.js";
import { finalTest } from "./final-test.js";
import { addDays } from "./ist.js";
import { reviewStatus } from "./review.js";
import { createInvite } from "./users.js";

type Db = pg.Pool | pg.PoolClient;

/**
 * SQL condition: the programme opens track `track` to member `user` on IST day `day`. Week 1 is free for
 * everyone while the Certifications switch is on; later weeks open 7 days apart from the member's start.
 * An enrolled member keeps this with the switch off. A track with an unfinished ladder never opens.
 */
export const programmeOpens = (track: string, day: string, user: string) => `EXISTS (
  SELECT 1 FROM programme_weeks pw JOIN tracks pwt ON pwt.pattern_slug = pw.pattern_slug
   WHERE pwt.id = ${track}
     AND (SELECT count(*) FROM track_problems c WHERE c.track_id = pwt.id) = ${PROGRAMME.ladderSize}
     AND ((pw.week = 1 AND EXISTS (SELECT 1 FROM site_features sf WHERE sf.feature = 'certifications' AND sf.enabled))
       OR EXISTS (SELECT 1 FROM enrolments en WHERE en.user_id = ${user}::int AND en.cancelled_at IS NULL
                   AND en.starts_on + 7 * (pw.week - 1) <= ${day}::date)))`;

export async function certificationsOn(db: Db): Promise<boolean> {
  const r = await db.query<{ enabled: boolean }>("SELECT enabled FROM site_features WHERE feature = 'certifications'");
  return r.rows[0]?.enabled ?? false;
}

/** SQL: `up` was solved without opening the solutions first (the button sets solutions_unlocked_at, solving never does). */
export const OWN_SOLVE = "up.solved_at IS NOT NULL AND (up.solutions_unlocked_at IS NULL OR up.solutions_unlocked_at >= up.solved_at)";
/** SQL: IST day `up` was solved. */
export const SOLVED_DAY = "(up.solved_at AT TIME ZONE 'Asia/Kolkata')::date";

/** Practice and active weeks count from `startsOn`; they are 0 without one. */
export async function programmeProgress(db: Db, userId: number, startsOn: string | null): Promise<ProgrammeView["progress"]> {
  const r = await db.query<ProgrammeView["progress"]>(
    `SELECT (SELECT count(*)::int FROM programme_weeks pw JOIN tracks t ON t.pattern_slug = pw.pattern_slug
               JOIN track_problems tp ON tp.track_id = t.id JOIN user_problems up ON up.problem_id = tp.problem_id
              WHERE up.user_id = $1 AND ${OWN_SOLVE}) AS ladder,
            (count(*) FILTER (WHERE p.kind = 'daily' AND ${OWN_SOLVE}))::int AS practice,
            count(DISTINCT (${SOLVED_DAY} - $2::date) / 7)::int AS "activeWeeks"
       FROM user_problems up JOIN problems p ON p.id = up.problem_id
      WHERE up.user_id = $1 AND ${SOLVED_DAY} >= $2::date`,
    [userId, startsOn],
  );
  return r.rows[0]!;
}

export async function programmeView(db: Db, o: { userId: number; today: string; now: Date; contact: string | null }): Promise<ProgrammeView> {
  const e = await db.query<{ id: number; starts_on: string }>("SELECT id, starts_on FROM enrolments WHERE user_id = $1 AND cancelled_at IS NULL", [o.userId]);
  const startsOn = e.rows[0]?.starts_on ?? null;

  const w = await db.query<{ week: number; slug: string; name: string; total: number; solved: number; open: boolean }>(
    `SELECT pw.week, pt.slug, pt.name, count(tp.problem_id)::int AS total, (count(*) FILTER (WHERE ${OWN_SOLVE}))::int AS solved,
            ${programmeOpens("t.id", "$2", "$1")} AS open
       FROM programme_weeks pw JOIN patterns pt ON pt.slug = pw.pattern_slug
       LEFT JOIN tracks t ON t.pattern_slug = pw.pattern_slug
       LEFT JOIN track_problems tp ON tp.track_id = t.id
       LEFT JOIN user_problems up ON up.problem_id = tp.problem_id AND up.user_id = $1
      GROUP BY pw.week, pt.slug, pt.name, t.id ORDER BY pw.week`,
    [o.userId, o.today],
  );
  return {
    price: PROGRAMME_PRICE_INR,
    contact: o.contact,
    enrolment: startsOn ? { startsOn, endsOn: addDays(startsOn, 7 * PROGRAMME.weeks) } : null,
    weeks: w.rows.map((x) => ({
      week: x.week, pattern: { slug: x.slug, name: x.name }, ready: x.total === PROGRAMME.ladderSize, open: x.open,
      opensOn: startsOn && !x.open ? addDays(startsOn, 7 * (x.week - 1)) : null, solved: x.solved, total: PROGRAMME.ladderSize,
    })),
    progress: await programmeProgress(db, o.userId, startsOn),
    test: startsOn ? await finalTest(db, { userId: o.userId, startsOn, today: o.today, now: o.now }) : null,
    review: startsOn ? await reviewStatus(db, { enrolmentId: e.rows[0]!.id, userId: o.userId, startsOn, now: o.now }) : null,
    referral: { ...(await referralCode(db, o.userId)), rewards: await rewards(db, o.userId, o.today) },
  };
}

/** The member's own code, made on first use: an invite code for solvers, counted by its uses. */
async function referralCode(db: Db, userId: number): Promise<{ code: string; joined: number }> {
  const find = async () =>
    (await db.query<{ code: string; joined: number }>("SELECT i.code, i.uses AS joined FROM users u JOIN invite_codes i ON i.code = u.referral_code WHERE u.id = $1", [userId])).rows[0];
  const have = await find();
  if (have) return have;
  const { code } = await createInvite(db, { maxUses: REFERRAL_SIGNUPS, role: "solver", createdBy: userId });
  const r = await db.query("UPDATE users SET referral_code = $2 WHERE id = $1 AND referral_code IS NULL", [userId, code]);
  if (!r.rowCount) await db.query("DELETE FROM invite_codes WHERE code = $1", [code]); // another request made one first
  return (await find())!;
}

/** Without the buyer's name: who bought is between them and the site. */
async function rewards(db: Db, userId: number, today: string): Promise<ProgrammeView["referral"]["rewards"]> {
  return (await enrolments(db, today, { referrer: userId })).map((e) => ({ id: e.id, enrolledOn: e.paidOn, amountInr: e.referral!.amountInr, state: e.referral!.state }));
}

/**
 * Remembers who brought `userId` in. The first link counts and later ones change nothing; neither does
 * your own link, an unknown code, or one opened when already enrolled.
 */
export async function claimReferral(db: Db, userId: number, code: string): Promise<void> {
  await db.query(
    `UPDATE users u SET referred_by = r.id FROM users r
      WHERE u.id = $1 AND r.referral_code = $2 AND r.id <> u.id AND NOT r.disabled AND u.referred_by IS NULL
        AND NOT EXISTS (SELECT 1 FROM enrolments e WHERE e.user_id = u.id AND e.cancelled_at IS NULL)`,
    [userId, code],
  );
}
