package models

import (
	"time"
	"github.com/google/uuid"
)

type Blob struct {
	ID           uuid.UUID `gorm:"type:uuid;primaryKey;default:gen_random_uuid()"`
	Sha256       string    `gorm:"type:text;unique;not null"`
	StoragePath  string    `gorm:"type:text;not null"`
	Size         int64     `gorm:"type:bigint;not null"`
	RefCount     int       `gorm:"type:integer;not null;default:1"`
	CreatedAt    time.Time `gorm:"type:timestamptz;default:now()"`

	// Relationship
	Files []File `gorm:"foreignKey:BlobID"`
}