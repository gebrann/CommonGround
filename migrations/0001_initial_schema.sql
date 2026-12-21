-- CommonGround initial Cloudflare D1 schema
-- Strictly separates real submissions (is_sample = 0) from optional demo data (is_sample = 1).

CREATE TABLE IF NOT EXISTS problems (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  category TEXT NOT NULL,
  location TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('New', 'In Progress', 'Resolved')),
  reporter_name TEXT NOT NULL,
  is_sample INTEGER NOT NULL DEFAULT 0 CHECK (is_sample IN (0, 1)),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS solutions (
  id TEXT PRIMARY KEY,
  problem_id TEXT NOT NULL,
  title TEXT NOT NULL,
  details TEXT NOT NULL,
  author_name TEXT NOT NULL,
  is_sample INTEGER NOT NULL DEFAULT 0 CHECK (is_sample IN (0, 1)),
  created_at TEXT NOT NULL,
  FOREIGN KEY (problem_id) REFERENCES problems(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS status_history (
  id TEXT PRIMARY KEY,
  problem_id TEXT NOT NULL,
  from_status TEXT,
  to_status TEXT NOT NULL CHECK (to_status IN ('New', 'In Progress', 'Resolved')),
  note TEXT NOT NULL,
  changed_by TEXT NOT NULL,
  is_sample INTEGER NOT NULL DEFAULT 0 CHECK (is_sample IN (0, 1)),
  created_at TEXT NOT NULL,
  FOREIGN KEY (problem_id) REFERENCES problems(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_problems_scope_status_created
  ON problems (is_sample, status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_problems_scope_category
  ON problems (is_sample, category);

CREATE INDEX IF NOT EXISTS idx_solutions_problem_id
  ON solutions (problem_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_solutions_scope
  ON solutions (is_sample);

CREATE INDEX IF NOT EXISTS idx_history_problem_id
  ON status_history (problem_id, created_at ASC);
