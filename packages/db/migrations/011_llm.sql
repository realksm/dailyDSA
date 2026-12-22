-- The LLM layer (PLAN §14.1). Every model call, cache hit, failure and budget refusal is one llm_calls
-- row; the numbers stay, the prompt and answer are cleared after 30 days (purgeOldLlmText). Cost is in
-- USD from the per-model price table (LLM_PRICES) and counts thinking tokens, which providers bill as
-- output. llm_cache holds accepted answers by a hash of the full prompt, so the same failure asked
-- twice makes no second call. llm_features is the admin's on/off switch per feature (no restart).

CREATE TABLE llm_calls (
  id                  bigserial PRIMARY KEY,
  created_at          timestamptz NOT NULL DEFAULT now(),
  user_id             int REFERENCES users(id) ON DELETE SET NULL,
  feature             text NOT NULL,
  problem_id          int REFERENCES problems(id) ON DELETE SET NULL,
  provider            text NOT NULL,
  model               text NOT NULL,
  prompt_version      text NOT NULL,
  thinking            text NOT NULL,                -- off | low | medium | high | default
  status              text NOT NULL CHECK (status IN ('ok', 'error', 'timeout', 'cancelled', 'refused')),
  error               text,                         -- error code / provider message; refusal reason
  attempts            int NOT NULL DEFAULT 0,       -- provider requests made (0 for a cache hit or refusal)
  fallback_used       boolean NOT NULL DEFAULT false,
  cache_hit           boolean NOT NULL DEFAULT false,
  input_tokens        int NOT NULL DEFAULT 0,
  cached_input_tokens int NOT NULL DEFAULT 0,       -- part of input_tokens served from the provider's prompt cache
  output_tokens       int NOT NULL DEFAULT 0,       -- visible answer tokens
  thinking_tokens     int NOT NULL DEFAULT 0,       -- billed as output, not in output_tokens
  first_token_ms      int,                          -- from the request to the first answer text
  latency_ms          int NOT NULL DEFAULT 0,       -- from the request to the end (retries included)
  cost_usd            numeric(12, 6) NOT NULL DEFAULT 0,
  guardrail           text,                         -- null = not checked; 'pass' or the failure reason
  prompt              jsonb,                        -- { system, messages }: cleared after 30 days
  answer              text                          -- cleared after 30 days
);
CREATE INDEX llm_calls_created ON llm_calls (created_at);
CREATE INDEX llm_calls_user_created ON llm_calls (user_id, created_at);

CREATE TABLE llm_cache (
  key         text PRIMARY KEY,                     -- sha256 of feature, prompt version, model, system, messages
  feature     text NOT NULL,
  model       text NOT NULL,
  answer      text NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now(),
  hits        int NOT NULL DEFAULT 0,
  last_hit_at timestamptz
);
CREATE INDEX llm_cache_created ON llm_cache (created_at);

CREATE TABLE llm_features (
  feature    text PRIMARY KEY,
  enabled    boolean NOT NULL DEFAULT true,
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by int REFERENCES users(id) ON DELETE SET NULL
);
INSERT INTO llm_features (feature) VALUES ('explainer'), ('coach'), ('review'), ('setter'), ('lesson');
