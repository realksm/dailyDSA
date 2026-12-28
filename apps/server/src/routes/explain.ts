// POST /api/submissions/:id/explain: Explain this failure (PLAN §14.2), streamed as server-sent events.
import { Router } from "express";
import type pg from "pg";
import { z } from "zod";
import type { Gateway } from "@dailydsa/llm";
import { AI_NOTICE } from "@dailydsa/shared";
import { me, requireUser } from "../auth.js";
import { badRequest, conflict, HttpError, notFound, parse, tooManyRequests } from "../errors.js";
import { COUNTS_AS_HELP, EXPLAINABLE, loadExplainContext, recordAiHelp, streamExplanation, type ExplainContext, type ExplainEvent } from "../explain.js";
import { istDate } from "../ist.js";
import { RateLimiter } from "../rate-limit.js";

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

    const notice = await pool.query<{ ai_notice_at: Date | null }>("SELECT ai_notice_at FROM users WHERE id = $1", [user.id]);
    if (!notice.rows[0]?.ai_notice_at) {
      if (!body.acceptNotice) throw conflict(AI_NOTICE, "ai_notice");
      await pool.query("UPDATE users SET ai_notice_at = now() WHERE id = $1 AND ai_notice_at IS NULL", [user.id]);
    }
    if (!limiter.hit(String(user.id))) throw tooManyRequests(`One explanation every ${EXPLAIN_INTERVAL_MS / 1000} seconds, please.`);

    res.writeHead(200, { "content-type": "text/event-stream; charset=utf-8", "cache-control": "no-cache, no-transform", "x-accel-buffering": "no" });
    res.flushHeaders();
    // The browser going away cancels the model call (PLAN §14.1).
    const ac = new AbortController();
    res.on("close", () => {
      if (!res.writableFinished) ac.abort(new Error("the browser disconnected"));
    });
    const send = (e: ExplainEvent) => {
      if (!res.writableEnded) res.write(`event: ${e.event}\ndata: ${JSON.stringify(e.data)}\n\n`);
    };
    try {
      const { explained } = await streamExplanation({ gateway: llm, ctx, signal: ac.signal, send });
      if (explained && COUNTS_AS_HELP.includes(ctx.verdict)) await recordAiHelp(pool, user.id, ctx.problemId);
    } catch (e) {
      logError(e);
      send({ event: "error", data: { code: "internal", message: "Something went wrong. Try again in a moment." } });
    }
    res.end();
  });

  return r;
}
