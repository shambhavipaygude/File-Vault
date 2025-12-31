ALTER TABLE shares
ALTER COLUMN allowed_user_ids TYPE text[]
USING '{}'::text[];
