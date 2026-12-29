// The final test (PLAN §16.3): the card on the Certifications tab, and the bar above a test problem's statement.
import { useEffect, useRef, useState, type ReactNode } from "react";
import { FINAL_TEST, type ProblemView, type ProgrammeView, type TestAttempt, type TestView } from "@dailydsa/shared";
import { api, errorMessage } from "../api";
import { fmtDay, fmtStamp } from "../format";
import { usePhone } from "../phone";
import { Link, useRouter } from "../router";
import { useConfirm } from "./Confirm";
import { Notice } from "./ui";

const two = (n: number) => String(n).padStart(2, "0");

/** Counts down from the server's `leftMs`; the browser's own clock setting doesn't matter. */
function Clock({ leftMs, onEnd }: { leftMs: number; onEnd: () => void }) {
  const [left, setLeft] = useState(leftMs);
  const end = useRef(onEnd);
  end.current = onEnd;
  useEffect(() => {
    // Date.now() and not performance.now(): it keeps going while the computer sleeps.
    const until = Date.now() + leftMs;
    const tick = () => {
      const ms = Math.max(0, until - Date.now());
      setLeft(ms);
      if (ms === 0) {
        clearInterval(t);
        end.current();
      }
    };
    const t = setInterval(tick, 500);
    tick();
    return () => clearInterval(t);
  }, [leftMs]);
  const s = Math.ceil(left / 1000);
  return (
    <span className="num test-clock" data-low={s <= 600 || undefined} role="timer">
      {Math.floor(s / 3600)}:{two(Math.floor(s / 60) % 60)}:{two(s % 60)}<span className="sr-only"> left</span>
    </span>
  );
}

/** Above a test problem: the clock and the way to the other problems. */
export function TestBar({ slug, test }: { slug: string; test: NonNullable<ProblemView["test"]> }) {
  const { navigate } = useRouter();
  return (
    <nav className="test-bar" aria-label="Final test">
      <Clock leftMs={test.leftMs} onEnd={() => navigate("/certifications")} />
      <span className="test-links">
        {test.problems.map((q, i) => (
          <Link key={q.slug} to={`/p/${q.slug}`} className={`badge${q.solved ? " badge-ok" : ""}`} title={q.title} {...(q.slug === slug ? { "aria-current": "page" as const } : {})}>
            <span className="sr-only">Problem </span>{i + 1}{q.solved && <span className="sr-only">, solved</span>}
          </Link>
        ))}
      </span>
      <Link to="/certifications" className="small">Test overview</Link>
    </nav>
  );
}

const result = (a: TestAttempt) =>
  a.judging ? "Still judging" : a.passed ? "Passed" : "Not passed";

/** `steps`: the line of programme steps, given when this card is the top one. */
export function FinalTestCard({ t, onView, reload, steps }: { t: TestView; onView: (v: ProgrammeView) => void; reload: () => void; steps?: ReactNode }) {
  const ask = useConfirm();
  const phone = usePhone();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const running = t.attempts.find((a) => a.running);
  const past = t.attempts.filter((a) => !a.running);
  const judging = past.some((a) => a.judging);

  // The last submissions may still be in the judge's queue.
  useEffect(() => {
    if (!judging) return;
    const timer = setTimeout(reload, 3000);
    return () => clearTimeout(timer);
  }, [judging, t, reload]);

  async function act(fn: () => Promise<void>) {
    setBusy(true);
    setError(null);
    try {
      await fn();
    } catch (e) {
      setError(errorMessage(e));
      reload();
    } finally {
      setBusy(false);
    }
  }
  const start = async () => {
    const ok = await ask({
      title: "Start the final test?",
      body: `The ${FINAL_TEST.hours} hours start now and can't be paused, even if you close the page. This uses ${t.attemptsLeft === 1 ? "your last attempt" : `one of your ${t.attemptsLeft} attempts`}.`,
      confirmLabel: "Start the test",
      cancelLabel: "Not now",
    });
    if (ok) await act(async () => onView(await api.startTest()));
  };
  const finish = async () => {
    const left = running!.problems.length - running!.solved;
    const ok = await ask({
      title: "End the test now?",
      body: `You can't go back to it.${left ? ` ${left} of ${running!.problems.length} problems aren't solved yet.` : ""}`,
      confirmLabel: "End the test",
      cancelLabel: "Keep going",
      danger: true,
    });
    if (ok) await act(async () => { await api.finishTest(); reload(); });
  };

  return (
    <section className={`card card-pad cert-section${steps && (t.state === "ready" || t.state === "running") ? " card-hero" : ""}`}>
      {steps}
      <h2>Final test</h2>
      {error && <div style={{ marginBottom: 12 }}><Notice>{error}</Notice></div>}
      {running ? (
        <>
          <p className="test-running"><Clock leftMs={t.leftMs!} onEnd={reload} /> left. Solve {FINAL_TEST.toPass} of {FINAL_TEST.problems} to pass.</p>
          <ol className="test-problems">
            {running.problems.map((p) => (
              <li key={p.slug}>
                <Link to={`/p/${p.slug}`}>{p.title}</Link>
                {p.solved ? <span className="badge badge-ok">Solved</span> : <span className="muted small">{p.submits === 0 ? "Not submitted" : `${p.submits} ${p.submits === 1 ? "submission" : "submissions"}`}</span>}
              </li>
            ))}
          </ol>
          <p className="muted small">Hints, solutions and AI help are off on the whole site until the test ends.</p>
          <button className="btn" style={{ marginTop: 12 }} disabled={busy} onClick={() => void finish()}>End the test</button>
        </>
      ) : (
        <>
          {t.state === "passed" && <p>You passed.</p>}
          {t.state === "failed" && <p>Both attempts are used{judging ? "; the last submissions are still being judged" : ""}.</p>}
          {(t.state === "locked" || t.state === "ready" || t.state === "preparing") && (
            <>
              <p>Solve {FINAL_TEST.toPass} of {FINAL_TEST.problems} new problems in {FINAL_TEST.hours} hours. {t.attemptsLeft === FINAL_TEST.attempts ? `You have ${t.attemptsLeft} attempts, at least ${FINAL_TEST.gapDays} days apart.` : "You have one attempt left, with different problems."}</p>
              <ul>
                <li>The clock keeps running if you close the page.</li>
                <li>You see each verdict, and can submit as often as you like.</li>
                <li>Hints, solutions and AI help are off on the whole site during the test.</li>
              </ul>
              {t.state === "locked" && <p><span className="badge">Opens {fmtDay(t.opensOn!)}</span></p>}
              {t.state === "preparing" && <p className="muted">The next test is still being prepared. Please check again later.</p>}
              {t.state === "ready" && (phone
                ? <p className="muted">Start it on a laptop: the editor needs a bigger screen.</p>
                : <button className="btn btn-primary" disabled={busy} onClick={() => void start()}>Start the test</button>)}
            </>
          )}
        </>
      )}
      {past.length > 0 && (
        <ul className="test-past">
          {past.map((a) => (
            <li key={a.id}>
              <span>Attempt {t.attempts.indexOf(a) + 1}, {fmtStamp(a.startedAt)}: {a.solved} of {a.problems.length} solved</span>
              <span className={`badge${a.passed ? " badge-ok" : ""}`}>{result(a)}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
