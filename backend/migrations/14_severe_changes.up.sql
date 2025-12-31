BEGIN;

DROP TABLE IF EXISTS audit_logs CASCADE;
DROP TABLE IF EXISTS shares CASCADE;
DROP TABLE IF EXISTS files CASCADE; 
DROP TABLE IF EXISTS folders CASCADE;


CREATE TABLE files (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    owner_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    blob_id UUID NOT NULL REFERENCES blobs(id) ON DELETE RESTRICT,
    path TEXT NOT NULL,
    metadata JSONB,
    download_count BIGINT DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    access VARCHAR(50) DEFAULT 'private',
    link_token VARCHAR(255) UNIQUE,
    allowed_user_ids UUID[]
);

CREATE INDEX idx_files_owner_id ON files(owner_id);
CREATE INDEX idx_files_path ON files(path);
CREATE INDEX idx_files_path_pattern ON files(path text_pattern_ops);


COMMIT;
