-- Certificates (PLAN §16.7), made when a review is approved. The name is enrolments.certificate_name.
CREATE TABLE certificates (
  id            text PRIMARY KEY,               -- public and random: whoever has it can see the certificate
  enrolment_id  int NOT NULL UNIQUE REFERENCES enrolments(id) ON DELETE CASCADE,
  issued_at     timestamptz NOT NULL,
  -- What it was issued under. NULL while no business and signer are configured: it is shown as a sample.
  issuer        text,
  signer_name   text,
  signer_title  text,
  revoked_at    timestamptz,
  revoked_by    int REFERENCES users(id) ON DELETE SET NULL,
  revoke_reason text,                           -- for the member and the admins, not on the public page
  CHECK ((issuer IS NULL) = (signer_name IS NULL) AND (issuer IS NULL) = (signer_title IS NULL)),
  CHECK ((revoked_at IS NULL) = (revoke_reason IS NULL))
);
INSERT INTO certificates (id, enrolment_id, issued_at)
  SELECT 'DSA-' || upper(replace(gen_random_uuid()::text, '-', '')), enrolment_id, decided_at FROM certificate_reviews WHERE decision = 'approved';
