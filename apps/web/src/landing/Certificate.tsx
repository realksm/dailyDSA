// The certification programme on the landing page: the offer, the 12 weeks, what stays free, and questions.
// Shown only while Admin → Features → Certifications is on. All numbers come from the shared programme rules.
import { FINAL_TEST, PROGRAMME, PROGRAMME_PRICE_INR } from "@dailydsa/shared";
import type { ReactNode } from "react";
import { CertPaper } from "../components/CertPaper";
import { Split } from "./Split";

const rupees = (n: number) => `₹${n.toLocaleString("en-IN")}`;

const PHASES: { when: string; weeks: number; title: string; body: string }[] = [
  {
    when: `Weeks 1–${PROGRAMME.trackWeeks}`, weeks: PROGRAMME.trackWeeks, title: "One pattern a week",
    body: `A lesson and ${PROGRAMME.ladderSize} problems each week, counted from your own start date. You solve all ${PROGRAMME.ladder}.`,
  },
  {
    when: `Weeks ${PROGRAMME.trackWeeks + 1}–${PROGRAMME.weeks - 1}`, weeks: PROGRAMME.weeks - 1 - PROGRAMME.trackWeeks, title: "Mixed practice",
    body: `Daily problems with the pattern hidden. You need ${PROGRAMME.practice}, and any daily you solve after you start counts.`,
  },
  {
    when: `Week ${FINAL_TEST.week}`, weeks: 1, title: "Final test, then review",
    body: `Solve ${FINAL_TEST.toPass} of ${FINAL_TEST.problems} new problems in ${FINAL_TEST.hours} hours. Then an admin goes through your work and approves it, or sends it back with a reason.`,
  },
];

const COMPARE: [string, string, string][] = [
  ["Daily problems, archive and streak", "Yes", "Yes"],
  ["The eight tracks", "On the site's weekly schedule", "One a week from your own start date"],
  ["Timed final test", "No", "Yes"],
  ["Your work reviewed by an admin", "No", "Yes"],
  ["Certificate anyone can check online", "No", "Yes, once you've earned it"],
];

const QUESTIONS: [string, string][] = [
  ["Can I try it first?", "Yes. Week 1 is free in full, and the track problems you solve in it count if you enrol later."],
  ["What if I fall behind?", `The ${PROGRAMME.weeks} weeks are a minimum. A week stays open until its work is done, so finishing later is fine. You do need to solve something in at least ${PROGRAMME.activeWeeks} different weeks.`],
  ["What if I open a solution?", `The problem still counts once you solve it again, ${PROGRAMME.againDays} days later or more. The reviewer sees that you opened it.`],
  ["What if I don't pass the final test?", `You have two attempts, at least ${FINAL_TEST.gapDays} days apart, with different problems each time.`],
  ["How do I pay?", "Sign in and open the Certifications tab: it says how. An admin confirms your payment and enrols you. The site never asks for card details."],
  ["How does an employer check the certificate?", "Each one has its own ID, a QR code and a public page that says whether it's valid. Nobody needs an account to open it."],
];

export function Certificate({ cta }: { cta: ReactNode }) {
  return (
    <section id="certificate" className="lp-section lp-section-sunk" tabIndex={-1} aria-labelledby="certificate-title">
      <div className="lp-section-head">
        <h2 id="certificate-title" data-split-reveal><Split text="Twelve weeks. One certificate you have to earn." /></h2>
        <p className="lp-section-lede">
          A paid programme on top of the free site. You learn all eight patterns, sit a timed final test, and an admin reviews your
          work before a certificate is issued.
        </p>
      </div>

      <div className="lp-cert-offer" data-reveal-group>
        <div role="img" aria-label="Sample of the Certificate of Internship, made out to a made-up name"><CertPaper /></div>
        <div>
          <p className="lp-cert-price">
            {rupees(PROGRAMME_PRICE_INR.now)} <s><span className="sr-only">Regular price </span>{rupees(PROGRAMME_PRICE_INR.list)}</s>
          </p>
          <p><strong>Paying enrols you. It doesn't buy the certificate.</strong></p>
          <p>You get a PDF and a public page with its own link and QR code. Week 1 is free, so you can see how it works before you pay.</p>
          {cta}
        </div>
      </div>

      <ol className="lp-phases" data-reveal-group>
        {PHASES.map((p) => (
          <li key={p.when}>
            <span className="lp-phase-sq" aria-hidden="true">{Array.from({ length: p.weeks }, (_, i) => <i key={i} />)}</span>
            <span className="lp-phase-when">{p.when}</span>
            <h3>{p.title}</h3>
            <p>{p.body}</p>
          </li>
        ))}
      </ol>

      <div className="lp-cert-more">
        <div>
          <h3 id="compare-title">What's free, what's in the programme</h3>
          <table className="lp-compare" aria-labelledby="compare-title">
            <thead><tr><td /><th scope="col">Free</th><th scope="col">Programme</th></tr></thead>
            <tbody>
              {COMPARE.map(([what, free, paid]) => (
                <tr key={what}><th scope="row">{what}</th><td data-no={free === "No" || undefined}>{free}</td><td>{paid}</td></tr>
              ))}
              <tr><th scope="row">Price</th><td>{rupees(0)}</td><td>{rupees(PROGRAMME_PRICE_INR.now)}</td></tr>
            </tbody>
          </table>
        </div>
        <div>
          <h3>Questions</h3>
          <div className="lp-faq">
            {QUESTIONS.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}
          </div>
        </div>
      </div>
    </section>
  );
}
