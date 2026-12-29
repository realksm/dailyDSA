// Certificate reviews (PLAN §16.3): the queue on Admin → Certifications, and /admin/certifications/:enrolment
// with everything the decision rests on.
import { useState, type ReactNode } from "react";
import { FINAL_TEST, LANG_LABEL, PROGRAMME, REVIEW_ALIKE, type ReviewDetail } from "@dailydsa/shared";
import { api } from "../../api";
import { useMe } from "../../auth";
import { useAskText, useConfirm } from "../../components/Confirm";
import { CodeDiff, CodeEditor } from "../../components/LazyEditor";
import { LoadError, Notice, SkeletonRows, useLoad, VerdictBadge } from "../../components/ui";
import { fmtDay, fmtStamp } from "../../format";
import { Link } from "../../router";
import { useAction } from "./Admin";

const STATE = { waiting: ["Waiting", "badge-warn"], returned: ["Sent back", "badge-bad"], approved: ["Approved", "badge-ok"], not_ready: ["Not ready", ""] } as const;
const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

export function ReviewQueue() {
  const list = useLoad(() => api.admin.reviews(), []);
  if (list.error) return <LoadError error={list.error} retry={list.reload} />;
  if (!list.data) return <SkeletonRows n={2} />;
  const waiting = list.data.filter((r) => r.state === "waiting").length;
  return (
    <section className="stack-sm">
      <h2 style={{ fontSize: 16 }}>Reviews{waiting > 0 && ` · ${waiting} waiting`}</h2>
      {list.data.length === 0 ? <p className="small muted">Nobody is ready for a review yet. Members appear here once they meet the problem, duration and final test requirements.</p> : (
        <div className="card table-wrap">
          <table className="table">
            <thead><tr><th>Member</th><th>State</th><th>Started</th><th>Name for the certificate</th><th /></tr></thead>
            <tbody>
              {list.data.map((r) => (
                <tr key={r.enrolmentId}>
                  <td>{r.user.name}<div className="small muted">{r.user.email}</div></td>
                  <td><span className={`badge ${STATE[r.state][1]}`}>{STATE[r.state][0]}</span>{r.decidedAt && <div className="small muted">{fmtStamp(r.decidedAt)}</div>}</td>
                  <td className="small nowrap">{fmtDay(r.startsOn)}</td>
                  <td>{r.name ?? <span className="muted">Not confirmed</span>}</td>
                  <td className="r nowrap"><Link className={`btn btn-sm${r.state === "waiting" ? " btn-primary" : ""}`} to={`/admin/certifications/${r.enrolmentId}`}>{r.state === "waiting" ? "Review" : "Open"}</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

export function ReviewPage({ id }: { id: number }) {
  const d = useLoad(() => api.admin.review(id), [id]);
  return (
    <div className="stack" style={{ gap: 24 }}>
      <p><Link to="/admin/certifications">← All enrolments</Link></p>
      {d.error ? <LoadError error={d.error} retry={d.reload} /> : !d.data ? <SkeletonRows n={8} /> : <Review d={d.data} reload={d.reload} />}
    </div>
  );
}

function Review({ d, reload }: { d: ReviewDetail; reload: () => void }) {
  const helped = d.solves.filter((s) => s.ai).length, hinted = d.solves.filter((s) => s.hints > 0).length;
  const best = Math.max(0, ...d.tests.map((t) => t.solved));
  return (
    <>
      <section className="card card-pad stack" style={{ gap: 12 }}>
        <div className="row row-wrap" style={{ gap: 12 }}>
          <h2 style={{ fontSize: 20 }}>{d.user.name}</h2>
          <span className={`badge ${STATE[d.state][1]}`}>{STATE[d.state][0]}</span>
          <span className="small muted">{d.user.email}</span>
        </div>
        <p className="small">Started {fmtDay(d.startsOn)}, {PROGRAMME.weeks} weeks over on {fmtDay(d.endsOn)}.</p>
        <ul className="review-facts">
          <li><b className="num">{d.progress.ladder} / {PROGRAMME.ladder}</b> track problems</li>
          <li><b className="num">{d.progress.practice} / {PROGRAMME.practice}</b> practice problems</li>
          <li><b className="num">{d.progress.activeWeeks} / {PROGRAMME.activeWeeks}</b> active weeks</li>
          <li><b className="num">{best} / {FINAL_TEST.problems}</b> best final test</li>
          <li><b className="num">{hinted}</b> solved with hints</li>
          <li><b className="num">{helped}</b> solved with AI help</li>
        </ul>
        <CertName d={d} reload={reload} />
        <Issued d={d} reload={reload} />
      </section>

      {d.state === "waiting" && <Decide d={d} reload={reload} />}

      {d.decisions.length > 0 && (
        <Part title="Decisions so far">
          <ul className="review-list">
            {d.decisions.map((x) => (
              <li key={x.at}>
                <span className={`badge ${STATE[x.decision][1]}`}>{STATE[x.decision][0]}</span> <span className="small muted">{fmtStamp(x.at)}{x.by && ` · ${x.by.name}`}{x.askedAgainAt && ` · member asked again ${fmtStamp(x.askedAgainAt)}`}</span>
                {x.reason && <p style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere", marginTop: 4 }}>{x.reason}</p>}
              </li>
            ))}
          </ul>
        </Part>
      )}

      <Part title="Final test">
        {d.tests.map((t, i) => (
          <div key={t.startedAt} className="stack-sm">
            <p><strong>Attempt {i + 1}</strong> <span className={`badge ${t.passed ? "badge-ok" : "badge-bad"}`}>{t.passed ? "Passed" : "Not passed"}, {t.solved} of {t.problems.length}</span> <span className="small muted">{fmtStamp(t.startedAt)} to {fmtStamp(t.endsAt)}</span></p>
            <ul className="review-list">
              {t.problems.map((p) => {
                const head = <><strong>{p.title}</strong> {p.code?.verdict ? <VerdictBadge verdict={p.code.verdict} /> : null}
                  <div className="small muted">{p.code ? `${count(p.submits, "submission")} · ${LANG_LABEL[p.code.lang]} · sent ${fmtStamp(p.code.at)}` : "Nothing sent"}</div></>;
                return <li key={p.title}>{p.code ? <Fold label="Show code" head={head}><CodeEditor lang={p.code.lang} value={p.code.code} onChange={() => {}} readOnly autoHeight /></Fold> : head}</li>;
              })}
            </ul>
          </div>
        ))}
      </Part>

      <Part title="Close copies" note={`Accepted solutions at least ${REVIEW_ALIKE}% like another member's on the same problem. Names, comments and spacing are ignored, and so is the starter code. Short solutions are often alike without any copying.`}>
        {d.copies.length === 0 ? <p className="small muted">None found.</p> : (
          <ul className="review-list">
            {d.copies.map((c) => {
              const first = c.mine.at < c.other.at;
              return (
                <li key={`${c.mine.submissionId}-${c.other.submissionId}`}>
                  <Fold label="Compare" head={<>
                    <strong>{c.problem.title}</strong> <span className={`badge ${c.identical ? "badge-bad" : "badge-warn"}`}>{c.identical ? "Identical" : `${c.score}% alike`}</span>
                    <div className="small muted">{c.other.user.name} ({c.other.user.email}), {fmtStamp(c.other.at)} · this member {first ? "earlier" : "later"}, {fmtStamp(c.mine.at)}</div>
                  </>}>
                    <p className="small muted" style={{ padding: "8px 0" }}>Before: {c.other.user.name}. After: {d.user.name}.</p>
                    <CodeDiff lang={c.mine.lang} before={c.other.code} after={c.mine.code} />
                  </Fold>
                </li>
              );
            })}
          </ul>
        )}
        {d.moreCopies > 0 && <p className="small muted">{count(d.moreCopies, "more pair")} on the same problems not shown.</p>}
      </Part>

      <Part title="Solves per week">
        <ol className="review-weeks">
          {d.weeks.map((n, i) => <li key={i} data-none={n === 0 || undefined}><span className="small muted">W{i + 1}</span><b className="num">{n}</b></li>)}
        </ol>
      </Part>

      <Part title={`Problems that count (${d.solves.length})`}>
        <div className="card table-wrap">
          <table className="table">
            <thead><tr><th>Solved</th><th>Problem</th><th>Kind</th><th>Language</th><th className="r">Submits</th><th>Help before solving</th></tr></thead>
            <tbody>
              {d.solves.map((s) => (
                <tr key={s.slug}>
                  <td className="small nowrap">{fmtStamp(s.solvedAt)}</td>
                  <td><Link to={`/p/${s.slug}`}>{s.title}</Link></td>
                  <td className="small">{s.kind === "track" ? "Track" : "Practice"}</td>
                  <td className="small">{LANG_LABEL[s.lang]}</td>
                  <td className="r num">{s.submits}</td>
                  <td className="small">{[s.again && "solution opened, solved again later", s.hints > 0 && count(s.hints, "hint"), s.ai && "AI help"].filter(Boolean).join(", ") || <span className="muted">None</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Part>
    </>
  );
}

function Part({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <section className="stack" style={{ gap: 12 }}>
      <div><h3 style={{ fontSize: 16 }}>{title}</h3>{note && <p className="small muted" style={{ marginTop: 4 }}>{note}</p>}</div>
      {children}
    </section>
  );
}

/** Code editors are heavy: each one is made when it is opened. */
function Fold({ head, label, children }: { head: ReactNode; label: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <div className="row between" style={{ gap: 12 }}>
        <div style={{ minWidth: 0 }}>{head}</div>
        <button type="button" className="btn btn-sm" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? "Hide" : label}</button>
      </div>
      {open && <div style={{ marginTop: 8 }}>{children}</div>}
    </>
  );
}

function CertName({ d, reload }: { d: ReviewDetail; reload: () => void }) {
  const a = useAction(reload);
  const askText = useAskText();
  if (!d.name) return <p className="small">Name for the certificate: <span className="badge badge-warn">Not confirmed by the member yet</span></p>;
  const correct = async () => {
    const name = await askText({
      title: "Correct the name",
      body: d.certificate ? "The certificate, its public page and its PDF change at once. A PDF downloaded before keeps the old name." : undefined,
      input: { label: "Name for the certificate", value: d.name!, minLength: 2, maxLength: 80 },
      confirmLabel: "Save name",
    });
    if (name && name !== d.name) void a.act("name", () => api.admin.correctCertificateName(d.enrolmentId, name));
  };
  return (
    <>
      <p className="small">
        Name for the certificate: <strong>{d.name}</strong>{" "}
        <button className="btn btn-sm btn-ghost" disabled={a.busy !== null} onClick={() => void correct()}>Correct…</button>
      </p>
      {a.error && <Notice>{a.error}</Notice>}
    </>
  );
}

function Issued({ d, reload }: { d: ReviewDetail; reload: () => void }) {
  const a = useAction(reload);
  const askText = useAskText();
  const c = d.certificate;
  if (!c) return null;
  const revoke = async () => {
    const reason = await askText({
      title: `Revoke ${d.name}'s certificate?`,
      body: "This is for good. The public page will say it is revoked, and the PDF is no longer available there.",
      input: { label: "Reason, shown to the member", maxLength: 500, multiline: true },
      confirmLabel: "Revoke for good",
      danger: true,
    });
    if (reason) void a.act("revoke", () => api.admin.revokeCertificate(d.enrolmentId, reason));
  };
  return (
    <>
      <p className="small">
        Certificate: <Link to={`/certificates/${c.id}`}>{c.id}</Link>{" "}
        {c.revoked ? <><span className="badge badge-bad">Revoked</span> <span className="muted">{fmtStamp(c.revoked.at)}: {c.revoked.reason}</span></> : (
          <>
            {c.sample && <span className="badge badge-warn">Sample</span>}{" "}
            <button className="btn btn-sm btn-ghost btn-danger" disabled={a.busy !== null} onClick={() => void revoke()}>Revoke…</button>
          </>
        )}
      </p>
      {a.error && <Notice>{a.error}</Notice>}
    </>
  );
}

function Decide({ d, reload }: { d: ReviewDetail; reload: () => void }) {
  const ask = useConfirm();
  const me = useMe();
  const a = useAction(reload);
  const [reason, setReason] = useState("");
  if (me.id === d.user.id) return <Notice tone="info">This is your own work: another admin has to review it.</Notice>;
  const approve = async () => {
    if (await ask({ title: `Approve ${d.name}?`, body: "This makes the certificate, and the member sees it at once. It can only be revoked after that.", confirmLabel: "Approve" })) {
      void a.act("approve", () => api.admin.decideReview(d.enrolmentId, { decision: "approved" }));
    }
  };
  return (
    <section className="card card-pad stack" style={{ gap: 16 }}>
      <h3 style={{ fontSize: 16 }}>Decision</h3>
      <div className="row row-wrap" style={{ gap: 12 }}>
        <button className="btn btn-primary" disabled={a.busy !== null || !d.name} onClick={() => void approve()}>{a.busy === "approve" ? "Approving…" : "Approve"}</button>
        {!d.name && <span className="small muted">Possible once the member has confirmed the name for the certificate.</span>}
      </div>
      <form className="stack-sm" onSubmit={(e) => { e.preventDefault(); void a.act("return", () => api.admin.decideReview(d.enrolmentId, { decision: "returned", reason })); }}>
        <label className="field"><span>Or send it back. The member sees this reason:</span>
          <textarea required rows={3} maxLength={2000} value={reason} onChange={(e) => setReason(e.target.value)} style={{ fontFamily: "inherit", fontSize: 14 }} />
        </label>
        <div><button className="btn" disabled={a.busy !== null || !reason.trim()}>{a.busy === "return" ? "Sending back…" : "Send back"}</button></div>
      </form>
      {a.error && <Notice>{a.error}</Notice>}
    </section>
  );
}
