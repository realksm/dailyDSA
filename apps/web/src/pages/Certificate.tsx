// /certificates/:id: anyone can check a certificate here, with or without an account.
import { useEffect } from "react";
import { CERTIFICATE_TEXT, CERTIFICATE_TITLE, type CertificateView } from "@dailydsa/shared";
import { api } from "../api";
import { BrandMark, LoadError, Notice, SkeletonRows, useLoad, useTitle } from "../components/ui";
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
  return (
    <>
      <h1 className="sr-only">Certificate {c.id}</h1>
      {c.status === "valid" && <Notice tone="ok"><strong>Valid.</strong> {c.issuer} issued this certificate.</Notice>}
      {c.status === "revoked" && <Notice><strong>Revoked.</strong> This certificate is no longer valid.</Notice>}
      {c.status === "sample" && <Notice tone="warn"><strong>Sample.</strong> This is not a valid certificate yet: it still has to be signed by the business that issues it.</Notice>}
      <div className="cert-paper">
        {c.status !== "valid" && <span className="cert-mark" aria-hidden>{c.status === "sample" ? "SAMPLE" : "REVOKED"}</span>}
        <p className="small muted">{c.issuer}</p>
        <h2>{CERTIFICATE_TITLE}</h2>
        <p className="small muted">This certifies that</p>
        <p className="name">{c.name}</p>
        <p>{CERTIFICATE_TEXT}</p>
        <p className="small muted" style={{ marginTop: 8 }}>{fmtDate(c.startedOn)} to {fmtDate(c.completedOn)}</p>
        <p style={{ marginTop: 24 }}><strong>{c.signer.name}</strong><br /><span className="small muted">{c.signer.title}, {c.issuer}</span></p>
        <p className="small muted" style={{ marginTop: 16, overflowWrap: "anywhere" }}>Certificate ID: {c.id}</p>
      </div>
      {c.status !== "revoked" && <p><a className="btn" href={`/api/certificates/${c.id}/pdf`} download>Download PDF</a></p>}
    </>
  );
}
