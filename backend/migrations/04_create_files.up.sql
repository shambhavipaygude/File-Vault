CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE files (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,                        
    uploader_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    blob_id UUID NOT NULL REFERENCES blobs(id) ON DELETE CASCADE,
    mime TEXT,
    size BIGINT NOT NULL,
    is_public BOOLEAN DEFAULT false,
    download_count BIGINT DEFAULT 0,
    folder_id UUID REFERENCES folders(id),    
    created_at TIMESTAMPTZ DEFAULT now()
);