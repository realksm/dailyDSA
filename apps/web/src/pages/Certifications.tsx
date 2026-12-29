// The Certifications tab (PLAN §16.5): the programme, its free first week, a sample certificate, an
// enrolled member's progress, and referral links.
import { useEffect, useState } from "react";
import { PROGRAMME, REFERRAL_PERCENT, type ProgrammeView, type SiteFeatures } from "@dailydsa/shared";
import { api } from "../api";
import { ReviewCard } from "../components/CertificateReview";
import { FinalTestCard } from "../components/FinalTest";
import { CopyButton, LoadError, SkeletonRows, useLoad, useTitle } from "../components/ui";
import { fmtDay, fmtNum } from "../format";
import { Link, useRouter } from "../router";

/** Null until loaded, and when it can't be: the optional tabs just stay hidden. */
export function useSiteFeatures(): SiteFeatures | null {
  const [f, setF] = useState<SiteFeatures | null>(null);
  useEffect(() => {
    let gone = false;
    api.features().then((x) => !gone && setF(x), () => {});
    return () => void (gone = true);
  }, []);
  return f;
}

export function CertificationsPage() {
  useTitle("Certifications");
  const { search } = useRouter();
  const ref = search.get("ref");
  const p = useLoad(async () => {
    // A referral link: remembered on the account. A bad code must not hide the page.
    if (ref) await api.claimReferral(ref).catch(() => {});
    return api.programme();
  }, [ref]);

  return (
    <main className="page fluid">
      <div className="page-head">
        <div>
          <h1>Certifications</h1>
          <p>A {PROGRAMME.weeks}-week internship in data structures and algorithms, on dailyDSA.</p>
        </div>
      </div>
      {p.error ? <LoadError error={p.error} retry={p.reload} /> : !p.data ? <SkeletonRows n={5} /> : <Programme v={p.data} onView={(v) => p.setData(() => v)} reload={p.reload} />}
    </main>
  );
}

function Programme({ v, onView, reload }: { v: ProgrammeView; onView: (v: ProgrammeView) => void; reload: () => void }) {
  // From the moment it can be started, the test is what the member came for: it goes first.
  const testFirst = v.test && v.test.state !== "locked";
  const test = v.test && <div className="cert-grid"><FinalTestCard t={v.test} onView={onView} reload={reload} /></div>;
  return (
    <div className="stack" style={{ gap: 32 }}>
      {v.review && v.review.state !== "not_ready" && <ReviewCard r={v.review} onView={onView} />}
      {testFirst && test}
      <div className="cert-grid">
        {v.enrolment ? <Progress v={v} /> : <Offer v={v} />}
        <Weeks v={v} />
      </div>
      {!testFirst && test}
      <div className="cert-grid">
        <Sample />
        <Referral v={v} />
      </div>
    </div>
  );
}

function Offer({ v }: { v: ProgrammeView }) {
  const first = v.weeks.find((w) => w.week === 1)!;
  return (
    <section className="card card-pad cert-section">
      <p className="cert-price">₹{fmtNum(v.price.now)} <s><span className="sr-only">Regular price </span>₹{fmtNum(v.price.list)}</s></p>
      <p>Learn eight patterns, practise, pass a final test, and earn a <strong>Certificate of Internship</strong>.</p>
      <h2 style={{ marginTop: 20 }}>What the certificate needs</h2>
      <ul>
        <li>All {PROGRAMME.ladder} track problems and {PROGRAMME.practice} practice problems, solved without opening the solution first</li>
        <li>At least {PROGRAMME.weeks} weeks, active in {PROGRAMME.activeWeeks} of them</li>
        <li>A timed final test: solve 3 of 4 new problems in 3 hours, with two attempts</li>
        <li>A review of your work by an admin</li>
      </ul>
      <p className="muted small">Paying enrols you; it doesn't buy the certificate. Some graduates are invited to paid work on the product for 3 more months, which is then added to the certificate. An invitation isn't guaranteed.</p>
      {first.open && <p style={{ marginTop: 16 }}><Link to={`/tracks/${first.pattern.slug}`} className="btn btn-primary">Try week 1 free</Link></p>}
      <h2 style={{ marginTop: 20 }}>How to enrol</h2>
      <p>{v.contact ?? "Enrolment isn't open yet. Week 1 is free in the meantime, and what you solve counts later."}</p>
    </section>
  );
}

const TEST_STATE = { locked: "Not open yet", preparing: "Being prepared", ready: "Ready to start", running: "Running", failed: "Not passed" };
const REVIEW_STATE = { not_ready: ["When all of this is done", ""], waiting: ["Waiting", "badge-warn"], returned: ["Sent back", "badge-bad"], approved: ["Approved", "badge-ok"] } as const;

function Progress({ v }: { v: ProgrammeView }) {
  const rows: [string, number, number][] = [
    ["Track problems", v.progress.ladder, PROGRAMME.ladder],
    ["Practice problems (dailies since you started)", v.progress.practice, PROGRAMME.practice],
    ["Active weeks", v.progress.activeWeeks, PROGRAMME.activeWeeks],
  ];
  return (
    <section className="card card-pad cert-section">
      <h2>Your progress</h2>
      <p className="muted small" style={{ marginBottom: 16 }}>Started {fmtDay(v.enrolment!.startsOn)}. The {PROGRAMME.weeks} weeks are over on {fmtDay(v.enrolment!.endsOn)}; finishing later is fine.</p>
      <div className="cert-reqs">
        {rows.map(([label, n, of]) => (
          <div key={label}>
            <div className="row"><span>{label}</span><span className="num">{Math.min(n, of)} / {of}</span></div>
            <progress value={Math.min(n, of)} max={of} aria-label={label} />
          </div>
        ))}
        <div className="row"><span>Final test</span>{v.test?.state === "passed" ? <span className="badge badge-ok">Passed</span> : <span className="badge">{v.test ? TEST_STATE[v.test.state] : "Not open yet"}</span>}</div>
        <div className="row"><span>Admin review</span><span className={`badge ${REVIEW_STATE[v.review?.state ?? "not_ready"][1]}`}>{REVIEW_STATE[v.review?.state ?? "not_ready"][0]}</span></div>
      </div>
      <p className="muted small" style={{ marginTop: 16 }}>Problems solved after opening their solution don't count. Practise on dailies from the <Link to="/archive">Archive</Link>.</p>
    </section>
  );
}

function Weeks({ v }: { v: ProgrammeView }) {
  return (
    <section className="card card-pad cert-section">
      <h2>The {PROGRAMME.weeks} weeks</h2>
      <ol className="cert-weeks">
        {v.weeks.map((w) => (
          <li key={w.week}>
            <span className="when">Week {w.week}</span>
            <span className="what">{w.open ? <Link to={`/tracks/${w.pattern.slug}`}>{w.pattern.name}</Link> : w.pattern.name}</span>
            {!w.ready ? <span className="badge">Coming soon</span>
              : w.open ? <span className="small num">{w.solved} / {w.total}</span>
              : w.opensOn ? <span className="small muted">Opens {fmtDay(w.opensOn)}</span> : null}
            {w.week === 1 && !v.enrolment && <span className="badge badge-ok">Free</span>}
          </li>
        ))}
        <li><span className="when">Weeks {PROGRAMME.trackWeeks + 1}–{PROGRAMME.weeks - 1}</span><span className="what">Mixed practice</span></li>
        <li><span className="when">Week {PROGRAMME.weeks}</span><span className="what">Final test and review</span></li>
      </ol>
    </section>
  );
}

function Sample() {
  return (
    <section className="cert-section">
      <h2>Sample certificate</h2>
      <div className="cert-paper" role="img" aria-label="Sample of the Certificate of Internship, made out to a made-up name">
        <span className="cert-mark">SAMPLE</span>
        <p className="small muted">dailyDSA</p>
        <h3>Certificate of Internship</h3>
        <p className="small muted">This certifies that</p>
        <p className="name">Sample Student</p>
        <p>completed a {PROGRAMME.weeks}-week internship in data structures and algorithms: training and assessment.</p>
        <p className="small muted" style={{ marginTop: 16 }}>Certificate ID: SAMPLE-0000 · not a real certificate</p>
      </div>
      <p className="muted small" style={{ marginTop: 8 }}>Real ones come as a PDF with a QR code to a public page where anyone can check them.</p>
    </section>
  );
}

const STATE = { waiting: ["Not payable yet", ""], due: ["To be paid", "badge-warn"], paid: ["Paid", "badge-ok"], void: ["Cancelled", "badge-bad"] } as const;

function Referral({ v }: { v: ProgrammeView }) {
  const link = `${window.location.origin}/certifications?ref=${v.referral.code}`;
  return (
    <section className="card card-pad cert-section">
      <h2>Bring a friend, get {REFERRAL_PERCENT}%</h2>
      <p>When someone enrols through your link, you get {REFERRAL_PERCENT}% of what they paid, without the tax.</p>
      <p className="cert-link" style={{ margin: "12px 0" }}><code>{link}</code><CopyButton text={link} label="Copy link" /></p>
      <p className="muted small">New friends can sign up through it, no other invite needed. If someone opens links from several people, the first one counts.</p>
      <p style={{ marginTop: 12 }}><strong className="num">{v.referral.joined}</strong> joined with your code · <strong className="num">{v.referral.rewards.filter((r) => r.state !== "void").length}</strong> enrolled</p>
      {v.referral.rewards.length > 0 && (
        <ul className="cert-weeks" style={{ marginTop: 12 }}>
          {v.referral.rewards.map((r) => (
            <li key={r.id}>
              <span className="what">₹{fmtNum(r.amountInr)} <span className="small muted">for {fmtDay(r.enrolledOn)}</span></span>
              <span className={`badge ${STATE[r.state][1]}`}>{STATE[r.state][0]}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
