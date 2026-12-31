CREATE TABLE IF NOT EXISTS medication_reference (id TEXT PRIMARY KEY, ingredient TEXT NOT NULL, source_url TEXT NOT NULL, jurisdiction TEXT NOT NULL, payload TEXT NOT NULL, review_status TEXT NOT NULL DEFAULT 'pending' CHECK(review_status IN ('pending','verified','changed')), checked_at INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS medication_reference_ingredient ON medication_reference(ingredient,review_status);
CREATE TABLE IF NOT EXISTS medication_candidates (ingredient TEXT PRIMARY KEY, status TEXT NOT NULL DEFAULT 'pending', checked_at INTEGER NOT NULL DEFAULT 0);
