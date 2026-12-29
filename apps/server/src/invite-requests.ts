// Requests for an invite from the landing page. Signing up still needs a code: an admin sends one per request.
import type pg from "pg";
import type { InviteRequest } from "@dailydsa/shared";
import type { Mail } from "./mailer.js";
import { escapeHtml } from "./mailer.js";
import { createInvite } from "./users.js";

/** One row per email. Asking again replaces the details; a code that was already sent stays with it. */
export async function requestInvite(pool: pg.Pool, r: { email: string; name: string; note: string; certificate: boolean }): Promise<void> {
  await pool.query(
    `INSERT INTO invite_requests (email, name, note, wants_certificate) VALUES (lower($1), $2, $3, $4)
     ON CONFLICT (email) DO UPDATE SET name = EXCLUDED.name, note = EXCLUDED.note,
       wants_certificate = EXCLUDED.wants_certificate, requested_at = now()`,
    [r.email, r.name, r.note, r.certificate],
  );
}

/** Those still waiting first, oldest on top; then the invited ones, latest first. */
export async function inviteRequests(db: pg.Pool | pg.PoolClient, id?: number): Promise<InviteRequest[]> {
  const r = await db.query<{
    id: number; email: string; name: string; note: string; wants_certificate: boolean; requested_at: Date;
    invite_code: string | null; invited_at: Date | null; joined: boolean;
  }>(
    `SELECT q.*, EXISTS (SELECT 1 FROM users u WHERE lower(u.email) = q.email) AS joined
       FROM invite_requests q WHERE $1::int IS NULL OR q.id = $1
      ORDER BY q.invited_at IS NOT NULL, q.invited_at DESC, q.requested_at, q.id`,
    [id ?? null],
  );
  return r.rows.map((x) => ({
    id: x.id, email: x.email, name: x.name, note: x.note, certificate: x.wants_certificate, requestedAt: x.requested_at.toISOString(),
    code: x.invite_code, invitedAt: x.invited_at?.toISOString() ?? null, joined: x.joined,
  }));
}

/** Gives the request a one-use code and marks it invited. Sending again reuses the code while it still works. */
export async function giveInvite(pool: pg.Pool, id: number, adminId: number): Promise<InviteRequest | null> {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const q = await client.query<{ usable: string | null }>(
      `SELECT (SELECT i.code FROM invite_codes i WHERE i.code = q.invite_code AND NOT i.disabled AND i.uses < i.max_uses
                 AND (i.expires_at IS NULL OR i.expires_at > now())) AS usable
         FROM invite_requests q WHERE q.id = $1 FOR UPDATE OF q`,
      [id],
    );
    if (!q.rows[0]) {
      await client.query("ROLLBACK");
      return null;
    }
    const code = q.rows[0].usable ?? (await createInvite(client, { maxUses: 1, role: "solver", createdBy: adminId })).code;
    await client.query("UPDATE invite_requests SET invite_code = $2, invited_at = now() WHERE id = $1", [id, code]);
    const row = (await inviteRequests(client, id))[0]!;
    await client.query("COMMIT");
    return row;
  } catch (e) {
    await client.query("ROLLBACK").catch(() => {});
    throw e;
  } finally {
    client.release();
  }
}

export async function deleteInviteRequest(pool: pg.Pool, id: number): Promise<boolean> {
  return (await pool.query("DELETE FROM invite_requests WHERE id = $1", [id])).rowCount === 1;
}

export function inviteMail(to: string, name: string, code: string, link: string): Mail {
  return {
    to,
    subject: "Your dailyDSA invite",
    text:
      `Hi ${name},\n\nYou asked for an invite to dailyDSA. Here it is:\n\n${link}\n\n` +
      `Your code is ${code}. It works once, so please don't pass it on.\n\nIf you didn't ask for this, ignore this email.\n`,
    html:
      `<p>Hi ${escapeHtml(name)},</p><p>You asked for an invite to dailyDSA. <a href="${escapeHtml(link)}">Create your account</a></p>` +
      `<p>Your code is <b>${escapeHtml(code)}</b>. It works once, so please don't pass it on.</p>` +
      `<p>If you didn't ask for this, ignore this email.</p>`,
  };
}
