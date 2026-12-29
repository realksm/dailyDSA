-- The certification programme's weeks (PLAN §16.2): one track a week, in this order, counted from the
-- member's own start day. Week 1 is the free trial.
CREATE TABLE programme_weeks (
  week         int  PRIMARY KEY CHECK (week BETWEEN 1 AND 8),
  pattern_slug text NOT NULL UNIQUE REFERENCES patterns(slug)
);
INSERT INTO programme_weeks (week, pattern_slug) VALUES
  (1, 'two-pointers'), (2, 'sliding-window'), (3, 'prefix-sums'), (4, 'binary-search-answer'),
  (5, 'monotonic-stack'), (6, 'bfs-dfs'), (7, 'dp-1d'), (8, 'heaps-top-k');

-- Referral links: the member's own code (made when they first open the tab), and who brought them in.
ALTER TABLE users
  ADD COLUMN referral_code text UNIQUE,
  ADD COLUMN referred_by   int REFERENCES users(id) ON DELETE SET NULL,
  ADD CONSTRAINT users_not_self_referred CHECK (referred_by <> id);
