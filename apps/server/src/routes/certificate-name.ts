// The name printed on a certificate: Latin letters (the certificate is in English and
// its fonts have no others), spaces, dots, apostrophes and hyphens.
import { z } from "zod";

export const CertificateName = z
  .string()
  .transform((s) => s.normalize("NFC").trim().replace(/\s+/g, " "))
  .pipe(z.string().min(2, "Enter your full name.").max(80, "At most 80 characters.").regex(/^\p{Script=Latin}[\p{Script=Latin} .'’-]*$/u, "Use English (Latin) letters, spaces, dots, apostrophes and hyphens only."));
