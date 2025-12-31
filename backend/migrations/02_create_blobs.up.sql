-- Enable extensions (for UUID generation)
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE blobs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    sha256 TEXT UNIQUE NOT NULL,     -- unique hash for dedupe
    storage_path TEXT NOT NULL,      -- file path or S3 key
    size BIGINT NOT NULL,
    ref_count INT NOT NULL DEFAULT 1,
    created_at TIMESTAMPTZ DEFAULT now()
);





