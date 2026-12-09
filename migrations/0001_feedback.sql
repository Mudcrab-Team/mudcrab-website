CREATE TABLE IF NOT EXISTS feedback (
	id INTEGER PRIMARY KEY,
	created_at TEXT NOT NULL,
	kind TEXT NOT NULL,
	message TEXT NOT NULL,
	contact TEXT,
	mod_name TEXT,
	mod_version TEXT,
	ip_hash TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_feedback_ip_created ON feedback(ip_hash, created_at);
