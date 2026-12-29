// The member's side of the admin review (PLAN §16.3): the name for the certificate, the decision, and
// the certificate itself.
import { useState, type ReactNode } from "react";
import { CERTIFICATE_TITLE, type CertificateView, type ProgrammeView, type ReviewStatus } from "@dailydsa/shared";
import { api, errorMessage } from "../api";
import { useMe } from "../auth";
import { CertPaper } from "./CertPaper";
import { useConfirm } from "./Confirm";
import { Link } from "../router";
import { CopyButton, Field, LoadError, Notice, SkeletonRows, useLoad } from "./ui";

const pageUrl = (id: string) => `${window.location.origin}/certificates/${id}`;

/** LinkedIn's own "add a licence or certification" form, filled in. */
function linkedIn(c: CertificateView): string {
  const [year, month] = c.completedOn.split("-");
  return `https://www.linkedin.com/profile/add?${new URLSearchParams({
    startTask: "CERTIFICATION_NAME", name: CERTIFICATE_TITLE, organizationName: c.issuer,
    issueYear: year!, issueMonth: String(Number(month)), certUrl: pageUrl(c.id), certId: c.id,
  })}`;
}

/** The member's own certificate, large. */
export function OwnCertificate({ id }: { id: string }) {
  const c = useLoad(() => api.certificate(id), [id]);
  if (c.error) return <LoadError error={c.error} retry={c.reload} />;
  if (!c.data) return <SkeletonRows n={6} />;
  const valid = c.data.status === "valid";
  const pdf = <a className={`btn${valid ? "" : " btn-primary"}`} href={`/api/certificates/${id}/pdf`} download>Download PDF</a>;
  return (
    <section className="cert-section cert-own">
      <h2>Your certificate</h2>
      <p>{valid ? "Your work is approved. Anyone with the link can check this certificate." : "Your work is approved. The certificate is still marked as a sample: the business that issues it has to sign it first. The link stays the same, and you can add it to LinkedIn once it is signed."}</p>
      <CertPaper c={c.data} />
      <div className="row row-wrap" style={{ gap: 12 }}>
        {valid && <a className="btn btn-primary" href={linkedIn(c.data)} target="_blank" rel="noopener noreferrer">Add to LinkedIn</a>}
        {pdf}
        <CopyButton className="btn" text={pageUrl(id)} label="Copy link" />
        <Link className="btn" to={`/certificates/${id}`}>Open public page</Link>
      </div>
      <p className="muted small">If the name is wrong, ask an admin to correct it.</p>
    </section>
  );
}

/** `steps`: the line of programme steps, shown in whichever card is on top. */
export function ReviewCard({ r, onView, steps }: { r: ReviewStatus; onView: (v: ProgrammeView) => void; steps: ReactNode }) {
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
  const returned = r.state === "returned";
  // The shadow marks something to act on; while the admin has it, there is nothing.
  const toDo = returned || (r.state === "waiting" && !r.name);

  return (
    <section className={`card card-pad cert-section${toDo ? " card-hero" : ""}`}>
      {steps}
      <h2>{r.certificate?.revoked ? "Your certificate was revoked" : r.state === "approved" ? "Your work is approved" : returned ? "Your review was sent back" : "Your work is waiting for review"}</h2>
      <div className="stack" style={{ gap: 16 }}>
        {r.certificate?.revoked && <Notice><span style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{r.certificate.revoked.reason}</span></Notice>}
        {r.state === "waiting" && <p>You have met every requirement. An admin now looks at your solutions, your test, and the hints and AI help you used.{!r.name && " Confirm your name below: it is needed before the approval."}</p>}
        {returned && (
          <>
            <Notice tone="warn"><span style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{r.reason}</span></Notice>
            <p>When you have dealt with this, ask for another review.{!r.name && " You can confirm your name now or while you wait."}</p>
            <div><button className="btn btn-primary" disabled={busy} onClick={() => void act(api.askReviewAgain)}>Ask for another review</button></div>
          </>
        )}
        {r.name ? <p>Name for the certificate: <strong>{r.name}</strong> <span className="muted small">If it is wrong, ask an admin to correct it.</span></p> : (
          <form className="inline-form" onSubmit={(e) => { e.preventDefault(); void confirmName(); }}>
            <div style={{ flex: "1 1 260px", maxWidth: 420 }}>
              <Field label="Your full name, as it should be on the certificate" value={name} onChange={(e) => setName(e.target.value)} required minLength={2} maxLength={80} autoComplete="name" />
            </div>
            <button className={`btn${returned ? "" : " btn-primary"}`} disabled={busy}>Confirm name</button>
          </form>
        )}
        {error && <Notice>{error}</Notice>}
      </div>
    </section>
  );
}
