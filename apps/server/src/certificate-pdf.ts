// The certificate as a PDF: one A4 landscape page with the same facts as its public page, and a QR code to it.
import { createRequire } from "node:module";
import PDFDocument from "pdfkit";
import QRCode from "qrcode";
import { CERTIFICATE_TEXT, CERTIFICATE_TITLE, type CertificateView } from "@dailydsa/shared";

const files = createRequire(import.meta.url);
/** Each font comes in files per range of letters; a name can need more than one. */
const family = (name: string, weight: number) =>
  ["latin", "latin-ext", "vietnamese"].map((part) => files.resolve(`@fontsource/${name}/files/${name}-${part}-${weight}-normal.woff`));
const FONTS = { text: family("ibm-plex-sans", 400), bold: family("ibm-plex-sans", 600), display: family("bricolage-grotesque", 800) };
type Font = keyof typeof FONTS;

const INK = "#15112a", MUTED = "#5d5875", ACCENT = "#5b3df5", BAD = "#c2321f";
const day = (d: string) => new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${d}T00:00:00Z`));

/** The code on the PDF, for the public page. Drawn without a margin: the paper around it is empty. */
export const certificateQr = (url: string): Promise<string> => QRCode.toString(url, { type: "svg", errorCorrectionLevel: "M", margin: 0, color: { dark: INK, light: "#0000" } });

export function certificatePdf(c: CertificateView, url: string): Promise<Buffer> {
  const doc = new PDFDocument({ size: "A4", layout: "landscape", margin: 0, info: { Title: `${CERTIFICATE_TITLE}: ${c.name}`, Author: c.issuer, Subject: c.id } });
  const chunks: Buffer[] = [];
  const done = new Promise<Buffer>((resolve, reject) => {
    doc.on("data", (b: Buffer) => chunks.push(b)).on("end", () => resolve(Buffer.concat(chunks))).on("error", reject);
  });
  for (const [name, parts] of Object.entries(FONTS)) parts.forEach((file, i) => doc.registerFont(`${name}${i}`, file));
  const has = (font: string, ch: string) => (doc.font(font) as unknown as { _font: { font: { hasGlyphForCodePoint(n: number): boolean } } })._font.font.hasGlyphForCodePoint(ch.codePointAt(0)!);

  /** One line at `x` (or centred on it), made smaller until it fits `max`. */
  const line = (s: string, x: number, y: number, size: number, o: { font?: Font; color?: string; align?: "left" | "center"; max?: number } = {}) => {
    const font = o.font ?? "text";
    const runs: { font: string; s: string }[] = [];
    for (const ch of s) {
      const f = `${font}${Math.max(0, FONTS[font].findIndex((_, i) => has(`${font}${i}`, ch)))}`;
      if (runs.at(-1)?.font === f) runs.at(-1)!.s += ch;
      else runs.push({ font: f, s: ch });
    }
    const width = (z: number) => runs.reduce((w, r) => w + doc.font(r.font).fontSize(z).widthOfString(r.s), 0);
    const z = Math.min(size, (size * (o.max ?? 700)) / width(size));
    let at = o.align === "left" ? x : x - width(z) / 2;
    doc.fillColor(o.color ?? INK);
    for (const r of runs) {
      doc.font(r.font).fontSize(z).text(r.s, at, y, { lineBreak: false, baseline: "alphabetic" });
      at += doc.widthOfString(r.s);
    }
  };

  const W = doc.page.width, H = doc.page.height, mid = W / 2;
  doc.rect(24, 24, W - 48, H - 48).lineWidth(2).stroke(INK);
  doc.rect(31, 31, W - 62, H - 62).lineWidth(0.6).stroke(ACCENT);

  line(c.issuer, mid, 92, 16, { font: "bold", color: MUTED });
  line(CERTIFICATE_TITLE, mid, 150, 42, { font: "display" });
  line("This certifies that", mid, 194, 14, { color: MUTED });
  line(c.name, mid, 244, 34, { font: "display", color: ACCENT });
  doc.moveTo(mid - 190, 260).lineTo(mid + 190, 260).lineWidth(0.8).stroke(MUTED);
  line(CERTIFICATE_TEXT, mid, 294, 14.5);
  line(`${day(c.startedOn)} to ${day(c.completedOn)}`, mid, 320, 13, { color: MUTED });

  // The signer, bottom left.
  line(c.signer.name, 80, 446, 17, { font: "bold", align: "left", max: 260 });
  doc.moveTo(80, 456).lineTo(330, 456).lineWidth(0.8).stroke(INK);
  line(c.signer.title, 80, 474, 12, { color: MUTED, align: "left", max: 260 });
  line(c.issuer, 80, 491, 12, { color: MUTED, align: "left", max: 260 });

  // The QR code, bottom right, with the four modules of quiet space it needs.
  const { modules } = QRCode.create(url, { errorCorrectionLevel: "M" });
  const size = 104, m = size / modules.size, qx = W - 80 - size, qy = 384;
  for (let r = 0; r < modules.size; r++) for (let k = 0; k < modules.size; k++) if (modules.get(r, k)) doc.rect(qx + k * m, qy + r * m, m, m);
  doc.fill(INK);
  doc.link(qx, qy, size, size, url);
  line("Scan to check it", qx + size / 2, qy + size + 16, 11, { color: MUTED });
  line(`Certificate ID: ${c.id}`, mid, 526, 11);
  line(url, mid, 543, 10, { color: MUTED });
  doc.link(mid - 240, 532, 480, 16, url);

  if (c.status !== "valid") {
    doc.save().rotate(-20, { origin: [mid, H / 2] }).fillOpacity(0.16);
    line(c.status === "sample" ? "SAMPLE" : "REVOKED", mid, H / 2 + 60, 170, { font: "display", color: BAD });
    doc.restore();
    if (c.status === "sample") line("Sample: not a valid certificate", mid, 62, 11, { font: "bold", color: BAD });
  }
  doc.end();
  return done;
}
