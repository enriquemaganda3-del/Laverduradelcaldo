ALTER TABLE conversations
ADD COLUMN IF NOT EXISTS user_deleted_at TIMESTAMP NULL;

CREATE INDEX IF NOT EXISTS idx_conversations_user_deleted_updated
ON conversations(user_id, user_deleted_at, updated_at DESC);
