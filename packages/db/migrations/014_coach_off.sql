-- The coach is on hold (2026-12-29) until its evals pass, so it starts switched off.
-- An admin turns it on under Admin → Features.
UPDATE llm_features SET enabled = false, updated_at = now() WHERE feature = 'coach';
