// The members' Certifications tab (PLAN §16.5): GET /api/features, GET /api/programme, POST /api/programme/referral,
// the final test: POST /api/programme/test/start|finish, and the review: POST /api/programme/review/name|again.
import { Router, type RequestHandler } from "express";
import type pg from "pg";
import { z } from "zod";
import type { SiteFeatures } from "@dailydsa/shared";
import { me, requireUser } from "../auth.js";
import { conflict, notFound, parse } from "../errors.js";
import { finishTest, startTest } from "../final-test.js";
import { istDate } from "../ist.js";
import { certificationsOn, claimReferral, programmeView } from "../programme.js";
import { askAgain, confirmName } from "../review.js";
import { CertificateName } from "./certificate-name.js";

const NameBody = z.object({ name: CertificateName });
const ReferralBody = z.object({ code: z.string().trim().toUpperCase().min(1).max(64) });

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
    res.json(await programmeView(pool, { userId: me(req).id, today: istDate(now()), now: now(), contact }));
  });

  /** Starts the clock and picks the problems. 409 `test_not_ready` unless the view says "ready". */
  r.post("/programme/test/start", requireUser, on, async (req, res) => {
    if (!(await startTest(pool, { userId: me(req).id, today: istDate(now()), now: now() }))) {
      throw conflict("The final test can't be started now. Reload the page to see why.", "test_not_ready");
    }
    res.json(await programmeView(pool, { userId: me(req).id, today: istDate(now()), now: now(), contact }));
  });

  /** Ends the running test early; nothing to end is fine (the time may just have run out). */
  r.post("/programme/test/finish", requireUser, async (req, res) => {
    await finishTest(pool, me(req).id, now());
    res.status(204).end();
  });

  /** The name for the certificate, once: after this only an admin can correct it. */
  r.post("/programme/review/name", requireUser, on, async (req, res) => {
    if (!(await confirmName(pool, me(req).id, parse(NameBody, req.body).name, now()))) {
      throw conflict("The name can't be set now: it is already confirmed, or something is still missing.", "name_closed");
    }
    res.json(await programmeView(pool, { userId: me(req).id, today: istDate(now()), now: now(), contact }));
  });

  /** After a review was sent back: back into the queue. */
  r.post("/programme/review/again", requireUser, on, async (req, res) => {
    if (!(await askAgain(pool, me(req).id, now()))) throw conflict("There is no review to ask again for.", "not_returned");
    res.json(await programmeView(pool, { userId: me(req).id, today: istDate(now()), now: now(), contact }));
  });

  r.post("/programme/referral", requireUser, on, async (req, res) => {
    await claimReferral(pool, me(req).id, parse(ReferralBody, req.body).code);
    res.status(204).end();
  });

  return r;
}
