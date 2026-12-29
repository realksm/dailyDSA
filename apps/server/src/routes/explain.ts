// POST /api/submissions/:id/explain: Explain this failure (PLAN §14.2), streamed as server-sent events.
import { Router } from "express";
import type pg from "pg";
import { z } from "zod";
import type { Gateway } from "@dailydsa/llm";
import { me, requireUser } from "../auth.js";
import { badRequest, conflict, HttpError, notFound, parse, tooManyRequests } from "../errors.js";
import { COUNTS_AS_HELP, EXPLAINABLE, loadExplainContext, recordAiHelp, streamExplanation, type ExplainContext } from "../explain.js";
import { istDate } from "../ist.js";
import { RateLimiter } from "../rate-limit.js";
import { eventStream, requireAiNotice } from "../sse.js";

const Id = z.coerce.number().int().positive().max(2 ** 53);
const Body = z.object({ acceptNotice: z.boolean().optional() });
export const EXPLAIN_INTERVAL_MS = 5000;

/** Whether `ctx` can be explained now; shared with GET /api/submissions/:id (its Explain button). */
export async function canExplain(llm: Gateway | null, ctx: ExplainContext | undefined): Promise<boolean> {
  return !!(llm && ctx && ctx.status === "done" && ctx.verdict && EXPLAINABLE.includes(ctx.verdict) && (await llm.enabled("explainer")));
}

export function explainRoutes({ pool, now, llm, logError }: { pool: pg.Pool; now: () => Date; llm: Gateway | null; logError: (e: unknown) => void }): Router {
  const r = Router();
  const limiter = new RateLimiter(1, EXPLAIN_INTERVAL_MS, () => now().getTime());

  r.post("/submissions/:id/explain", requireUser, async (req, res) => {
    const user = me(req);
    const id = parse(Id, req.params.id);
    const body = parse(Body, req.body ?? {});
    // Owner only; other people's submissions and unreleased problems are a plain 404.
    const ctx = await loadExplainContext(pool, id, user.id, istDate(now()));
    if (!ctx) throw notFound("No such submission.");
    if (!llm || !(await llm.enabled("explainer"))) throw new HttpError(503, "ai_off", "AI help is switched off right now.");
    if (ctx.status !== "done") throw conflict("This submission is still being judged.", "busy");
    if (!ctx.verdict || !EXPLAINABLE.includes(ctx.verdict)) throw badRequest("Only a failing Run or Submit can be explained.", "not_failing");

    await requireAiNotice(pool, user.id, body.acceptNotice);
    if (!limiter.hit(String(user.id))) throw tooManyRequests(`One explanation every ${EXPLAIN_INTERVAL_MS / 1000} seconds, please.`);

    const { verdict } = ctx;
    await eventStream<{ cached: boolean; fallback: boolean }>(res, logError, async (send, signal) => {
      const { explained } = await streamExplanation({ gateway: llm, ctx, signal, send });
      if (explained && COUNTS_AS_HELP.includes(verdict)) await recordAiHelp(pool, user.id, ctx.problemId);
    });
  });

  return r;
}
