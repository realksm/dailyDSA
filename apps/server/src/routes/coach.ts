// The AI coach (PLAN §14.3): GET /api/problems/:slug/coach is the conversation, POST asks and streams the answer.
import { Router } from "express";
import type pg from "pg";
import { z } from "zod";
import type { Gateway } from "@dailydsa/llm";
import { COACH_MAX_MESSAGE, LANGS, type CoachDone, type CoachView } from "@dailydsa/shared";
import { recordAiHelp } from "../ai.js";
import { me, requireUser } from "../auth.js";
import { loadCoachContext, loadConversation, saveExchange, streamCoach } from "../coach.js";
import { conflict, HttpError, notFound, parse, tooManyRequests } from "../errors.js";
import { istDate } from "../ist.js";
import { RateLimiter } from "../rate-limit.js";
import { eventStream, requireAiNotice } from "../sse.js";
import { Slug } from "./problems.js";
import { Code } from "./submissions.js";

export const COACH_INTERVAL_MS = 3000;
const Body = z.object({
  message: z.string().trim().min(1, "Write a question first.").max(COACH_MAX_MESSAGE, `Questions are limited to ${COACH_MAX_MESSAGE} characters.`),
  lang: z.enum(LANGS),
  code: Code,
  acceptNotice: z.boolean().optional(),
});

export function coachRoutes({ pool, now, llm, logError, perDay }: { pool: pg.Pool; now: () => Date; llm: Gateway | null; logError: (e: unknown) => void; perDay: number }): Router {
  const r = Router();
  const limiter = new RateLimiter(1, COACH_INTERVAL_MS, () => now().getTime());
  /** Members with an answer on its way: one at a time, so the daily cap and the conversation's order hold. */
  const busy = new Set<number>();

  r.get("/problems/:slug/coach", requireUser, async (req, res) => {
    const user = me(req);
    const today = istDate(now());
    const ctx = await loadCoachContext(pool, parse(Slug, req.params.slug), user.id, today);
    if (!ctx) throw notFound("No such problem.");
    const off = !llm || !(await llm.enabled("coach"));
    const c = await loadConversation(pool, user.id, ctx.problemId, today);
    res.json({
      state: off ? "off" : ctx.open ? "open" : "locked",
      messages: c.messages.map(({ role, text, at }) => ({ role, text, at })),
      left: Math.max(0, perDay - c.asked),
      perDay,
    } satisfies CoachView);
  });

  r.post("/problems/:slug/coach", requireUser, async (req, res) => {
    const user = me(req);
    const slug = parse(Slug, req.params.slug);
    const { message, lang, code, acceptNotice } = parse(Body, req.body);
    const today = istDate(now());
    const ctx = await loadCoachContext(pool, slug, user.id, today);
    if (!ctx) throw notFound("No such problem.");
    if (!llm || !(await llm.enabled("coach"))) throw new HttpError(503, "ai_off", "AI help is switched off right now.");
    if (!ctx.open) throw new HttpError(403, "no_attempt", "Make one real attempt first: a Submit that compiles.");
    await requireAiNotice(pool, user.id, acceptNotice);
    if (busy.has(user.id)) throw conflict("The coach is still answering your last question.", "busy");
    busy.add(user.id);
    try {
      const { messages, asked } = await loadConversation(pool, user.id, ctx.problemId, today);
      if (asked >= perDay) throw new HttpError(429, "coach_limit", `That was today's last question on this problem (${perDay} a day). The coach is back tomorrow.`);
      if (!limiter.hit(String(user.id))) throw tooManyRequests(`One question every ${COACH_INTERVAL_MS / 1000} seconds, please.`);
      const question = { message, lang, code, history: messages.filter((m) => !m.fallback) };
      await eventStream<CoachDone>(res, logError, async (send, signal) => {
        const a = await streamCoach({ gateway: llm, ctx, question, signal, send });
        // Help counts as soon as some of it stayed on screen, also when the member closed the page half-way.
        if (a.shown) await recordAiHelp(pool, user.id, ctx.problemId);
        if (a.outcome === "failed") return;
        const fallback = a.outcome === "fallback";
        await saveExchange(pool, ctx, question, { text: a.text, fallback }, now());
        send({ event: "done", data: { fallback, left: Math.max(0, perDay - asked - 1) } });
      });
    } finally {
      busy.delete(user.id);
    }
  });

  return r;
}
