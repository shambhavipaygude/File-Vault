DROP TABLE IF EXISTS shares CASCADE;

CREATE TABLE shares (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    resource_type TEXT NOT NULL CHECK (resource_type IN ('file', 'folder')),
    resource_id UUID NOT NULL,
    owner_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,

    -- link-based sharing
    link_token TEXT UNIQUE,
    is_public BOOLEAN DEFAULT FALSE,

    -- array of users who are allowed (restricted access)
    allowed_user_ids UUID[] DEFAULT '{}',

    created_at TIMESTAMPTZ DEFAULT now()
);
