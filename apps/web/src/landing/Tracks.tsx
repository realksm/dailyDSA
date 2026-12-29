// The tracks: eight tabs and one panel, so every pattern gets the same room.
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { hasDiagram, PatternDiagram } from "../components/PatternDiagram";
import { ICONS, type IconName } from "../icons";
import { Split } from "./Split";
// Each track's ladder titles, first "How to spot it" clue and weekend count, read from problems/_tracks/ at build time.
import { PLANNED, TRACKS } from "virtual:landing-tracks";

const Icon = ({ name }: { name: IconName }) => <svg viewBox="0 0 24 24" aria-hidden="true" className="lp-icon" dangerouslySetInnerHTML={{ __html: ICONS[name] }} />;

export function Tracks() {
  const [at, setAt] = useState(0);
  const tabs = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const height = useRef(0);
  const t = TRACKS[at];

  // A taller or shorter panel moves everything below it: re-measure the scroll-driven scenes.
  useEffect(() => {
    const h = panel.current?.offsetHeight ?? 0;
    if (height.current && h !== height.current) ScrollTrigger.refresh();
    height.current = h;
  }, [at]);

  const onKey = (e: KeyboardEvent) => {
    const n = TRACKS.length;
    const to = { ArrowRight: at + 1, ArrowDown: at + 1, ArrowLeft: at - 1, ArrowUp: at - 1, Home: 0, End: n - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    const next = (to + n) % n;
    setAt(next);
    tabs.current?.querySelectorAll<HTMLElement>('[role="tab"]')[next]?.focus();
  };

  return (
    <section id="tracks" className="lp-section" tabIndex={-1} aria-labelledby="tracks-title">
      <div className="lp-section-head">
        <h2 id="tracks-title" data-split-reveal><Split text="Learn the pattern, then climb it." /></h2>
        <p className="lp-section-lede">
          A lesson (how to spot it, the core idea, template code, common mistakes) and five problems from easy to hard, each with
          three hints. Tracks stay open, so joining late is fine.
        </p>
      </div>
      {t && (
        <div className="lp-tracks">
          <div className="lp-track-tabs" role="tablist" aria-label="Tracks" ref={tabs} onKeyDown={onKey}>
            {TRACKS.map((x, i) => (
              <button key={x.slug} type="button" role="tab" id={`track-tab-${x.slug}`} aria-selected={i === at} aria-controls="track-panel" tabIndex={i === at ? 0 : -1} onClick={() => setAt(i)}>{x.name}</button>
            ))}
          </div>
          <div className="lp-track" role="tabpanel" id="track-panel" aria-labelledby={`track-tab-${t.slug}`} ref={panel}>
            {hasDiagram(t.slug) && <PatternDiagram key={t.slug} pattern={t.slug} className="lp-track-pd" />}
            <p className="lp-track-clue"><span className="lp-eyebrow">Spot it</span>{t.clue}</p>
            <ol aria-label={`${t.name} ladder, easiest first`}>
              {t.ladder.map((p, i) => <li key={p}><span className="mono" aria-hidden="true">{i + 1}</span>{p}</li>)}
            </ol>
            <p className="lp-track-meta"><Icon name="lesson" />Lesson<span aria-hidden="true">·</span><Icon name="hint" />3 hints each{t.weekend > 0 && <><span aria-hidden="true">·</span>{t.weekend} weekend problem{t.weekend === 1 ? "" : "s"}</>}</p>
          </div>
        </div>
      )}
      {PLANNED.length > 0 && (
        <p className="lp-planned">
          <span className="lp-eyebrow">Planned next</span>
          {PLANNED.map((p) => <span key={p} className="lp-chip lp-chip-muted">{p}</span>)}
        </p>
      )}
    </section>
  );
}
