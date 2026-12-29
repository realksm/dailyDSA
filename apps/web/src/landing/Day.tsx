// "Four steps, every day": the steps scroll past one problem screen that stays put and changes with them.
// The screen follows whichever step is at the reading line, so it works the same without motion.
import { useEffect, useRef, useState } from "react";
import { ICONS, type IconName } from "../icons";
import { Split } from "./Split";

const STEPS: { icon: IconName; title: string; body: string }[] = [
  { icon: "read", title: "Read it cold", body: "It lands at midnight IST with its pattern hidden. Working out which idea it needs is half the exercise." },
  { icon: "run", title: "Run on the samples", body: "The input is already read into variables; you write solve(). Run checks the samples and your own input." },
  { icon: "submit", title: "Submit to every test", body: "Hidden tests included, with time and memory for each." },
  { icon: "unlock", title: "See how others did it", body: "Solve it and the pattern is revealed, with a link to its track, plus the official and everyone's accepted solutions." },
];
const TESTS = 12;

const Icon = ({ name }: { name: IconName }) => <svg viewBox="0 0 24 24" aria-hidden="true" className="lp-icon" dangerouslySetInnerHTML={{ __html: ICONS[name] }} />;

/** The solution to the page's invented problem, Still Water: in the hero and here. */
export function StillWaterCode() {
  return (
    <>
      <span className="ln"><b className="k">int</b> <b className="f">solve</b>(<b className="k">int</b> n, <b className="k">int</b> h, <b className="t">vector</b>&lt;<b className="k">int</b>&gt;&amp; a) {"{"}</span>
      <span className="ln">    <b className="k">int</b> best = <b className="n">0</b>, run = <b className="n">0</b>;</span>
      <span className="ln">    <b className="k">for</b> (<b className="k">int</b> x : a) {"{"}</span>
      <span className="ln">        run = x &lt;= h ? run + <b className="n">1</b> : <b className="n">0</b>;</span>
      <span className="ln">        best = <b className="f">max</b>(best, run);</span>
      <span className="ln">    {"}"}</span>
      <span className="ln">    <b className="k">return</b> best;</span>
      <span className="ln">{"}"}</span>
    </>
  );
}

function Screen({ step }: { step: number }) {
  const on = (i: number) => ({ "data-on": step === i || undefined });
  return (
    <div className="lp-screen" data-step={step} aria-hidden="true">
      <header>
        <strong>Still Water</strong>
        {step < 3
          ? <span className="lp-chip lp-chip-muted"><Icon name="hidden" />pattern hidden</span>
          : <span className="lp-chip"><Icon name="unlock" />sliding window</span>}
      </header>
      <div className="lp-screen-body">
        <div className="lp-screen-read" {...on(0)}>
          <p>A buoy logs <i>n</i> wave heights. Find the longest run of readings that are all at most <i>h</i>.</p>
          <p className="mono lp-muted">1 ≤ n ≤ 2·10⁵ · 1 s · 256 MB</p>
          <dl>
            <div><dt>Sample input</dt><dd className="mono">5 4{"\n"}3 4 9 1 2</dd></div>
            <div><dt>Output</dt><dd className="mono">2</dd></div>
          </dl>
        </div>
        <div className="lp-screen-code" data-on={step === 1 || step === 2 || undefined}>
          <pre className="mono"><StillWaterCode /></pre>
          <div className="lp-screen-out">
            <div {...on(1)}>
              <p><span className="lp-badge lp-tone-ok">Samples pass</span><span className="mono lp-muted">Run · 2/2</span></p>
              <p className="mono lp-muted">Your own input: 3 1 / 5 5 5 → 0</p>
            </div>
            <div {...on(2)}>
              <p><span className="lp-badge lp-tone-ok">Accepted</span><span className="mono lp-muted">{TESTS}/{TESTS} · 41 ms · 5.2 MB</span></p>
              <div className="lp-tests">{Array.from({ length: TESTS }, (_, i) => <span key={i} className="lp-sq"><i style={{ transitionDelay: `${i * 35}ms` }} /></span>)}</div>
            </div>
          </div>
        </div>
        <ul className="lp-screen-after" {...on(3)}>
          <li><Icon name="unlock" /><span><strong>The pattern: sliding window</strong>Practise it in its track</span></li>
          <li><Icon name="read" /><span><strong>The official solution</strong>With the idea explained</span></li>
          <li><Icon name="submit" /><span><strong>Everyone's accepted solutions</strong>In C++, Java and Python</span></li>
        </ul>
      </div>
    </div>
  );
}

export function Day() {
  const [step, setStep] = useState(0);
  const list = useRef<HTMLOListElement>(null);
  useEffect(() => {
    // One line across the window: the step crossing it is the current one. Just under the middle, or lower
    // in one column, where the screen covers the top half.
    const line = window.matchMedia("(max-width: 900px)").matches ? 70 : 58;
    const seen = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) setStep(Number((e.target as HTMLElement).dataset.i));
    }, { rootMargin: `-${line}% 0px -${99 - line}% 0px` });
    list.current!.querySelectorAll("li").forEach((li) => seen.observe(li));
    return () => seen.disconnect();
  }, []);
  return (
    <section id="day" className="lp-section" tabIndex={-1} aria-labelledby="day-title">
      <div className="lp-section-head">
        <h2 id="day-title" data-split-reveal><Split text="Four steps, every day." /></h2>
        <p className="lp-section-lede">Weekdays bring a mixed, easier problem of any pattern. Spotting what it needs is the point.</p>
      </div>
      <div className="lp-screen-wrap"><Screen step={step} /></div>
      <ol className="lp-steps" ref={list}>
        {STEPS.map((s, i) => (
          <li key={s.title} className="lp-step" data-i={i} data-now={i === step || undefined}>
            <span className="lp-step-num" aria-hidden="true">{i + 1}</span>
            <div><h3>{s.title}</h3><p>{s.body}</p></div>
          </li>
        ))}
      </ol>
    </section>
  );
}
