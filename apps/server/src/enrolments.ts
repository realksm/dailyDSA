// Enrolments in the certification programme (PLAN §16): recorded by an admin once a member has paid.
import type pg from "pg";
import { FINAL_TEST, REFERRAL_HOLD_DAYS, referralReward, type Enrolment, type EnrolRequest } from "@dailydsa/shared";
import { addDays } from "./ist.js";

type Db = pg.Pool | pg.PoolClient;

const referralPayableFrom = (paidOn: string, startsOn: string) => addDays(paidOn > startsOn ? paidOn : startsOn, REFERRAL_HOLD_DAYS);

export async function enrolments(db: Db, today: string, only: { id?: number; referrer?: number } = {}): Promise<Enrolment[]> {
  const r = await db.query<{
    id: number; user_id: number; name: string; email: string; starts_on: string; amount_inr: number; tax_inr: number; paid_on: string; reference: string;
    created_at: Date; by_id: number | null; by_name: string | null; cancelled_at: Date | null; cancel_reason: string | null;
    ref_id: number | null; ref_name: string; ref_email: string; referral_inr: number; referral_paid_at: Date | null; referral_reference: string | null;
    test_attempts: number; test_best: number;
  }>(
    `SELECT e.id, e.user_id, u.name, u.email::text AS email, e.starts_on, e.amount_inr, e.tax_inr, e.paid_on, e.reference, e.created_at,
            b.id AS by_id, b.name AS by_name, e.cancelled_at, e.cancel_reason,
            f.id AS ref_id, f.name AS ref_name, f.email::text AS ref_email, e.referral_inr, e.referral_paid_at, e.referral_reference,
            t.attempts AS test_attempts, t.best AS test_best
       FROM enrolments e JOIN users u ON u.id = e.user_id LEFT JOIN users b ON b.id = e.created_by LEFT JOIN users f ON f.id = e.referred_by
       CROSS JOIN LATERAL (
         SELECT count(*)::int AS attempts, coalesce(max(solved), 0)::int AS best FROM (
           SELECT (SELECT count(DISTINCT s.problem_id) FROM submissions s WHERE s.test_attempt_id = a.id AND s.kind = 'submit' AND s.verdict = 'AC') AS solved
             FROM test_attempts a WHERE a.enrolment_id = e.id) x) t
      WHERE ($1::int IS NULL OR e.id = $1) AND ($2::int IS NULL OR e.referred_by = $2)
      ORDER BY e.cancelled_at IS NOT NULL, e.starts_on DESC, e.id DESC`,
    [only.id ?? null, only.referrer ?? null],
  );
  return r.rows.map((e) => {
    const payableFrom = referralPayableFrom(e.paid_on, e.starts_on);
    return {
      id: e.id, user: { id: e.user_id, name: e.name, email: e.email }, startsOn: e.starts_on, amountInr: e.amount_inr, taxInr: e.tax_inr, paidOn: e.paid_on,
      reference: e.reference, createdAt: e.created_at.toISOString(), createdBy: e.by_id === null ? null : { id: e.by_id, name: e.by_name! },
      cancelled: e.cancelled_at ? { at: e.cancelled_at.toISOString(), reason: e.cancel_reason! } : null,
      test: { attempts: e.test_attempts, best: e.test_best, passed: e.test_best >= FINAL_TEST.toPass },
      referral: e.ref_id === null ? null : {
        by: { id: e.ref_id, name: e.ref_name, email: e.ref_email }, amountInr: e.referral_inr, payableFrom,
        state: e.referral_paid_at ? "paid" : e.cancelled_at ? "void" : today < payableFrom ? "waiting" : "due",
        paid: e.referral_paid_at ? { at: e.referral_paid_at.toISOString(), reference: e.referral_reference! } : null,
      },
    };
  });
}

/** "no_user" also for a disabled account; "enrolled" when the member already has a running enrolment. */
export async function enrol(db: Db, o: EnrolRequest, by: number, today: string): Promise<Enrolment | "no_user" | "enrolled" | "no_referrer" | "self_referral"> {
  const u = await db.query<{ id: number; referred_by: number | null }>("SELECT u.id, r.id AS referred_by FROM users u LEFT JOIN users r ON r.id = u.referred_by AND NOT r.disabled WHERE u.email = $1 AND NOT u.disabled", [o.email]);
  if (!u.rows[0]) return "no_user";
  let referrer = u.rows[0].referred_by; // from a referral link; an email from the admin goes first
  if (o.referredBy) {
    const f = await db.query<{ id: number }>("SELECT id FROM users WHERE email = $1 AND NOT disabled", [o.referredBy]);
    if (!f.rows[0]) return "no_referrer";
    referrer = f.rows[0].id;
    if (referrer === u.rows[0].id) return "self_referral";
  }
  const r = await db.query<{ id: number }>(
    `INSERT INTO enrolments (user_id, starts_on, amount_inr, paid_on, reference, created_by, referred_by, referral_inr, tax_inr) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
     ON CONFLICT (user_id) WHERE cancelled_at IS NULL DO NOTHING RETURNING id`,
    [u.rows[0].id, o.startsOn, o.amountInr, o.paidOn, o.reference, by, referrer, referrer === null ? null : referralReward(o.amountInr, o.taxInr), o.taxInr],
  );
  return r.rows[0] ? (await enrolments(db, today, { id: r.rows[0].id }))[0]! : "enrolled";
}

/** Undefined when there is no running enrolment with this id. */
export async function cancelEnrolment(db: Db, id: number, reason: string, by: number, today: string): Promise<Enrolment | undefined> {
  const r = await db.query(
    "UPDATE enrolments SET cancelled_at = now(), cancelled_by = $2, cancel_reason = $3 WHERE id = $1 AND cancelled_at IS NULL",
    [id, by, reason],
  );
  return r.rowCount ? (await enrolments(db, today, { id }))[0] : undefined;
}

/** Records that the referrer was paid, outside the site. Undefined unless the reward is due now. */
export async function payReferral(db: Db, id: number, reference: string, by: number, today: string): Promise<Enrolment | undefined> {
  const r = await db.query(
    `UPDATE enrolments SET referral_paid_at = now(), referral_paid_by = $2, referral_reference = $3
      WHERE id = $1 AND referred_by IS NOT NULL AND referral_paid_at IS NULL AND cancelled_at IS NULL
        AND GREATEST(paid_on, starts_on) + $4::int <= $5::date`,
    [id, by, reference, REFERRAL_HOLD_DAYS, today],
  );
  return r.rowCount ? (await enrolments(db, today, { id }))[0] : undefined;
}
