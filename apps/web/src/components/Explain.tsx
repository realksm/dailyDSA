// "Explain this failure" (PLAN §14.2): a button under a failing verdict that streams the AI's
// explanation in. Before the member's first use the server asks for the one-time notice (409
// ai_notice); the themed confirm dialog shows it. Leaving the page cancels the request.
import { useEffect, useRef, useState } from "react";
import type { SubmissionView } from "@dailydsa/shared";
import { ApiErr, errorMessage, streamExplain } from "../api";
import { useConfirm } from "./Confirm";
import { Icon } from "./Icon";
import { Markdown } from "./Markdown";
import { Notice, Spinner } from "./ui";

type State = "idle" | "wait" | "stream" | "done" | "error";

export function Explain({ sub }: { sub: SubmissionView }) {
  const ask = useConfirm();
  const [state, setState] = useState<State>("idle");
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [fallback, setFallback] = useState(false);
  const ctl = useRef<AbortController | null>(null);
  useEffect(() => () => ctl.current?.abort(), []);

  if (!sub.explainable) return null;

  async function run(acceptNotice = false): Promise<void> {
    ctl.current?.abort();
    const ac = new AbortController();
    ctl.current = ac;
    setState("wait");
    setText("");
    setError(null);
    setFallback(false);
    let ended = false;
    try {
      await streamExplain(sub.id, acceptNotice ? { acceptNotice: true } : {}, (event, data) => {
        if (event === "text") {
          setText((t) => t + (data as string));
          setState("stream");
        } else if (event === "reset") {
          setText(""); // the answer didn't pass the site's check; a new one follows
          setState("wait");
        } else if (event === "done") {
          ended = true;
          setFallback((data as { fallback: boolean }).fallback);
          setState("done");
        } else if (event === "error") {
          ended = true;
          setError((data as { message: string }).message);
          setState("error");
        }
      }, ac.signal);
      if (!ended && !ac.signal.aborted) {
        setError("The explanation was cut off. Try again.");
        setState("error");
      }
    } catch (e) {
      if (ac.signal.aborted) return;
      if (e instanceof ApiErr && e.code === "ai_notice") {
        setState("idle");
        const ok = await ask({ title: "Before you use AI help", body: <p>{e.message}</p>, confirmLabel: "Explain it" });
        if (ok) return run(true);
        return;
      }
      setError(errorMessage(e));
      setState("error");
    }
  }

  if (state === "idle") {
    return (
      <div className="explain">
        <button type="button" className="btn btn-sm" onClick={() => void run()}>
          <Icon name="hint" /> Explain this failure
        </button>
      </div>
    );
  }
  return (
    <div className="explain">
      <div className="explain-box" aria-live="polite" aria-busy={state === "wait" || state === "stream"}>
        <div className="hint-k">AI explanation</div>
        {state === "wait" && <Spinner label="Reading your code and the failing test…" />}
        {text && <div className="explain-text"><Markdown>{text}</Markdown></div>}
        {state === "error" && (
          <div className="row" style={{ gap: 12 }}>
            <Notice tone="warn">{error}</Notice>
            <button type="button" className="link-btn small" onClick={() => void run()}>Try again</button>
          </div>
        )}
        {state === "done" && !fallback && <p className="muted small explain-foot">Written by AI from the judge's data. It can be wrong.</p>}
      </div>
    </div>
  );
}
