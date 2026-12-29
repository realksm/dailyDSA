// The certificate drawn as its PDF is (apps/server/src/certificate-pdf.ts): light paper in both themes.
import { CERTIFICATE_TEXT, CERTIFICATE_TITLE, type CertificateView } from "@dailydsa/shared";
import { fmtDate } from "../format";

/** Without `c`: the sample on the offer, made out to nobody real. */
export function CertPaper({ c }: { c?: CertificateView }) {
  const status = c?.status ?? "sample";
  const issuer = c?.issuer ?? "dailyDSA";
  return (
    <div className="cert-paper">
      <div className="cert-inner">
        {status !== "valid" && <p className="cert-stamp" data-s={status}>{status === "sample" ? "Sample" : "Revoked"}</p>}
        <p className="cert-issuer">{issuer}</p>
        <p className="cert-title">{CERTIFICATE_TITLE}</p>
        <p className="cert-meta">This certifies that</p>
        <p className="cert-name">{c?.name ?? "Sample Student"}</p>
        <p className="cert-text">{CERTIFICATE_TEXT}</p>
        {c && <p className="cert-meta">{fmtDate(c.startedOn)} to {fmtDate(c.completedOn)}</p>}
        <div className="cert-foot">
          <p className="cert-sign">
            <strong>{c?.signer.name ?? "Sample Signatory"}</strong>
            <span className="cert-meta">{c?.signer.title ?? "Programme Director"}<br />{issuer}</span>
          </p>
          <div className="cert-qr">
            {c ? <img src={`/api/certificates/${c.id}/qr.svg`} width={104} height={104} alt="QR code to this certificate's public page" /> : <span className="cert-qr-none" aria-hidden>QR code</span>}
            <span className="cert-meta">Scan to check it</span>
          </div>
        </div>
        <p className="cert-id">Certificate ID: {c?.id ?? "SAMPLE-0000"}</p>
      </div>
    </div>
  );
}
