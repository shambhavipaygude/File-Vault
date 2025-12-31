ALTER TABLE shares ALTER COLUMN allowed_user_ids DROP DEFAULT;

ALTER TABLE shares ALTER COLUMN allowed_user_ids TYPE JSONB USING allowed_user_ids::text::jsonb;

ALTER TABLE shares ALTER COLUMN allowed_user_ids SET DEFAULT '[]'::jsonb;