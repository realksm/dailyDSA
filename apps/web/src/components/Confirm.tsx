// Themed replacement for window.confirm() and prompt(). `const ask = useConfirm(); if (!(await ask({...}))) return;`
// and `const askText = useAskText(); const name = await askText({..., input: {...} }); if (name === null) return;`
// One native <dialog> for the whole app: it gives us the top layer, a focus trap and Esc for free.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";

export type ConfirmOptions = {
  title: string;
  body?: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  /** Destructive: red confirm button, and focus starts on Cancel. */
  danger?: boolean;
};

export type AskTextOptions = ConfirmOptions & {
  input: { label: string; value?: string; minLength?: number; maxLength: number; multiline?: boolean };
};

type Ask = (o: ConfirmOptions) => Promise<boolean>;
/** The trimmed text, or null when it was cancelled. Never empty. */
type AskText = (o: AskTextOptions) => Promise<string | null>;

const ConfirmCtx = createContext<{ ask: Ask; askText: AskText }>({ ask: () => Promise.resolve(false), askText: () => Promise.resolve(null) });

export const useConfirm = () => useContext(ConfirmCtx).ask;
export const useAskText = () => useContext(ConfirmCtx).askText;

export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [req, setReq] = useState<(ConfirmOptions & Partial<AskTextOptions>) | null>(null);
  const [text, setText] = useState("");
  const resolver = useRef<((ok: boolean) => void) | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);

  const ask = useCallback<Ask>((o) => {
    resolver.current?.(false); // a newer question replaces an unanswered one
    return new Promise<boolean>((resolve) => {
      resolver.current = resolve;
      setReq(o);
    });
  }, []);

  // The answer is read at the moment of confirming, through the ref the field keeps up to date.
  const typed = useRef("");
  const askText = useCallback<AskText>((o) => {
    typed.current = o.input.value ?? "";
    setText(typed.current);
    return ask(o).then((ok) => (ok ? typed.current.trim() : null));
  }, [ask]);
  const type = (v: string) => {
    typed.current = v;
    setText(v);
  };
  const asks = useMemo(() => ({ ask, askText }), [ask, askText]);

  const finish = (ok: boolean) => {
    resolver.current?.(ok);
    resolver.current = null;
    dialog.current?.close();
    setReq(null);
  };

  useEffect(() => {
    const d = dialog.current;
    if (req && d && !d.open) d.showModal();
  }, [req]);

  return (
    <ConfirmCtx.Provider value={asks}>
      {children}
      <dialog
        ref={dialog}
        className="confirm"
        aria-labelledby="confirm-title"
        aria-describedby={req?.body ? "confirm-body" : undefined}
        onCancel={(e) => {
          e.preventDefault();
          finish(false);
        }}
        // The dialog itself has no padding, so a click whose target is the dialog landed on the backdrop.
        // Not with a text field: selecting text and letting go outside would throw away what was typed.
        onClick={(e) => !req?.input && e.target === e.currentTarget && finish(false)}
      >
        {req && (
          <form
            className="confirm-inner"
            onSubmit={(e) => {
              e.preventDefault();
              finish(true);
            }}
          >
            <h2 id="confirm-title">{req.title}</h2>
            {req.body && <div id="confirm-body" className="confirm-body">{req.body}</div>}
            {req.input && (
              <label className="field" style={{ marginTop: 8 }}>
                <span>{req.input.label}</span>
                {req.input.multiline
                  ? <textarea required rows={3} maxLength={req.input.maxLength} value={text} onChange={(e) => type(e.target.value)} style={{ fontFamily: "inherit", fontSize: 14 }} />
                  : <input required minLength={req.input.minLength} maxLength={req.input.maxLength} value={text} onChange={(e) => type(e.target.value)} />}
              </label>
            )}
            <div className="confirm-actions">
              <button type="button" className="btn" onClick={() => finish(false)} autoFocus={req.danger && !req.input}>
                {req.cancelLabel ?? "Cancel"}
              </button>
              <button type="submit" className={`btn ${req.danger ? "btn-bad" : "btn-primary"}`} autoFocus={!req.danger && !req.input} disabled={!!req.input && !text.trim()}>
                {req.confirmLabel ?? "OK"}
              </button>
            </div>
          </form>
        )}
      </dialog>
    </ConfirmCtx.Provider>
  );
}
