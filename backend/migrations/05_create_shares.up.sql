CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE shares (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    file_id UUID REFERENCES files(id),
    folder_id UUID REFERENCES folders(id),
    shared_with UUID NOT NULL REFERENCES users(id),
    can_edit BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT now()
);