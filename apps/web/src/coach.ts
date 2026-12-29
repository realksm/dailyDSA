// The coach's conversation (PLAN §14.3). It lives in the problem page, not in the tab, so switching to
// the statement while an answer streams in doesn't cut it off. Leaving the page does.
import { useCallback, useEffect, useRef, useState } from "react";
import type { CoachDone, CoachView, Lang } from "@dailydsa/shared";
import { api, ApiErr, errorMessage, streamCoach } from "./api";

export interface CoachState {
  /** null while loading, or when this problem has no coach (not released yet). */
  view: CoachView | null;
  /** The question being answered and the answer so far; null when idle. */
  live: { question: string; text: string } | null;
  error: string | null;
  draft: string;
  setDraft: (s: string) => void;
  /** Resolves to the AI notice's text when the member has to accept it first. */
  ask: (lang: Lang, code: string, acceptNotice?: boolean) => Promise<string | null>;
}

export function useCoach(slug: string, open: boolean): CoachState {
  const [view, setView] = useState<CoachView | null>(null);
  const [live, setLive] = useState<CoachState["live"]>(null);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const ctl = useRef<AbortController | null>(null);
  useEffect(() => () => ctl.current?.abort(), [slug]);

  // Again when the first real attempt opens it. A failure only means no Coach tab.
  useEffect(() => {
    let stop = false;
    api.coach(slug).then((v) => !stop && setView(v), () => !stop && setView(null));
    return () => {
      stop = true;
    };
  }, [slug, open]);

  const ask = useCallback(async (lang: Lang, code: string, acceptNotice = false): Promise<string | null> => {
    const question = draft.trim();
    if (!question || ctl.current) return null;
    const ac = new AbortController();
    ctl.current = ac;
    setError(null);
    setLive({ question, text: "" });
    setDraft("");
    let text = "";
    let done: CoachDone | null = null;
    let failed: string | null = null;
    let notice: string | null = null;
    try {
      await streamCoach(slug, { message: question, lang, code, ...(acceptNotice ? { acceptNotice } : {}) }, (event, data) => {
        if (event === "text") text += data as string;
        else if (event === "reset") text = ""; // the answer didn't pass the site's check; a new one follows
        else if (event === "done") done = data as CoachDone;
        else if (event === "error") failed = (data as { message: string }).message;
        setLive({ question, text });
      }, ac.signal);
      if (!done) failed ??= "The answer was cut off. Try again.";
    } catch (e) {
      if (e instanceof ApiErr && e.code === "ai_notice") notice = e.message;
      else failed = errorMessage(e);
    }
    ctl.current = null;
    if (ac.signal.aborted) return null;
    const end = done as CoachDone | null;
    if (end) {
      const at = new Date().toISOString();
      setView((v) => v && { ...v, left: end.left, messages: [...v.messages, { role: "user", text: question, at }, { role: "assistant", text, at }] });
    } else {
      setDraft((d) => d || question); // nothing was stored: hand the question back
      setError(failed);
    }
    setLive(null);
    return notice;
  }, [slug, draft]);

  return { view, live, error, draft, setDraft, ask };
}
