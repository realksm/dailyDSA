// Enrolments in the certification programme (PLAN §16): recorded by an admin once a member has paid.
import type pg from "pg";
import type { Enrolment, EnrolRequest } from "@dailydsa/shared";

type Db = pg.Pool | pg.PoolClient;

export async function enrolments(db: Db, id?: number): Promise<Enrolment[]> {
  const r = await db.query<{
    id: number; user_id: number; name: string; email: string; starts_on: string; amount_inr: number; paid_on: string; reference: string;
    created_at: Date; by_id: number | null; by_name: string | null; cancelled_at: Date | null; cancel_reason: string | null;
  }>(
    `SELECT e.id, e.user_id, u.name, u.email::text AS email, e.starts_on, e.amount_inr, e.paid_on, e.reference, e.created_at,
            b.id AS by_id, b.name AS by_name, e.cancelled_at, e.cancel_reason
       FROM enrolments e JOIN users u ON u.id = e.user_id LEFT JOIN users b ON b.id = e.created_by
      WHERE $1::int IS NULL OR e.id = $1
      ORDER BY e.cancelled_at IS NOT NULL, e.starts_on DESC, e.id DESC`,
    [id ?? null],
  );
  return r.rows.map((e) => ({
    id: e.id, user: { id: e.user_id, name: e.name, email: e.email }, startsOn: e.starts_on, amountInr: e.amount_inr, paidOn: e.paid_on,
    reference: e.reference, createdAt: e.created_at.toISOString(), createdBy: e.by_id === null ? null : { id: e.by_id, name: e.by_name! },
    cancelled: e.cancelled_at ? { at: e.cancelled_at.toISOString(), reason: e.cancel_reason! } : null,
  }));
}

/** "no_user" also for a disabled account; "enrolled" when the member already has a running enrolment. */
export async function enrol(db: Db, o: EnrolRequest, by: number): Promise<Enrolment | "no_user" | "enrolled"> {
  const u = await db.query<{ id: number }>("SELECT id FROM users WHERE email = $1 AND NOT disabled", [o.email]);
  if (!u.rows[0]) return "no_user";
  const r = await db.query<{ id: number }>(
    `INSERT INTO enrolments (user_id, starts_on, amount_inr, paid_on, reference, created_by) VALUES ($1, $2, $3, $4, $5, $6)
     ON CONFLICT (user_id) WHERE cancelled_at IS NULL DO NOTHING RETURNING id`,
    [u.rows[0].id, o.startsOn, o.amountInr, o.paidOn, o.reference, by],
  );
  return r.rows[0] ? (await enrolments(db, r.rows[0].id))[0]! : "enrolled";
}

/** Undefined when there is no running enrolment with this id. */
export async function cancelEnrolment(db: Db, id: number, reason: string, by: number): Promise<Enrolment | undefined> {
  const r = await db.query(
    "UPDATE enrolments SET cancelled_at = now(), cancelled_by = $2, cancel_reason = $3 WHERE id = $1 AND cancelled_at IS NULL",
    [id, by, reason],
  );
  return r.rowCount ? (await enrolments(db, id))[0] : undefined;
}
