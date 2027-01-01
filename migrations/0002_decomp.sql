CREATE TABLE IF NOT EXISTS decomp_snapshots (
	id INTEGER PRIMARY KEY CHECK (id = 1),
	target_build_id TEXT NOT NULL,
	updated_at TEXT NOT NULL,
	ingested_at TEXT NOT NULL,
	payload_json TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS decomp_daily (
	date TEXT PRIMARY KEY,
	bytes INTEGER NOT NULL,
	functions INTEGER NOT NULL,
	new_bytes INTEGER NOT NULL
);
