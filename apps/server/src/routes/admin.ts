// The admin page API under /api/admin. Admins: users, invite codes, enrolments, certificate reviews, feature switches, track weeks.
// Admins and setters: the problem bank, the schedule view, day pins (PLAN §1). Lessons come from git (dsa track import).
// Only the future can be changed: today's problem and started weeks are already out.
import { Router } from "express";
import type pg from "pg";
import { z } from "zod";
import { ROLES, type FeatureFlags, type PasswordResetByAdmin, type Schedule } from "@dailydsa/shared";
import {
  adminUsers, bankDepth, deleteInvite, featureFlags, FLAG_KEYS, invites, pinDay, previewPicks, scheduleDays, scheduleWeek, setFlag, staffProblems, staffTracks, trackWeeks,
  unpinDay, unscheduleWeek, updateInvite, updateUser,
} from "../admin.js";
import { me, requireRole } from "../auth.js";
import { hasValidCertificate, revokeCertificate } from "../certificates.js";
import type { Config } from "../config.js";
import { cancelEnrolment, enrol, enrolments, payReferral } from "../enrolments.js";
import { badRequest, conflict, HttpError, notFound, parse } from "../errors.js";
import { addDays, isDay, isoWeekday, istDate } from "../ist.js";
import { correctName, decideReview, reviewDetail, reviews } from "../review.js";
import { CertificateName } from "./certificate-name.js";
import { createInvite, randomPassword, revokeSessions, setPassword } from "../users.js";

const Day = z.string().refine(isDay, "Use a YYYY-MM-DD date.");
const Monday = Day.refine((d) => isoWeekday(d) === 1, "Weeks start on a Monday.");
const Slug = z.string().regex(/^[a-z0-9][a-z0-9-]{0,63}$/, "Not a slug.");
const Id = z.coerce.number().int().positive().max(2 ** 31 - 1);
const Role = z.enum(ROLES);
const InviteCodeParam = z.string().trim().toUpperCase().min(1).max(64);
const MaxUses = z.number().int().min(1).max(10_000);
const ExpiresAt = z.iso.datetime({ offset: true }).transform((s) => new Date(s));

const UserPatch = z
  .object({ role: Role.optional(), disabled: z.boolean().optional() })
  .refine((o) => o.role !== undefined || o.disabled !== undefined, "Send role and/or disabled.");
const InviteCreate = z.object({ maxUses: MaxUses.default(1), role: Role.default("solver"), expiresAt: ExpiresAt.optional() });
const InvitePatch = z
  .object({ disabled: z.boolean().optional(), maxUses: MaxUses.optional(), expiresAt: ExpiresAt.nullable().optional() })
  .refine((o) => Object.values(o).some((v) => v !== undefined), "Nothing to change.");
const FlagKeyParam = z.enum(FLAG_KEYS);
const FlagPatch = z.object({ enabled: z.boolean() });
const EnrolBody = z.object({
  email: z.string().trim().min(3).max(254),
  startsOn: Day,
  amountInr: z.number().int().min(0).max(1_000_000),
  taxInr: z.number().int().min(0),
  paidOn: Day,
  reference: z.string().trim().min(1, "Add the payment reference.").max(200),
  referredBy: z.string().trim().min(3).max(254).optional(),
}).refine((o) => o.taxInr <= o.amountInr, "The tax can't be more than the amount paid.");
const ReferralPaidBody = z.object({ reference: z.string().trim().min(1, "Add the payment reference.").max(200) });
const CancelBody = z.object({ reason: z.string().trim().min(1, "Say why.").max(500) });
const DecisionBody = z.discriminatedUnion("decision", [
  z.object({ decision: z.literal("approved") }),
  z.object({ decision: z.literal("returned"), reason: z.string().trim().min(1, "Say why.").max(2000) }),
]);
const NameBody = z.object({ name: CertificateName });
const PinBody = z.object({ slug: Slug });
const WeekBody = z.object({ pattern: Slug });
const ScheduleQuery = z.object({ from: Day.optional(), to: Day.optional() });

/** Longest range GET /admin/schedule returns. */
export const MAX_SCHEDULE_DAYS = 400;

const notFuture = (what: string) => badRequest(`${what} is already out; only future days can be changed.`, "not_future");

export function adminRoutes({ pool, now, aiConfigured, issuer }: { pool: pg.Pool; now: () => Date; aiConfigured: boolean; issuer: Config["issuer"] }): Router {
  const r = Router();
  const admin = requireRole("admin");
  const staff = requireRole("admin", "setter");
  const today = () => istDate(now());

  // ───────────── users (admin) ─────────────

  r.get("/admin/users", admin, async (_req, res) => {
    res.json(await adminUsers(pool));
  });

  /** Change a role or (dis)able an account. Not your own: that's how admins lock themselves out. */
  r.patch("/admin/users/:id", admin, async (req, res) => {
    const id = parse(Id, req.params.id);
    const body = parse(UserPatch, req.body);
    if (id === me(req).id) throw badRequest("You can't change your own role or disable yourself.", "self");
    if (!(await updateUser(pool, id, body))) throw notFound("No such user.");
    if (body.disabled) await revokeSessions(pool, id); // loadUser would drop them anyway; this is immediate
    res.json((await adminUsers(pool, id))[0]);
  });

  /** Sets a random password, logs the user out everywhere and shows the password once. */
  r.post("/admin/users/:id/reset-password", admin, async (req, res) => {
    const id = parse(Id, req.params.id);
    if (id === me(req).id) throw badRequest("Use Change password for your own account.", "self");
    if (!(await adminUsers(pool, id))[0]) throw notFound("No such user.");
    const password = randomPassword();
    await setPassword(pool, id, password);
    res.json({ password } satisfies PasswordResetByAdmin);
  });

  // ───────────── invite codes (admin) ─────────────

  r.get("/admin/invites", admin, async (_req, res) => {
    res.json(await invites(pool));
  });

  r.post("/admin/invites", admin, async (req, res) => {
    const body = parse(InviteCreate, req.body);
    if (body.expiresAt && body.expiresAt <= now()) throw badRequest("The expiry must be in the future.", "expired");
    const { code } = await createInvite(pool, {
      maxUses: body.maxUses, role: body.role, createdBy: me(req).id, ...(body.expiresAt && { expiresAt: body.expiresAt }),
    });
    res.status(201).json((await invites(pool, code))[0]);
  });

  /** Turn off / on, change the number of uses (not below those used) or the expiry (null = never). */
  r.patch("/admin/invites/:code", admin, async (req, res) => {
    const code = parse(InviteCodeParam, req.params.code);
    const body = parse(InvitePatch, req.body);
    const result = await updateInvite(pool, code, body);
    if (result === "missing") throw notFound("No such invite code.");
    if (result === "below_uses") throw badRequest("The code has already been used more times than that.", "below_uses");
    res.json((await invites(pool, code))[0]);
  });

  /** Only codes nobody used yet; used ones are disabled instead (accounts remember their code). */
  r.delete("/admin/invites/:code", admin, async (req, res) => {
    const result = await deleteInvite(pool, parse(InviteCodeParam, req.params.code));
    if (result === "missing") throw notFound("No such invite code.");
    if (result === "used") throw conflict("This code has been used; disable it instead.", "invite_used");
    res.status(204).end();
  });

  // ───────────── enrolments in the certification programme (admin, PLAN §16) ─────────────

  r.get("/admin/enrolments", admin, async (_req, res) => {
    res.json(await enrolments(pool, today()));
  });

  r.post("/admin/enrolments", admin, async (req, res) => {
    const body = parse(EnrolBody, req.body);
    if (body.paidOn > today()) throw badRequest("The payment date is in the future.", "future_payment");
    const made = await enrol(pool, body, me(req).id, today());
    if (made === "no_user") throw notFound("No active account with this email. They need to sign up first.");
    if (made === "enrolled") throw conflict("This member is already enrolled.", "already_enrolled");
    if (made === "no_referrer") throw badRequest("No active account with the referrer's email.", "no_referrer");
    if (made === "self_referral") throw badRequest("Members can't refer themselves.", "self_referral");
    res.status(201).json(made);
  });

  r.post("/admin/enrolments/:id/referral-paid", admin, async (req, res) => {
    const id = parse(Id, req.params.id);
    const done = await payReferral(pool, id, parse(ReferralPaidBody, req.body).reference, me(req).id, today());
    if (!done) throw conflict("There is no referral reward due on this enrolment.", "not_due");
    res.json(done);
  });

  /** Refunds are paid outside the site; the row stays as a record. */
  r.post("/admin/enrolments/:id/cancel", admin, async (req, res) => {
    const id = parse(Id, req.params.id);
    const { reason } = parse(CancelBody, req.body);
    if (await hasValidCertificate(pool, id)) throw conflict("This member has a certificate. Revoke it first.", "has_certificate");
    const done = await cancelEnrolment(pool, id, reason, me(req).id, today());
    if (!done) throw notFound("No running enrolment with this id.");
    res.json(done);
  });

  // ───────────── certificate reviews (admin, PLAN §16.3); :id is the enrolment ─────────────

  r.get("/admin/reviews", admin, async (_req, res) => {
    res.json(await reviews(pool, now()));
  });

  const detail = async (id: number) => {
    const d = await reviewDetail(pool, id, now());
    if (!d) throw notFound("No review for this enrolment.");
    return d;
  };

  r.get("/admin/reviews/:id", admin, async (req, res) => {
    res.json(await detail(parse(Id, req.params.id)));
  });

  r.post("/admin/reviews/:id/decision", admin, async (req, res) => {
    const id = parse(Id, req.params.id);
    const body = parse(DecisionBody, req.body);
    const done = await decideReview(pool, { id, by: me(req).id, reason: body.decision === "returned" ? body.reason : null, now: now(), issuer });
    if (done === "self") throw badRequest("You can't review your own work. Ask another admin.", "self");
    if (done === "no_name") throw conflict("The member hasn't confirmed the name for the certificate yet.", "no_name");
    if (done === "not_waiting") throw conflict("This enrolment isn't waiting for a review. Reload the page.", "not_waiting");
    res.status(204).end();
  });

  /** For good: the public page says "revoked" and the PDF is gone. */
  r.post("/admin/reviews/:id/revoke", admin, async (req, res) => {
    const id = parse(Id, req.params.id);
    if (!(await revokeCertificate(pool, id, parse(CancelBody, req.body).reason, me(req).id, now()))) throw conflict("There is no valid certificate to revoke.", "no_certificate");
    res.status(204).end();
  });

  /** Corrects a name the member has confirmed. */
  r.patch("/admin/reviews/:id/name", admin, async (req, res) => {
    const id = parse(Id, req.params.id);
    if (!(await correctName(pool, id, parse(NameBody, req.body).name))) throw conflict("The member hasn't confirmed a name yet.", "no_name");
    res.status(204).end();
  });

  // ───────────── feature switches (admin) ─────────────

  const flags = async (): Promise<FeatureFlags> => ({ aiConfigured, features: await featureFlags(pool) });

  r.get("/admin/features", admin, async (_req, res) => {
    res.json(await flags());
  });

  /** Takes effect on the next request; an answer already streaming finishes. */
  r.patch("/admin/features/:key", admin, async (req, res) => {
    const key = parse(FlagKeyParam, req.params.key);
    const { enabled } = parse(FlagPatch, req.body);
    await setFlag(pool, key, enabled, me(req).id);
    res.json(await flags());
  });

  // ───────────── problems, schedule, pins (admin + setter) ─────────────

  r.get("/admin/problems", staff, async (_req, res) => {
    res.json(await staffProblems(pool, today()));
  });

  r.get("/admin/tracks", staff, async (_req, res) => {
    res.json(await staffTracks(pool));
  });

  /** Daily picks and pins plus track weeks in [from, to]; default a week back to 8 weeks ahead. */
  r.get("/admin/schedule", staff, async (req, res) => {
    const q = parse(ScheduleQuery, req.query);
    const t = today();
    const from = q.from ?? addDays(t, -7);
    const to = q.to ?? addDays(t, 56);
    if (to < from) throw badRequest("`to` is before `from`.");
    if (addDays(from, MAX_SCHEDULE_DAYS) < to) throw badRequest(`At most ${MAX_SCHEDULE_DAYS} days at a time.`);
    const body: Schedule = {
      from, to, today: t,
      days: await scheduleDays(pool, from, to),
      weeks: await trackWeeks(pool, from, to),
      preview: to >= t ? await previewPicks(pool, from > t ? from : t, to) : [],
      bank: await bankDepth(pool),
    };
    res.json(body);
  });

  /** Pin a daily problem to a future day (replaces an earlier pin there). */
  r.put("/admin/schedule/days/:day", staff, async (req, res) => {
    const day = parse(Day, req.params.day);
    const { slug } = parse(PinBody, req.body);
    if (day <= today()) throw notFuture("That day's problem");
    const result = await pinDay(pool, { day, slug, userId: me(req).id });
    if (result === "missing") throw notFound("No such problem.");
    if (result === "not_daily") throw badRequest("Track problems can't be the daily problem.", "not_daily");
    if (result === "retired") throw badRequest("This problem is retired.", "retired");
    res.json((await scheduleDays(pool, day, day))[0]);
  });

  r.delete("/admin/schedule/days/:day", staff, async (req, res) => {
    const day = parse(Day, req.params.day);
    if (day <= today()) throw notFuture("That day's problem");
    if (!(await unpinDay(pool, day))) throw notFound("Nothing is pinned on that day.");
    res.status(204).end();
  });

  // ───────────── track weeks (admin) ─────────────

  /** Run the track of `pattern` in the week starting on this Monday (replaces what was there). */
  r.put("/admin/schedule/weeks/:weekStart", admin, async (req, res) => {
    const weekStart = parse(Monday, req.params.weekStart);
    const { pattern } = parse(WeekBody, req.body);
    if (weekStart <= today()) throw notFuture("That week");
    const week = await scheduleWeek(pool, weekStart, pattern);
    if (!week) throw new HttpError(404, "no_track", "There's no track for this pattern yet; import its ladder problems first.");
    res.json(week);
  });

  r.delete("/admin/schedule/weeks/:weekStart", admin, async (req, res) => {
    const weekStart = parse(Monday, req.params.weekStart);
    if (weekStart <= today()) throw notFuture("That week");
    if (!(await unscheduleWeek(pool, weekStart))) throw notFound("No track is scheduled that week.");
    res.status(204).end();
  });

  return r;
}
