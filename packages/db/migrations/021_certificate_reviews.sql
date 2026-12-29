-- Admin review of the certification programme (PLAN §16.3, build step 4). A member is in the queue once the
-- other requirements are met: that is worked out from their work, so only decisions are stored.
ALTER TABLE enrolments
  ADD COLUMN certificate_name text CHECK (char_length(certificate_name) BETWEEN 2 AND 80);  -- confirmed by the member

CREATE TABLE certificate_reviews (
  id             serial PRIMARY KEY,
  enrolment_id   int NOT NULL REFERENCES enrolments(id) ON DELETE CASCADE,
  decision       text NOT NULL CHECK (decision IN ('approved', 'returned')),
  reason         text,                          -- the member sees it
  decided_at     timestamptz NOT NULL,
  decided_by     int REFERENCES users(id) ON DELETE SET NULL,
  asked_again_at timestamptz,                   -- after a "returned": the member wants another review
  CHECK (decision = 'approved' OR reason IS NOT NULL),
  CHECK (decision = 'returned' OR asked_again_at IS NULL)
);
CREATE INDEX certificate_reviews_enrolment_idx ON certificate_reviews (enrolment_id, id);
CREATE UNIQUE INDEX certificate_reviews_approved_idx ON certificate_reviews (enrolment_id) WHERE decision = 'approved';
