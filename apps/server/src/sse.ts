// What the AI routes share: the one-time notice and the event stream to the browser.
import type { Response } from "express";
import type pg from "pg";
import { AI_NOTICE } from "@dailydsa/shared";
import type { AiEvent } from "./ai.js";
import { conflict } from "./errors.js";

/** 409 `ai_notice` until the member has accepted that AI help sends their code to an outside provider. */
export async function requireAiNotice(pool: pg.Pool, userId: number, accept: boolean | undefined): Promise<void> {
  const r = await pool.query<{ ai_notice_at: Date | null }>("SELECT ai_notice_at FROM users WHERE id = $1", [userId]);
  if (r.rows[0]?.ai_notice_at) return;
  if (!accept) throw conflict(AI_NOTICE, "ai_notice");
  await pool.query("UPDATE users SET ai_notice_at = now() WHERE id = $1 AND ai_notice_at IS NULL", [userId]);
}

/** Runs `work` with a sender and a signal that aborts when the browser goes away (PLAN §14.1), then ends the response. */
export async function eventStream<Done>(
  res: Response,
  logError: (e: unknown) => void,
  work: (send: (e: AiEvent<Done>) => void, signal: AbortSignal) => Promise<void>,
): Promise<void> {
  res.writeHead(200, { "content-type": "text/event-stream; charset=utf-8", "cache-control": "no-cache, no-transform", "x-accel-buffering": "no" });
  res.flushHeaders();
  const ac = new AbortController();
  res.on("close", () => {
    if (!res.writableFinished) ac.abort(new Error("the browser disconnected"));
  });
  const send = (e: AiEvent<Done>) => {
    if (!res.writableEnded) res.write(`event: ${e.event}\ndata: ${JSON.stringify(e.data)}\n\n`);
  };
  try {
    await work(send, ac.signal);
  } catch (e) {
    logError(e);
    send({ event: "error", data: { code: "internal", message: "Something went wrong. Try again in a moment." } });
  }
  res.end();
}
