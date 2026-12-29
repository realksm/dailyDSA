// The certificate drawn as its PDF is (apps/server/src/certificate-pdf.ts): light paper in both themes.
import { CERTIFICATE_TEXT, CERTIFICATE_TITLE, SAMPLE_CERTIFICATE, type CertificateView } from "@dailydsa/shared";
import { fmtDate } from "../format";

/** Without `c`: the sample, made out to nobody real. `qr`: a picture to use where there is no server to draw it. */
export function CertPaper({ c = SAMPLE_CERTIFICATE, qr }: { c?: CertificateView; qr?: string }) {
  return (
    <div className="cert-paper">
      <div className="cert-inner">
        {c.status !== "valid" && <p className="cert-stamp" data-s={c.status}>{c.status === "sample" ? "Sample" : "Revoked"}</p>}
        <p className="cert-issuer">{c.issuer}</p>
        <p className="cert-title">{CERTIFICATE_TITLE}</p>
        <p className="cert-meta">This certifies that</p>
        <p className="cert-name">{c.name}</p>
        <p className="cert-text">{CERTIFICATE_TEXT}</p>
        <p className="cert-meta">{fmtDate(c.startedOn)} to {fmtDate(c.completedOn)}</p>
        <div className="cert-foot">
          <p className="cert-sign">
            <strong>{c.signer.name}</strong>
            <span className="cert-meta">{c.signer.title}<br />{c.issuer}</span>
          </p>
          <div className="cert-qr">
            <img src={qr ?? `/api/certificates/${c.id}/qr.svg`} width={104} height={104} alt="QR code to this certificate's public page" />
            <span className="cert-meta">Scan to check it</span>
          </div>
        </div>
        <p className="cert-id">Certificate ID: {c.id}</p>
      </div>
    </div>
  );
}
