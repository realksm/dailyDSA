-- "Request an invite" on the landing page: people without a code ask for one, an admin sends it.
-- Signing up still needs a code. An admin deletes a request to forget the person's details.
CREATE TABLE invite_requests (
  id serial PRIMARY KEY,
  email text NOT NULL CHECK (email = lower(email)),
  name text NOT NULL,
  note text NOT NULL DEFAULT '',
  wants_certificate boolean NOT NULL DEFAULT false,
  requested_at timestamptz NOT NULL DEFAULT now(),
  invite_code text REFERENCES invite_codes (code) ON DELETE SET NULL,
  invited_at timestamptz,
  UNIQUE (email)
);
