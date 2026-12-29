// The Certifications tab (PLAN §16.5): the programme, its free first week, a sample certificate, an
// enrolled member's progress, and referral links.
import { useEffect, useState, type ReactNode } from "react";
import { PROGRAMME, REFERRAL_PERCENT, type ProgrammeView, type SiteFeatures } from "@dailydsa/shared";
import { api } from "../api";
import { CertPaper } from "../components/CertPaper";
import { OwnCertificate, ReviewCard } from "../components/CertificateReview";
import { FinalTestCard } from "../components/FinalTest";
import { Icon } from "../components/Icon";
import { CopyButton, LoadError, SkeletonRows, StatusDot, useLoad, useTitle } from "../components/ui";
import { fmtDay, fmtNum, istToday } from "../format";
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
  // One card on top says what comes next, with the line of steps: the certificate, the review, the test
  // (from the moment it can be started until it is passed), or the next problems.
  const review = v.review && v.review.state !== "not_ready" ? v.review : null;
  const cert = review?.certificate && !review.certificate.revoked ? review.certificate : null;
  const testFirst = !review && v.test && v.test.state !== "locked" && v.test.state !== "passed";
  const steps = <Steps v={v} />;
  const test = v.test && <FinalTestCard t={v.test} onView={onView} reload={reload} steps={testFirst ? steps : undefined} />;
  return (
    <div className="stack" style={{ gap: 32 }}>
      {cert ? <>{steps}<OwnCertificate id={cert.id} /></>
        : review ? <ReviewCard r={review} onView={onView} steps={steps} />
        : testFirst ? test
        : v.enrolment && <NextStep v={v} steps={steps} />}
      <div className="cert-grid">
        {v.enrolment ? <Progress v={v} /> : <Offer v={v} />}
        <Weeks v={v} />
      </div>
      {!testFirst && test}
      {!cert && <Sample />}
      <Referral v={v} />
    </div>
  );
}

/** The whole way in one line. The first step that isn't done is the current one. */
function Steps({ v }: { v: ProgrammeView }) {
  const { ladder, practice } = v.progress, tries = v.test?.attempts.length ?? 0;
  const cert = v.review?.certificate;
  const state = (done: boolean, begun: boolean) => (done ? "done" : begun ? "doing" : "todo");
  const steps: [string, string][] = [
    ["Tracks", state(ladder >= PROGRAMME.ladder, ladder > 0)],
    ["Practice", state(practice >= PROGRAMME.practice, practice > 0)],
    ["Test", state(v.test?.state === "passed", tries > 0)],
    ["Review", state(v.review?.state === "approved", (v.review?.state ?? "not_ready") !== "not_ready")],
    ["Certificate", state(!!cert && !cert.revoked, false)],
  ];
  const next = steps.findIndex(([, s]) => s !== "done");
  return (
    <ol className="week-steps cert-steps" aria-label="Steps to the certificate">
      {steps.map(([title, s], i) => (
        <li key={title} data-s={s} data-next={i === next || undefined} aria-current={i === next ? "step" : undefined}>
          <span className="ws-n" aria-hidden>{s === "done" ? <Icon name="check" /> : i + 1}</span>
          <span className="ws-t">{title}</span>
          {s === "done" && <span className="sr-only">, done</span>}
        </li>
      ))}
    </ol>
  );
}

type Next = { title: string; sub: string; to?: string };

/** What an enrolled member does now, while neither the test nor the review is on. */
function nextStep(v: ProgrammeView, today: string): Next {
  const { ladder, practice, activeWeeks } = v.progress;
  const open = v.weeks.filter((w) => w.ready && w.open);
  // Problems whose solution was opened wait for their day; the rest of the week doesn't.
  const again = open.flatMap((w) => w.again).sort((a, b) => a.from.localeCompare(b.from))[0];
  if (again && again.from <= today) return { title: `Solve ${again.title} again`, sub: "You opened its solution before. Solve it on your own now and it counts.", to: `/p/${again.slug}` };
  const week = open.find((w) => w.solved + w.again.length < w.total);
  if (week) return { title: `Week ${week.week}: ${week.pattern.name}`, sub: `${week.solved} of ${week.total} solved`, to: `/tracks/${week.pattern.slug}` };
  const later = v.weeks.find((w) => w.ready && !w.open && w.opensOn);
  const opens = later ? ` Week ${later.week}, ${later.pattern.name}, opens ${fmtDay(later.opensOn!)}.` : "";
  if (practice < PROGRAMME.practice) return { title: "Practice problems", sub: `${practice} of ${PROGRAMME.practice} solved.${opens}`, to: "/archive" };
  if (again && (!later || again.from <= later.opensOn!)) return { title: `Solve ${again.title} again`, sub: `Possible from ${fmtDay(again.from)}, because you opened its solution. You are up to date until then.` };
  if (later) return { title: `Week ${later.week}: ${later.pattern.name}`, sub: `Opens ${fmtDay(later.opensOn!)}. You are up to date until then.` };
  if (ladder < PROGRAMME.ladder) return { title: "More weeks are coming", sub: "You have solved every track problem that is out." };
  if (activeWeeks < PROGRAMME.activeWeeks) return { title: "Keep solving each week", sub: `${activeWeeks} of ${PROGRAMME.activeWeeks} active weeks. Any problem you solve makes the week count.`, to: "/archive" };
  if (v.test?.state === "locked") return { title: "Final test", sub: `Opens ${fmtDay(v.test.opensOn!)}. Everything before it is done.` };
  return { title: "Admin review", sub: `Starts once the ${PROGRAMME.weeks} weeks are over, on ${fmtDay(v.enrolment!.endsOn)}. Everything before it is done.` };
}

function NextStep({ v, steps }: { v: ProgrammeView; steps: ReactNode }) {
  const n = nextStep(v, istToday());
  return (
    <section className={`card card-pad cert-section${n.to ? " card-hero" : ""}`}>
      {steps}
      <div className="cert-next">
        <div>
          <h2>{n.title}</h2>
          <p>{n.sub}</p>
        </div>
        {n.to && <Link to={n.to} className="btn btn-primary btn-lg">Continue</Link>}
      </div>
    </section>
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
        <li>All {PROGRAMME.ladder} track problems and {PROGRAMME.practice} practice problems, solved without opening the solution first (or solved again {PROGRAMME.againDays} days after opening it)</li>
        <li>At least {PROGRAMME.weeks} weeks, active in {PROGRAMME.activeWeeks} of them</li>
        <li>A timed final test: solve 3 of 4 new problems in 3 hours, with two attempts</li>
        <li>A review of your work by an admin</li>
      </ul>
      <p className="muted small">Paying enrols you; it doesn't buy the certificate.</p>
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
      <p className="muted small" style={{ marginTop: 16 }}>If you open a solution before solving the problem, it counts once you solve it again, {PROGRAMME.againDays} days later or more. Practise on dailies from the <Link to="/archive">Archive</Link>.</p>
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
            <StatusDot status={w.total > 0 && w.solved >= w.total ? "solved" : w.solved > 0 ? "attempted" : "new"} />
            <span className="when">Week {w.week}</span>
            <span className="what">{w.open ? <Link to={`/tracks/${w.pattern.slug}`}>{w.pattern.name}</Link> : w.pattern.name}
              {w.open && w.again.map((a) => <span key={a.slug} className="cert-again small muted"><Link to={`/p/${a.slug}`}>{a.title}</Link>: solution opened, solve it again from {fmtDay(a.from)}</span>)}
            </span>
            {!w.ready ? <span className="badge">Coming soon</span>
              : w.open ? <span className="small num">{w.solved} / {w.total}</span>
              : w.opensOn ? <span className="small muted">Opens {fmtDay(w.opensOn)}</span> : null}
            {w.week === 1 && !v.enrolment && <span className="badge badge-ok">Free</span>}
          </li>
        ))}
        <li><StatusDot status={v.progress.practice >= PROGRAMME.practice ? "solved" : v.progress.practice > 0 ? "attempted" : "new"} /><span className="when">Weeks {PROGRAMME.trackWeeks + 1}–{PROGRAMME.weeks - 1}</span><span className="what">Mixed practice</span></li>
        <li><StatusDot status={v.review?.state === "approved" ? "solved" : v.test?.attempts.length ? "attempted" : "new"} /><span className="when">Week {PROGRAMME.weeks}</span><span className="what">Final test and review</span></li>
      </ol>
    </section>
  );
}

function Sample() {
  return (
    <section className="cert-section">
      <h2>What you get</h2>
      <div className="cert-sample">
        <div role="img" aria-label="Sample of the Certificate of Internship, made out to a made-up name"><CertPaper /></div>
        <ul>
          <li>A PDF to print or send, with a QR code</li>
          <li>A public page with its own link, where anyone can check that it is real</li>
          <li>Your name, the dates and the ID, the same in both</li>
        </ul>
      </div>
    </section>
  );
}

const STATE = { waiting: ["Not payable yet", ""], due: ["To be paid", "badge-warn"], paid: ["Paid", "badge-ok"], void: ["Cancelled", "badge-bad"] } as const;

function Referral({ v }: { v: ProgrammeView }) {
  const link = `${window.location.origin}/certifications?ref=${v.referral.code}`;
  return (
    <section className="card card-pad cert-section">
      <h2>Bring a friend, get {REFERRAL_PERCENT}%</h2>
      <div className="cert-grid">
        <div>
          <p>When someone enrols through your link, you get {REFERRAL_PERCENT}% of what they paid, without the tax.</p>
          <p className="cert-link" style={{ margin: "12px 0" }}><code>{link}</code><CopyButton className="btn" text={link} label="Copy link" /></p>
          <p className="muted small">New friends can sign up through it, no other invite needed. If someone opens links from several people, the first one counts.</p>
        </div>
        <div>
          <p><strong className="num">{v.referral.joined}</strong> joined with your code · <strong className="num">{v.referral.rewards.filter((r) => r.state !== "void").length}</strong> enrolled</p>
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
        </div>
      </div>
    </section>
  );
}
