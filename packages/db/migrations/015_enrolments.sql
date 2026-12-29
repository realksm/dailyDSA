-- Certifications (PLAN §16), step 1: who is enrolled in the 12-week programme, and what they paid.
-- Enrolling never issues a certificate. An admin records the payment, made outside the site for now.
CREATE TABLE enrolments (
  id            serial PRIMARY KEY,
  user_id       int  NOT NULL REFERENCES users(id),
  starts_on     date NOT NULL,                       -- IST; week 1 opens on this day
  amount_inr    int  NOT NULL CHECK (amount_inr >= 0), -- whole rupees
  paid_on       date NOT NULL,
  reference     text NOT NULL,                       -- UPI / bank reference or receipt number
  created_by    int  REFERENCES users(id) ON DELETE SET NULL,
  created_at    timestamptz NOT NULL DEFAULT now(),
  cancelled_at  timestamptz,
  cancelled_by  int  REFERENCES users(id) ON DELETE SET NULL,
  cancel_reason text,
  CHECK ((cancelled_at IS NULL) = (cancel_reason IS NULL))
);
-- One running enrolment per member; a cancelled one stays as a record.
CREATE UNIQUE INDEX enrolments_one_active ON enrolments (user_id) WHERE cancelled_at IS NULL;

-- On/off switches for features that aren't AI (those are in llm_features).
CREATE TABLE site_features (
  feature    text PRIMARY KEY,
  enabled    boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by int REFERENCES users(id) ON DELETE SET NULL
);
INSERT INTO site_features (feature) VALUES ('certifications');
