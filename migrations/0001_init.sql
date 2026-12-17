-- Sunburst Studio initial schema (Cloudflare D1 / SQLite)

CREATE TABLE IF NOT EXISTS jobs (
  id TEXT PRIMARY KEY,
  higgsfield_request_id TEXT UNIQUE,
  idempotency_key TEXT NOT NULL UNIQUE,
  model_key TEXT NOT NULL,
  model_id TEXT NOT NULL,
  kind TEXT NOT NULL,
  mode TEXT NOT NULL,
  prompt TEXT,
  input_json TEXT NOT NULL,
  status TEXT NOT NULL,
  status_url TEXT,
  cancel_url TEXT,
  error TEXT,
  output_json TEXT,
  expires_at TEXT,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  submitted_at INTEGER,
  last_checked_at INTEGER,
  completed_at INTEGER
);

CREATE INDEX IF NOT EXISTS idx_jobs_status ON jobs(status);
CREATE INDEX IF NOT EXISTS idx_jobs_kind_created ON jobs(kind, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_jobs_created ON jobs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_jobs_request_id ON jobs(higgsfield_request_id);

CREATE TABLE IF NOT EXISTS media (
  id TEXT PRIMARY KEY,
  r2_key TEXT NOT NULL UNIQUE,
  content_type TEXT NOT NULL,
  size INTEGER,
  filename TEXT,
  kind TEXT NOT NULL DEFAULT 'upload',
  job_id TEXT,
  created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_media_job ON media(job_id);
CREATE INDEX IF NOT EXISTS idx_media_created ON media(created_at DESC);

-- Deduplication for Standard Webhooks deliveries.
CREATE TABLE IF NOT EXISTS webhook_events (
  id TEXT PRIMARY KEY,
  request_id TEXT,
  received_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_webhook_request ON webhook_events(request_id);
