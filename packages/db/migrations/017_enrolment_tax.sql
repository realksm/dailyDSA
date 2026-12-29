-- Tax included in what the buyer paid; the referral reward is a share of the rest (PLAN §16.6).
ALTER TABLE enrolments ADD COLUMN tax_inr int NOT NULL DEFAULT 0,
  ADD CONSTRAINT enrolments_tax CHECK (tax_inr BETWEEN 0 AND amount_inr);
