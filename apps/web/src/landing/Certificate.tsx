// The certification programme on the landing page, told as one story: the 12 weeks fill in, week 12 is the final test,
// the certificate completes itself, and only then the price, what stays free, and questions.
// Shown only while Admin → Features → Certifications is on, and always in the landing-only build (to read, nothing to click). All numbers come from the shared programme rules.
import { FINAL_TEST, PROGRAMME, PROGRAMME_PRICE_INR, SAMPLE_CERTIFICATE } from "@dailydsa/shared";
import { gsap } from "gsap";
import type { ReactNode } from "react";
import { CertPaper } from "../components/CertPaper";
import { ICONS } from "../icons";
import { Link } from "../router";
import { LANDING_ONLY } from "../site";
import sampleQr from "./sample-qr.svg";
import { Split } from "./Split";

const rupees = (n: number) => `₹${n.toLocaleString("en-IN")}`;

const PHASES: { when: string; from: number; weeks: number; title: string; body?: string }[] = [
  {
    when: `Weeks 1–${PROGRAMME.trackWeeks}`, from: 1, weeks: PROGRAMME.trackWeeks, title: "One pattern a week",
    body: `A lesson and ${PROGRAMME.ladderSize} problems each week, counted from your own start date. You solve all ${PROGRAMME.ladder}.`,
  },
  {
    when: `Weeks ${PROGRAMME.trackWeeks + 1}–${PROGRAMME.weeks - 1}`, from: PROGRAMME.trackWeeks + 1, weeks: PROGRAMME.weeks - 1 - PROGRAMME.trackWeeks, title: "Mixed practice",
    body: `Daily problems with the pattern hidden. You need ${PROGRAMME.practice}, and any daily you solve after you start counts.`,
  },
  // Its details are the block right below the line.
  { when: `Week ${FINAL_TEST.week}`, from: FINAL_TEST.week, weeks: 1, title: "Final test" },
];

/** true / false draw a tick / a dash; text goes next to a tick. */
const COMPARE: [string, boolean | string, boolean | string][] = [
  ["Daily problems, archive and streak", true, true],
  ["The eight tracks", "Site's schedule", "Your start date"],
  ["Timed final test", false, true],
  ["Your work reviewed by an admin", false, true],
  ["Certificate anyone can check online", false, "Once earned"],
];

const QUESTIONS: [string, string][] = [
  ["Can I try it first?", "Yes. Week 1 is free in full, and the track problems you solve in it count if you enrol later."],
  ["What if I fall behind?", `The ${PROGRAMME.weeks} weeks are a minimum. A week stays open until its work is done, so finishing later is fine. You do need to solve something in at least ${PROGRAMME.activeWeeks} different weeks.`],
  ["What if I open a solution?", `The problem still counts once you solve it again, ${PROGRAMME.againDays} days later or more. The reviewer sees that you opened it.`],
  ["What if I don't pass the final test?", `You have two attempts, at least ${FINAL_TEST.gapDays} days apart, with different problems each time.`],
  ["How do I pay?", "Sign in and open the Certifications tab: it says how. An admin confirms your payment and enrols you. The site never asks for card details."],
];

/** What the sample test panel shows when it comes to rest, in seconds left. */
const TEST_LEFT = 41 * 60 + 12;
const clock = (s: number) => [s / 3600, (s / 60) % 60, s % 60].map((n) => String(Math.floor(n)).padStart(2, "0")).join(":");

const Svg = ({ name }: { name: "check" | "chevron" }) => <svg viewBox="0 0 24 24" aria-hidden="true" className="lp-icon" dangerouslySetInnerHTML={{ __html: ICONS[name] }} />;

function Has({ v }: { v: boolean | string }) {
  if (v === false) return <><span className="lp-compare-no" aria-hidden="true" /><span className="sr-only">No</span></>;
  return <span className="lp-compare-yes"><Svg name="check" /><span className={v === true ? "sr-only" : undefined}>{v === true ? "Yes" : v}</span></span>;
}

export function Certificate({ cta }: { cta: ReactNode }) {
  return (
    <section id="certificate" className="lp-section lp-section-sunk" tabIndex={-1} aria-labelledby="certificate-title">
      <div className="lp-cert-head">
        <h2 id="certificate-title" data-split-reveal><Split text="Twelve weeks. One certificate you have to earn." /></h2>
        <p className="lp-section-lede">
          A paid programme on top of the free site. You learn all eight patterns, sit a timed final test, and an admin reviews your
          work before a certificate is issued.
        </p>
      </div>

      <ol className="lp-weeks">
        {PHASES.map((p) => (
          <li key={p.when} data-test={p.from === FINAL_TEST.week || undefined}>
            <span className="lp-weeks-sq" aria-hidden="true">
              {Array.from({ length: p.weeks }, (_, i) => <span key={i}>{p.from + i}<i>{p.from + i}</i></span>)}
            </span>
            <div>
              <span className="lp-weeks-when">{p.when}</span>
              <h3>{p.title}</h3>
              {p.body && <p>{p.body}</p>}
            </div>
          </li>
        ))}
      </ol>

      <div className="lp-exam">
        <div>
          <h3>{FINAL_TEST.toPass} of {FINAL_TEST.problems} new problems in {FINAL_TEST.hours} hours.</h3>
          <p>
            Hints, solutions and AI help are off. Pass, and an admin goes through the code you wrote over the {PROGRAMME.weeks} weeks,
            then approves it or sends it back with a reason.
          </p>
        </div>
        <div className="lp-exam-panel" role="img" aria-label={`Example of a final test: ${FINAL_TEST.toPass} of ${FINAL_TEST.problems} problems accepted with 41 minutes left, which is a pass`}>
          <p className="lp-exam-top"><span>Final test</span><span className="mono" data-clock>{clock(TEST_LEFT)}</span></p>
          <ul>
            {Array.from({ length: FINAL_TEST.problems }, (_, i) => (
              <li key={i} data-done={i < FINAL_TEST.toPass || undefined}>
                <span className="lp-sq"><i /></span><span>Problem {i + 1}</span><span className="lp-exam-v">{i < FINAL_TEST.toPass ? "Accepted" : "Not solved"}</span>
              </li>
            ))}
          </ul>
          <p className="lp-exam-foot"><strong>Passed.</strong> Next: an admin reviews the work.</p>
        </div>
      </div>

      <div className="lp-cert-show">
        <div role="img" aria-label="Sample of the Certificate of Internship, made out to a made-up name"><CertPaper qr={LANDING_ONLY ? sampleQr : undefined} /></div>
        <div>
          <h3>Anyone can check it.</h3>
          <p>Each certificate has its own ID, QR code and public page that says whether it's valid. An employer needs no account to open it.</p>
          {!LANDING_ONLY && <p>Scan the sample, or <Link to={`/certificates/${SAMPLE_CERTIFICATE.id}`}>open its page</Link>.</p>}
        </div>
      </div>

      <div className="lp-cert-offer" data-reveal-group>
        <p className="lp-cert-price">
          {rupees(PROGRAMME_PRICE_INR.now)} <s><span className="sr-only">Regular price </span>{rupees(PROGRAMME_PRICE_INR.list)}</s>
        </p>
        <p><strong>Paying enrols you. It doesn't buy the certificate.</strong> Week 1 is free, so you can see how it works before you pay.</p>
        {cta}
      </div>

      <div className="lp-cert-more">
        <h3 id="compare-title">What's free, what's in the programme</h3>
        <table className="lp-compare" aria-labelledby="compare-title">
          <thead><tr><td /><th scope="col">Free</th><th scope="col">Programme</th></tr></thead>
          <tbody>
            {COMPARE.map(([what, free, paid]) => (
              <tr key={what}><th scope="row">{what}</th><td><Has v={free} /></td><td><Has v={paid} /></td></tr>
            ))}
            <tr><th scope="row">Price</th><td>{rupees(0)}</td><td>{rupees(PROGRAMME_PRICE_INR.now)}</td></tr>
          </tbody>
        </table>
      </div>

      <div className="lp-cert-more">
        <h3>Questions</h3>
        <div className="lp-faq">
          {QUESTIONS.map(([q, a]) => <details key={q}><summary>{q}<Svg name="chevron" /></summary><p>{a}</p></details>)}
        </div>
      </div>
    </section>
  );
}

/** The story's motion, inside the caller's gsap.matchMedia (never under reduced motion): the markup is already the end of it. */
export function animateCertificate(section: Element) {
  const all = (q: string) => section.querySelectorAll<HTMLElement>(q);

  // The weeks fill as you scroll past them; each phase's words arrive with its first week.
  const weeks = section.querySelector(".lp-weeks")!;
  const line = gsap.timeline({ defaults: { ease: "none" }, scrollTrigger: { trigger: weeks, start: "top 80%", end: "top 25%", scrub: 0.4 } });
  line.fromTo(all(".lp-weeks-sq i"), { clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)", duration: 1, stagger: 1 });

  // The test: the clock runs down while the problems are accepted.
  const exam = section.querySelector(".lp-exam-panel")!;
  const face = exam.querySelector<HTMLElement>("[data-clock]")!;
  const left = { s: FINAL_TEST.hours * 3600 };
  const show = () => { face.textContent = clock(left.s); };
  show();
  gsap.timeline({ scrollTrigger: { trigger: exam, start: "top 62%", once: true } })
    .to(left, { s: TEST_LEFT, duration: 1.8, ease: "power2.inOut", onUpdate: show })
    .from(exam.querySelectorAll("[data-done] .lp-sq i"), { scale: 0, duration: 0.3, stagger: 0.5, ease: "back.out(2)" }, 0.4)
    .from(exam.querySelectorAll("[data-done] .lp-exam-v"), { opacity: 0, duration: 0.25, stagger: 0.5 }, 0.45)
    .from(exam.querySelector(".lp-exam-foot"), { opacity: 0, y: 8, duration: 0.4, ease: "power3.out" }, 1.8);

  // The certificate completes itself: name, dates, signature, QR code. The Sample stamp is there from the start.
  const paper = section.querySelector(".lp-cert-show .cert-paper")!;
  const write = { clipPath: "inset(0 100% 0 0)", duration: 0.7, ease: "power2.inOut" };
  gsap.timeline({ scrollTrigger: { trigger: paper, start: "top 55%", once: true } })
    .from(paper.querySelector(".cert-name"), write)
    .from(paper.querySelector(".cert-text + .cert-meta"), { opacity: 0, duration: 0.3 }, ">-0.1")
    .from(paper.querySelector(".cert-sign strong"), write, ">-0.1")
    .from(paper.querySelector(".cert-qr img"), { clipPath: "inset(0 0 100% 0)", duration: 0.6, ease: "steps(8)" }, ">-0.1");

  return () => { face.textContent = clock(TEST_LEFT); };
}
