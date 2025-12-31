CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id),
    action TEXT NOT NULL,       -- UPLOAD, DOWNLOAD, DELETE, SHARE
    file_id UUID REFERENCES files(id),
    folder_id UUID REFERENCES folders(id),
    created_at TIMESTAMPTZ DEFAULT now()
);
