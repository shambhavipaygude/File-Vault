CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE folders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    owner_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    parent_id UUID REFERENCES folders(id) ON DELETE CASCADE, -- nested folders
    created_at TIMESTAMPTZ DEFAULT now()
);