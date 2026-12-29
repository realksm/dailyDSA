// What the public landing page needs: which optional features are on, and requests for an invite.
// The admin side of those requests (list, send, delete) is here too.
import { Router } from "express";
import type pg from "pg";
import type { Gateway } from "@dailydsa/llm";
import { z } from "zod";
import type { InviteSent, LandingFeatures } from "@dailydsa/shared";
import { me, requireRole } from "../auth.js";
import type { Config } from "../config.js";
import { notFound, parse, tooManyRequests } from "../errors.js";
import { deleteInviteRequest, giveInvite, inviteMail, inviteRequests, requestInvite } from "../invite-requests.js";
import type { Mailer } from "../mailer.js";
import { certificationsOn } from "../programme.js";
import { RateLimiter } from "../rate-limit.js";

const HOUR = 3_600_000;
const Id = z.coerce.number().int().positive().max(2 ** 31 - 1);
const RequestBody = z.object({
  name: z.string().trim().min(1, "Enter your name.").max(80, "Use 80 characters or fewer."),
  email: z.string().trim().max(254).pipe(z.email("Enter a valid email address.")),
  note: z.string().trim().max(500, "Use 500 characters or fewer.").default(""),
  certificate: z.boolean().default(false),
  /** Hidden from people; only bots fill it in. */
  website: z.string().max(500).default(""),
});

export interface LandingDeps {
  pool: pg.Pool;
  config: Config;
  mailer: Mailer;
  llm: Gateway | null;
  logError: (err: unknown) => void;
}

export function landingRoutes({ pool, config, mailer, llm, logError }: LandingDeps): Router {
  const r = Router();
  const admin = requireRole("admin");
  const perIp = new RateLimiter(5, HOUR);
  const everyone = new RateLimiter(200, 24 * HOUR); // nobody can fill the table from many addresses

  r.get("/landing", async (_req, res) => {
    const [certifications, explainer] = await Promise.all([certificationsOn(pool), llm ? llm.enabled("explainer") : false]);
    const body: LandingFeatures = { certifications, explainer };
    res.json(body);
  });

  /** Always 204: the answer never says whether the email is known. */
  r.post("/invite-requests", async (req, res) => {
    const { website, ...body } = parse(RequestBody, req.body);
    if (!perIp.hit(req.ip ?? "?") || !everyone.hit("all")) throw tooManyRequests("Too many requests. Please try again later.");
    if (!website) await requestInvite(pool, body);
    res.status(204).end();
  });

  r.get("/admin/invite-requests", admin, async (_req, res) => {
    res.json(await inviteRequests(pool));
  });

  /** Makes the code and emails the link. If the mail fails the code stays, so the admin can send the link by hand. */
  r.post("/admin/invite-requests/:id/send", admin, async (req, res) => {
    const request = await giveInvite(pool, parse(Id, req.params.id), me(req).id);
    if (!request) throw notFound("No such request.");
    const next = request.certificate && (await certificationsOn(pool)) ? "&next=%2Fcertifications" : "";
    const link = `${config.appUrl}/welcome?code=${encodeURIComponent(request.code!)}${next}`;
    let emailed = true;
    try {
      await mailer.send(inviteMail(request.email, request.name, request.code!, link));
    } catch (e) {
      emailed = false;
      logError(e);
    }
    const body: InviteSent = { request, link, emailed };
    res.json(body);
  });

  r.delete("/admin/invite-requests/:id", admin, async (req, res) => {
    if (!(await deleteInviteRequest(pool, parse(Id, req.params.id)))) throw notFound("No such request.");
    res.status(204).end();
  });

  return r;
}
