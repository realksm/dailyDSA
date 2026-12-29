// Admin → Certifications (PLAN §16): record a payment made outside the site, which enrols the member.
import { useState } from "react";
import { FINAL_TEST, PROGRAMME_PRICE_INR, REFERRAL_PERCENT } from "@dailydsa/shared";
import { api } from "../../api";
import { fmtDay, fmtNum, fmtStamp } from "../../format";
import { LoadError, Notice, SkeletonRows, useLoad } from "../../components/ui";
import { useAction } from "./Admin";
import { ReviewQueue } from "./Review";

const istToday = () => new Date(Date.now() + 330 * 60_000).toISOString().slice(0, 10);
const blank = () => ({ email: "", amount: String(PROGRAMME_PRICE_INR.now), tax: "", paidOn: istToday(), startsOn: istToday(), reference: "", referredBy: "" });
const REFERRAL = { waiting: ["Waiting", "badge-warn"], due: ["Due", "badge-warn"], paid: ["Paid", "badge-ok"], void: ["Void", "badge-bad"] } as const;

export function EnrolmentsTab() {
  const list = useLoad(() => api.admin.enrolments(), []);
  const a = useAction(list.reload);
  const [f, setF] = useState(blank);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });

  if (list.error) return <LoadError error={list.error} retry={list.reload} />;
  return (
    <div className="stack" style={{ gap: 24 }}>
      <ReviewQueue />
      <section className="card card-pad">
        <h2 style={{ fontSize: 16, marginBottom: 4 }}>Enrol a member who has paid</h2>
        <p className="small muted" style={{ marginBottom: 16 }}>Enrolling starts the 12-week programme. It doesn't issue a certificate. A referrer gets {REFERRAL_PERCENT}% of the amount paid without tax.</p>
        <form
          className="inline-form"
          onSubmit={(e) => {
            e.preventDefault();
            void a.act("enrol", async () => {
              await api.admin.enrol({ email: f.email, amountInr: Number(f.amount), taxInr: Number(f.tax), paidOn: f.paidOn, startsOn: f.startsOn, reference: f.reference, ...(f.referredBy.trim() && { referredBy: f.referredBy }) });
              setF(blank());
            });
          }}
        >
          <label className="field"><span>Member's email</span><input type="email" required value={f.email} onChange={set("email")} style={{ width: 240 }} /></label>
          <label className="field"><span>Paid (₹)</span><input type="number" min={0} max={1000000} step={1} required value={f.amount} onChange={set("amount")} style={{ width: 110 }} /></label>
          <label className="field"><span>Of which tax (₹)</span><input type="number" min={0} max={Number(f.amount) || 0} step={1} required placeholder="0 if none" value={f.tax} onChange={set("tax")} style={{ width: 120 }} /></label>
          <label className="field"><span>Paid on</span><input type="date" required max={istToday()} value={f.paidOn} onChange={set("paidOn")} /></label>
          <label className="field"><span>Starts on</span><input type="date" required value={f.startsOn} onChange={set("startsOn")} /></label>
          <label className="field"><span>Payment reference</span><input required maxLength={200} value={f.reference} onChange={set("reference")} style={{ width: 200 }} /></label>
          <label className="field"><span>Referred by (email, optional)</span><input type="email" value={f.referredBy} onChange={set("referredBy")} style={{ width: 240 }} /></label>
          <button className="btn btn-primary" disabled={a.busy !== null}>{a.busy === "enrol" ? "Enrolling…" : "Mark paid and enrol"}</button>
        </form>
      </section>

      {a.error && <Notice>{a.error}</Notice>}

      {!list.data ? <SkeletonRows n={4} /> : list.data.length === 0 ? (
        <div className="card empty"><p>Nobody is enrolled yet.</p></div>
      ) : (
        <div className="card table-wrap">
          <table className="table">
            <thead><tr><th>Member</th><th>State</th><th>Starts</th><th className="r">Paid</th><th>Reference</th><th>Final test</th><th>Referral</th><th>Recorded</th><th /></tr></thead>
            <tbody>
              {list.data.map((e) => (
                <tr key={e.id} className={e.cancelled ? "past" : undefined}>
                  <td>{e.user.name}<div className="small muted">{e.user.email}</div></td>
                  <td>
                    <span className={`badge ${e.cancelled ? "badge-bad" : "badge-ok"}`}>{e.cancelled ? "Cancelled" : "Enrolled"}</span>
                    {e.cancelled && <div className="small muted">{e.cancelled.reason}</div>}
                  </td>
                  <td className="small nowrap">{fmtDay(e.startsOn)}</td>
                  <td className="r num nowrap">₹{fmtNum(e.amountInr)}<div className="small muted">{e.taxInr > 0 && `tax ₹${fmtNum(e.taxInr)} · `}{fmtDay(e.paidOn)}</div></td>
                  <td className="small">{e.reference}</td>
                  <td className="small nowrap">
                    {e.test.attempts === 0 ? <span className="muted">Not taken</span> : (
                      <>{e.test.passed ? <span className="badge badge-ok">Passed</span> : "Not passed"}<div className="muted">best {e.test.best} of {FINAL_TEST.problems}, {e.test.attempts} {e.test.attempts === 1 ? "attempt" : "attempts"}</div></>
                    )}
                  </td>
                  <td className="small">
                    {!e.referral ? <span className="muted">None</span> : (
                      <>
                        <span className="nowrap">₹{fmtNum(e.referral.amountInr)} <span className={`badge ${REFERRAL[e.referral.state][1]}`}>{REFERRAL[e.referral.state][0]}</span></span>
                        <div className="muted" title={e.referral.by.email}>{e.referral.by.name}</div>
                        {e.referral.state === "waiting" && <div className="muted nowrap">from {fmtDay(e.referral.payableFrom)}</div>}
                        {e.referral.paid && <div className="muted">{e.referral.paid.reference}</div>}
                        {e.referral.state === "due" && (
                          <button className="btn btn-sm btn-ghost" disabled={a.busy !== null}
                            onClick={() => {
                              const ref = prompt(`Pay ${e.referral!.by.name} ₹${fmtNum(e.referral!.amountInr)} outside the site first. Payment reference:`)?.trim();
                              if (ref) void a.act(`r-${e.id}`, () => api.admin.payReferral(e.id, ref));
                            }}>Mark paid…</button>
                        )}
                      </>
                    )}
                  </td>
                  <td className="small muted nowrap">{fmtStamp(e.createdAt)}{e.createdBy && ` · ${e.createdBy.name}`}</td>
                  <td className="r nowrap">
                    {!e.cancelled && (
                      <button className="btn btn-sm btn-ghost btn-danger" disabled={a.busy !== null}
                        onClick={() => {
                          const reason = prompt(`Cancel ${e.user.name}'s enrolment? Any refund is paid outside the site. Reason:`)?.trim();
                          if (reason) void a.act(`c-${e.id}`, () => api.admin.cancelEnrolment(e.id, reason));
                        }}>Cancel…</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
