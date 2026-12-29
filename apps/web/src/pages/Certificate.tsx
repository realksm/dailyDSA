// /certificates/:id: anyone can check a certificate here, with or without an account.
import { useEffect } from "react";
import { FINAL_TEST, PROGRAMME, SAMPLE_CERTIFICATE, type CertificateView } from "@dailydsa/shared";
import { api } from "../api";
import { CertPaper } from "../components/CertPaper";
import { BrandMark, CopyButton, LoadError, Notice, SkeletonRows, useLoad, useTitle } from "../components/ui";
import { fmtDate } from "../format";
import { Link } from "../router";

export function CertificatePage({ id }: { id: string }) {
  useTitle("Certificate");
  const c = useLoad(() => api.certificate(id), [id]);
  useEffect(() => {
    const m = Object.assign(document.createElement("meta"), { name: "robots", content: "noindex, nofollow" });
    document.head.append(m);
    return () => m.remove();
  }, []);
  return (
    <main className="cert-page stack">
      <Link to="/" className="brand" aria-label="dailyDSA home"><BrandMark /><span>daily<b>DSA</b></span></Link>
      {c.error ? <LoadError error={c.error} retry={c.reload} /> : !c.data ? <SkeletonRows n={6} /> : <Certificate c={c.data} />}
    </main>
  );
}

function Certificate({ c }: { c: CertificateView }) {
  const madeUp = c.id === SAMPLE_CERTIFICATE.id;
  return (
    <>
      <h1 className="sr-only">Certificate {c.id}</h1>
      {c.status === "valid" && <Notice tone="ok"><strong>Valid.</strong> {c.issuer} issued this certificate to {c.name} on {fmtDate(c.completedOn)} and has not revoked it.</Notice>}
      {c.status === "revoked" && <Notice><strong>Revoked.</strong> This certificate is no longer valid.</Notice>}
      {c.status === "sample" && <Notice tone="warn"><strong>Sample.</strong> {madeUp
        ? "The person on it is made up. A real certificate's page looks like this and says Valid at the top."
        : "This is not a valid certificate yet: it still has to be signed by the business that issues it."}</Notice>}
      <CertPaper c={c} />
      {c.status !== "revoked" && (
        <>
          <div className="row row-wrap" style={{ gap: 12 }}>
            <a className="btn" href={`/api/certificates/${c.id}/pdf`} download>Download PDF</a>
            <CopyButton className="btn" text={`${window.location.origin}/certificates/${c.id}`} label="Copy link" />
          </div>
          <section className="cert-section">
            <h2>{madeUp ? "What it takes to earn one" : "What it took"}</h2>
            <ul>
              <li>{PROGRAMME.ladder} problems across {PROGRAMME.trackWeeks} patterns, and {PROGRAMME.practice} mixed practice problems, solved in code. If the solution was opened first, the problem counts only when solved again at least {PROGRAMME.againDays} days later</li>
              <li>At least {PROGRAMME.weeks} weeks, active in {PROGRAMME.activeWeeks} or more of them</li>
              <li>A timed final test: at least {FINAL_TEST.toPass} of {FINAL_TEST.problems} new problems in {FINAL_TEST.hours} hours, with hints, solutions and AI help switched off</li>
              <li>A review of the code by a person before the certificate was issued</li>
            </ul>
            <p className="muted small" style={{ marginTop: 12 }}>Checking a copy? The name, dates and ID on it should be the same as on this page.</p>
          </section>
        </>
      )}
    </>
  );
}
