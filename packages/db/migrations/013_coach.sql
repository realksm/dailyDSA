-- The AI coach (PLAN §14.3): one conversation per member and problem, so the panel reopens where it
-- stopped. A question is stored together with its answer, once the answer is complete. Messages are
-- deleted after 30 days, like the prompts in llm_calls (the AI notice promises it).
CREATE TABLE coach_messages (
  id          bigserial PRIMARY KEY,
  user_id     int NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  problem_id  int NOT NULL REFERENCES problems(id) ON DELETE CASCADE,
  role        text NOT NULL CHECK (role IN ('user', 'assistant')),
  content     text NOT NULL,
  fallback    boolean NOT NULL DEFAULT false,       -- both messages of an exchange that ended in the safe message; not sent to the model again
  injection   text,                                 -- user messages: the known injection phrase found in the message or the code (logged, not blocked)
  created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX coach_messages_conversation ON coach_messages (user_id, problem_id, id);
CREATE INDEX coach_messages_created ON coach_messages (created_at);
