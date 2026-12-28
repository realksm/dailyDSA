-- AI help (PLAN §14 rules). "Solved with AI help" works like hints: the first explanation of a WA /
-- TLE / MLE / OLE / RE (or, later, a coach message) before the first accepted submit. The latest one
-- counts as activity in history. A Compile Error explanation sets neither.
ALTER TABLE user_problems
  ADD COLUMN first_ai_help_at timestamptz,
  ADD COLUMN last_ai_help_at  timestamptz;

-- When the member accepted the one-time notice that AI help sends their code to an outside provider.
ALTER TABLE users ADD COLUMN ai_notice_at timestamptz;
