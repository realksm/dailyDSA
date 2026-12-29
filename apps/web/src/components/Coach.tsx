// The Coach tab (PLAN §14.3): a conversation that asks one question at a time. It sees the editor's
// code and the latest result, so nothing has to be pasted.
import { useEffect, useRef, type KeyboardEvent } from "react";
import { COACH_MAX_MESSAGE, type Lang, type ProblemView } from "@dailydsa/shared";
import type { CoachState } from "../coach";
import { useConfirm } from "./Confirm";
import { Markdown } from "./Markdown";
import { Notice, Spinner } from "./ui";

const STARTERS = ["Why does my code fail?", "Is my approach fast enough?", "Give me a small example to try by hand."];

export function CoachPanel({ p, coach, lang, code }: { p: ProblemView; coach: CoachState; lang: Lang; code: string }) {
  const confirm = useConfirm();
  const end = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLTextAreaElement>(null);
  const { view, live, error, draft, setDraft } = coach;
  const count = view?.messages.length ?? 0;
  const open = view?.state === "open";
  // Keep the newest message and the box in view.
  useEffect(() => {
    if (open && (count > 0 || live)) end.current?.scrollIntoView({ block: "nearest" });
  }, [open, count, live, error]);

  if (!view) return <Spinner label="Opening the conversation…" />;
  if (view.state !== "open") {
    return (
      <div className="stack-sm">
        <h2>Coach</h2>
        <p className="muted">
          {view.state === "off"
            ? "AI help is switched off right now."
            : "The coach opens after your first real attempt: a Submit that compiles. Then it can ask you the right questions about your own code."}
        </p>
      </div>
    );
  }

  async function send() {
    const notice = await coach.ask(lang, code);
    if (!notice) return;
    if (await confirm({ title: "Before you use AI help", body: <p>{notice}</p>, confirmLabel: "Ask the coach" })) await coach.ask(lang, code, true);
  }
  const onKey = (e: KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      void send();
    }
  };
  const secret = p.kind === "daily" && !p.solutionsUnlocked;

  return (
    <section className="coach" aria-labelledby="coach-h">
      <h2 id="coach-h">Coach</h2>
      <p className="muted small">
        It sees your editor and your latest result, and answers with one question or nudge at a time. No code
        {secret ? ", and it won't name or confirm the pattern." : "."}
      </p>
      {count === 0 && !live && (
        <div className="coach-starters">
          {STARTERS.map((s) => (
            <button key={s} type="button" className="btn btn-sm" onClick={() => { setDraft(s); box.current?.focus(); }}>{s}</button>
          ))}
        </div>
      )}
      <ol className="coach-log" aria-live="polite" aria-busy={live !== null}>
        {view.messages.map((m, i) => <Bubble key={i} role={m.role} text={m.text} />)}
        {live && <Bubble role="user" text={live.question} />}
        {live && (live.text ? <Bubble role="assistant" text={live.text} /> : <li><Spinner label="Thinking about your code…" /></li>)}
      </ol>
      {error && <Notice tone="warn">{error}</Notice>}
      {view.left > 0 || live ? (
        <form className="coach-form" onSubmit={(e) => { e.preventDefault(); void send(); }}>
          <textarea
            ref={box}
            aria-label="Your question to the coach"
            placeholder="What are you stuck on?"
            rows={2}
            maxLength={COACH_MAX_MESSAGE}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={onKey}
          />
          <button type="submit" className="btn btn-primary btn-sm" disabled={!draft.trim() || live !== null}>Ask</button>
        </form>
      ) : (
        <Notice tone="info">That was today's last question on this problem ({view.perDay} a day). The coach is back tomorrow.</Notice>
      )}
      <p className="muted small">
        Written by AI; it can be wrong.{view.left > 0 && view.left <= 5 ? ` ${view.left} question${view.left === 1 ? "" : "s"} left today.` : ""}
        {p.status !== "solved" && " Asking marks the problem \"solved with AI help\" in your history."}
      </p>
      <div ref={end} />
    </section>
  );
}

function Bubble({ role, text }: { role: "user" | "assistant"; text: string }) {
  return (
    <li className={`coach-msg coach-${role}`}>
      <div className="hint-k">{role === "user" ? "You" : "Coach"}</div>
      {role === "user" ? <p className="coach-q">{text}</p> : <div className="explain-text"><Markdown>{text}</Markdown></div>}
    </li>
  );
}
