// Checking a certificate (PLAN §16.7): GET /api/certificates/:id, /:id/pdf and /:id/qr.svg. No login, and they work with
// the Certifications switch off. Search engines are told to stay away.
import { Router } from "express";
import type pg from "pg";
import { SAMPLE_CERTIFICATE } from "@dailydsa/shared";
import { certificatePdf, certificateQr } from "../certificate-pdf.js";
import { certificate } from "../certificates.js";
import type { Config } from "../config.js";
import { HttpError, notFound } from "../errors.js";

export function certificateRoutes({ pool, config }: { pool: pg.Pool; config: Config }): Router {
  const r = Router();
  const url = (id: string) => `${config.appUrl}/certificates/${id}`;
  const find = async (raw: string) => {
    const id = raw.trim().toUpperCase();
    const c = id === SAMPLE_CERTIFICATE.id ? SAMPLE_CERTIFICATE : await certificate(pool, id, config.issuer);
    if (!c) throw notFound("There is no certificate with this ID.");
    return c;
  };
  r.use("/certificates", (_req, res, next) => {
    res.setHeader("X-Robots-Tag", "noindex, nofollow");
    res.setHeader("Cache-Control", "no-store"); // it can be revoked at any time
    next();
  });
  r.get("/certificates/:id", async (req, res) => {
    res.json(await find(req.params.id));
  });
  r.get("/certificates/:id/pdf", async (req, res) => {
    const c = await find(req.params.id);
    if (c.status === "revoked") throw new HttpError(410, "revoked", "This certificate was revoked.");
    const pdf = await certificatePdf(c, url(c.id));
    res.setHeader("Content-Disposition", `attachment; filename="${c.id}.pdf"`);
    res.type("pdf").send(pdf);
  });
  r.get("/certificates/:id/qr.svg", async (req, res) => {
    res.type("svg").send(await certificateQr(url((await find(req.params.id)).id)));
  });
  return r;
}
