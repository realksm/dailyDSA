-- Referral reward (PLAN §16.6): the member who brought someone in gets a share of what that person paid.
-- The amount is fixed when the enrolment is recorded, so a later change of the rate doesn't touch it.
ALTER TABLE enrolments
  ADD COLUMN referred_by        int REFERENCES users(id),
  ADD COLUMN referral_inr       int CHECK (referral_inr >= 0),
  ADD COLUMN referral_paid_at   timestamptz,
  ADD COLUMN referral_paid_by   int REFERENCES users(id) ON DELETE SET NULL,
  ADD COLUMN referral_reference text,               -- of the payment to the referrer, made outside the site
  ADD CONSTRAINT enrolments_not_self_referred CHECK (referred_by <> user_id),
  ADD CONSTRAINT enrolments_referral_amount CHECK ((referred_by IS NULL) = (referral_inr IS NULL)),
  ADD CONSTRAINT enrolments_referral_payment CHECK ((referral_paid_at IS NULL) = (referral_reference IS NULL)
                                                    AND (referral_paid_at IS NULL OR referred_by IS NOT NULL));
CREATE INDEX enrolments_referred_by_idx ON enrolments (referred_by) WHERE referred_by IS NOT NULL;
