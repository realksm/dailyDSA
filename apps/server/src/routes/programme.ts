// The members' Certifications tab (PLAN §16.5): GET /api/features, GET /api/programme, POST /api/programme/referral.
import { Router, type RequestHandler } from "express";
import type pg from "pg";
import { z } from "zod";
import type { SiteFeatures } from "@dailydsa/shared";
import { me, requireUser } from "../auth.js";
import { notFound, parse } from "../errors.js";
import { istDate } from "../ist.js";
import { certificationsOn, claimReferral, programmeView } from "../programme.js";

const ReferralBody = z.object({ code: z.string().regex(/^[A-Za-z0-9_-]{4,32}$/, "Not a referral code.") });

export function programmeRoutes({ pool, now, contact }: { pool: pg.Pool; now: () => Date; contact: string | null }): Router {
  const r = Router();

  /** Which optional tabs the navigation shows. */
  r.get("/features", requireUser, async (_req, res) => {
    const body: SiteFeatures = { certifications: await certificationsOn(pool) };
    res.json(body);
  });

  const on: RequestHandler = async (_req, _res, next) => {
    if (!(await certificationsOn(pool))) throw notFound("Certifications aren't open.");
    next();
  };

  r.get("/programme", requireUser, on, async (req, res) => {
    res.json(await programmeView(pool, { userId: me(req).id, today: istDate(now()), contact }));
  });

  r.post("/programme/referral", requireUser, on, async (req, res) => {
    await claimReferral(pool, me(req).id, parse(ReferralBody, req.body).code);
    res.status(204).end();
  });

  return r;
}
