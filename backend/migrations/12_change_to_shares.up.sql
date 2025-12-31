ALTER TABLE shares
ALTER COLUMN allowed_user_ids TYPE UUID[] USING (CASE WHEN allowed_user_ids IS NULL THEN '{}'::UUID[] ELSE allowed_user_ids::text::UUID[] END),
ALTER COLUMN allowed_user_ids SET DEFAULT '{}'::UUID[];