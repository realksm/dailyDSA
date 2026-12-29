// The name printed on a certificate: letters of any script, spaces, dots, apostrophes and hyphens.
import { z } from "zod";

export const CertificateName = z
  .string()
  .transform((s) => s.normalize("NFC").trim().replace(/\s+/g, " "))
  .pipe(z.string().min(2, "Enter your full name.").max(80, "At most 80 characters.").regex(/^\p{L}[\p{L}\p{M} .'’-]*$/u, "Use letters, spaces, dots, apostrophes and hyphens only."));
