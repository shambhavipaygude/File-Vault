package models

import (
	"time"
	"github.com/google/uuid"
)

type AuditLog struct {
	ID        uuid.UUID `gorm:"type:uuid;primaryKey;default:gen_random_uuid()"`
	UserID    uuid.UUID `gorm:"type:uuid;not null"`
	Action    string    `gorm:"type:text;not null"`
	FileID    *uuid.UUID `gorm:"type:uuid"` // Nullable
	FolderID  *uuid.UUID `gorm:"type:uuid"` // Nullable
	CreatedAt time.Time `gorm:"type:timestamptz;default:now()"`

	// Relationships
	User   User
	File   *File `gorm:"foreignKey:FileID"`
}