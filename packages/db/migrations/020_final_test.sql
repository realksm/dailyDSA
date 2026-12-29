-- The final test of the certification programme (PLAN §16.3, build step 3). Its problems have their own
-- kind and live in a private repo; nothing else on the site shows or picks them.
ALTER TYPE problem_kind ADD VALUE 'test';

CREATE TABLE test_attempts (
  id           serial PRIMARY KEY,
  user_id      int NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  enrolment_id int NOT NULL REFERENCES enrolments(id) ON DELETE CASCADE,
  started_at   timestamptz NOT NULL,
  ends_at      timestamptz NOT NULL,          -- the server's clock decides, not the browser's
  finished_at  timestamptz,                   -- the member ended it early
  CHECK (ends_at > started_at),
  CHECK (finished_at IS NULL OR finished_at BETWEEN started_at AND ends_at)
);
CREATE INDEX test_attempts_user_idx ON test_attempts (user_id, started_at);

CREATE TABLE test_attempt_problems (
  attempt_id int NOT NULL REFERENCES test_attempts(id) ON DELETE CASCADE,
  position   int NOT NULL CHECK (position >= 1),
  problem_id int NOT NULL REFERENCES problems(id),
  PRIMARY KEY (attempt_id, position),
  UNIQUE (attempt_id, problem_id)
);

-- Set when it was sent during the test, so the result never depends on when the judge got to it.
ALTER TABLE submissions ADD COLUMN test_attempt_id int REFERENCES test_attempts(id) ON DELETE SET NULL;
CREATE INDEX submissions_test_attempt_idx ON submissions (test_attempt_id) WHERE test_attempt_id IS NOT NULL;
