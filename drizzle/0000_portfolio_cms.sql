CREATE TABLE IF NOT EXISTS portfolio_state (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  version INTEGER NOT NULL,
  document TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS portfolio_versions (
  version INTEGER PRIMARY KEY,
  document TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
