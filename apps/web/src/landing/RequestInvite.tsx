// "Request an invite" in the closing card. An admin reads the requests under Admin → Invite codes and sends a code.
import { useRef, useState, type FormEvent } from "react";
import { api, ApiErr, errorMessage } from "../api";

export function RequestInvite({ certifications, certificate, onCertificate }: { certifications: boolean; certificate: boolean; onCertificate: (v: boolean) => void }) {
  const [form, setForm] = useState({ name: "", email: "", note: "", website: "" });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<unknown>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm({ ...form, [k]: e.target.value });
  const fieldErr = (name: string) => (err instanceof ApiErr ? err.field(name) : undefined);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setErr(null);
    try {
      await api.requestInvite({ ...form, certificate: certifications && certificate });
      setSentTo(form.email.trim());
    } catch (e) {
      setErr(e);
      requestAnimationFrame(() => formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
    } finally {
      setBusy(false);
    }
  }

  if (sentTo) {
    return (
      <div id="invite" className="lp-request" tabIndex={-1} role="status">
        <h3>Request sent.</h3>
        <p>An admin reads every request. If there's a place, your code goes to <b>{sentTo}</b>.</p>
      </div>
    );
  }
  const field = (name: "name" | "email" | "note", label: string, input: (p: { "aria-invalid"?: true; "aria-describedby"?: string }) => React.ReactNode) => {
    const e = fieldErr(name);
    return (
      <label className="field">
        <span>{label}</span>
        {input(e ? { "aria-invalid": true, "aria-describedby": `ri-${name}-err` } : {})}
        {e && <span className="err" id={`ri-${name}-err`}>{e}</span>}
      </label>
    );
  };
  const fieldless = err !== null && !["name", "email", "note"].some(fieldErr);
  return (
    <form id="invite" className="lp-request" tabIndex={-1} ref={formRef} onSubmit={submit} aria-labelledby="request-title">
      <h3 id="request-title">Request an invite</h3>
      {field("name", "Name", (p) => <input type="text" name="name" autoComplete="name" required maxLength={80} value={form.name} onChange={set("name")} {...p} />)}
      {field("email", "Email", (p) => <input type="email" name="email" autoComplete="email" required maxLength={254} value={form.email} onChange={set("email")} {...p} />)}
      {field("note", "Anything we should know? (optional)", (p) => <textarea name="note" rows={2} maxLength={500} value={form.note} onChange={set("note")} {...p} />)}
      {certifications && (
        <label className="check-row"><input type="checkbox" checked={certificate} onChange={(e) => onCertificate(e.target.checked)} />I'm interested in the certificate</label>
      )}
      <div className="lp-request-trap" aria-hidden="true">
        <label>Website<input type="text" name="website" tabIndex={-1} autoComplete="off" value={form.website} onChange={set("website")} /></label>
      </div>
      {fieldless && <p className="err" role="alert">{errorMessage(err)}</p>}
      <button className="btn btn-primary btn-lg" disabled={busy}>{busy ? "Sending…" : "Send request"}</button>
      <p className="lp-request-fine">We use your email only to answer this request.</p>
    </form>
  );
}
