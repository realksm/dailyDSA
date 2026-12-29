// Certificates (PLAN §16.7): made on approval, checked by anyone who has the ID, revoked by an admin.
import { randomInt } from "node:crypto";
import type pg from "pg";
import type { CertificateView } from "@dailydsa/shared";
import type { Config } from "./config.js";
import { istDate } from "./ist.js";

type Db = pg.Pool | pg.PoolClient;
type Issuer = Config["issuer"];

const ALPHABET = "23456789ABCDEFGHJKMNPQRSTVWXYZ"; // no look-alikes: people type these from paper
/** 20 random characters (98 bits): can't be guessed. */
const newId = () => `DSA-${Array.from({ length: 4 }, () => Array.from({ length: 5 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("")).join("-")}`;

export async function issueCertificate(db: Db, enrolmentId: number, issuer: Issuer, now: Date): Promise<void> {
  const by = issuer.sample ? [null, null, null] : [issuer.business, issuer.signerName, issuer.signerTitle];
  await db.query("INSERT INTO certificates (id, enrolment_id, issued_at, issuer, signer_name, signer_title) VALUES ($1, $2, $3, $4, $5, $6)", [newId(), enrolmentId, now, ...by]);
}

/** At boot: once a business and a signer are configured, the samples issued before become real. Real ones never change. */
export async function signSamples(db: Db, issuer: Issuer): Promise<number> {
  if (issuer.sample) return 0;
  return (await db.query("UPDATE certificates SET issuer = $1, signer_name = $2, signer_title = $3 WHERE issuer IS NULL", [issuer.business, issuer.signerName, issuer.signerTitle])).rowCount ?? 0;
}

/** What anyone may see: no email, scores, code or reason for revoking. */
export async function certificate(db: Db, id: string, issuer: Issuer): Promise<CertificateView | undefined> {
  const c = (await db.query<{ id: string; name: string; starts_on: string; issued_at: Date; issuer: string | null; signer_name: string; signer_title: string; revoked_at: Date | null }>(
    `SELECT c.id, e.certificate_name AS name, e.starts_on, c.issued_at, c.issuer, c.signer_name, c.signer_title, c.revoked_at
       FROM certificates c JOIN enrolments e ON e.id = c.enrolment_id WHERE c.id = $1`, [id])).rows[0];
  if (!c) return undefined;
  return {
    id: c.id, name: c.name, startedOn: c.starts_on, completedOn: istDate(c.issued_at),
    status: c.revoked_at ? "revoked" : c.issuer === null ? "sample" : "valid",
    issuer: c.issuer ?? issuer.business, signer: c.issuer === null ? { name: issuer.signerName, title: issuer.signerTitle } : { name: c.signer_name, title: c.signer_title },
  };
}

/** Undefined when the enrolment has no certificate that is still valid. */
export async function revokeCertificate(db: Db, enrolmentId: number, reason: string, by: number, now: Date): Promise<boolean> {
  return (await db.query("UPDATE certificates SET revoked_at = $2, revoked_by = $3, revoke_reason = $4 WHERE enrolment_id = $1 AND revoked_at IS NULL", [enrolmentId, now, by, reason])).rowCount === 1;
}

export async function hasValidCertificate(db: Db, enrolmentId: number): Promise<boolean> {
  return (await db.query("SELECT 1 FROM certificates WHERE enrolment_id = $1 AND revoked_at IS NULL", [enrolmentId])).rowCount === 1;
}
