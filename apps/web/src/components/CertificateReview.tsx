// The member's side of the admin review (PLAN §16.3): the name for the certificate, and the decision.
import { useState } from "react";
import type { ProgrammeView, ReviewStatus } from "@dailydsa/shared";
import { api, errorMessage } from "../api";
import { useMe } from "../auth";
import { useConfirm } from "./Confirm";
import { Field, Notice } from "./ui";

export function ReviewCard({ r, onView }: { r: ReviewStatus; onView: (v: ProgrammeView) => void }) {
  const ask = useConfirm();
  const me = useMe();
  const [name, setName] = useState(me.name);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function act(fn: () => Promise<ProgrammeView>) {
    setBusy(true);
    setError(null);
    try {
      onView(await fn());
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }
  const confirmName = async () => {
    const clean = name.trim().replace(/\s+/g, " ");
    const ok = await ask({ title: "Use this name?", body: `The certificate will be made out to “${clean}”. You can't change it yourself after this.`, confirmLabel: "Use this name", cancelLabel: "Not yet" });
    if (ok) await act(() => api.confirmCertificateName(clean));
  };

  return (
    <section className="card card-pad cert-section">
      <h2>{r.state === "approved" ? "Your work is approved" : r.state === "returned" ? "Your review was sent back" : "Your work is waiting for review"}</h2>
      <div className="stack" style={{ gap: 16 }}>
        {r.state === "approved" && <p>Certificate coming: it will appear on this page when it is ready.</p>}
        {r.state === "waiting" && <p>You have met every requirement. An admin now looks at your solutions, your test, and the hints and AI help you used.{!r.name && " Confirm your name below: it is needed before the approval."}</p>}
        {r.state === "returned" && (
          <>
            <Notice tone="warn"><span style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{r.reason}</span></Notice>
            <p>When you have dealt with this, ask for another review.</p>
          </>
        )}
        {r.name ? <p>Name for the certificate: <strong>{r.name}</strong> <span className="muted small">If it is wrong, ask an admin to correct it.</span></p> : (
          <form className="inline-form" onSubmit={(e) => { e.preventDefault(); void confirmName(); }}>
            <div style={{ flex: "1 1 260px", maxWidth: 420 }}>
              <Field label="Your full name, as it should be on the certificate" value={name} onChange={(e) => setName(e.target.value)} required minLength={2} maxLength={80} autoComplete="name" />
            </div>
            <button className="btn btn-primary" disabled={busy}>Confirm name</button>
          </form>
        )}
        {r.state === "returned" && <div><button className="btn btn-primary" disabled={busy} onClick={() => void act(api.askReviewAgain)}>Ask for another review</button></div>}
        {error && <Notice>{error}</Notice>}
      </div>
    </section>
  );
}
