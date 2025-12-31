package models

import (
	"time"

	"github.com/google/uuid"
	"github.com/lib/pq"
	"gorm.io/datatypes"
)

type AccessLevel string

const (
	AccessPublic     AccessLevel = "public"
	AccessRestricted AccessLevel = "restricted"
	AccessPrivate    AccessLevel = "private"
)

type FileMetadata struct {
	Size int64  `json:"size"`
	Mime string `json:"mime"`
}

type File struct {
	ID            uuid.UUID      `gorm:"type:uuid;primaryKey;default:gen_random_uuid()"`
	OwnerID       uuid.UUID      `gorm:"type:uuid;not null"`
	BlobID        uuid.UUID      `gorm:"type:uuid;not null"`
	Path          string         `gorm:"type:text;not null"` // Absolute path
	Metadata      datatypes.JSON `gorm:"type:jsonb"`         // Contains size, mime, etc.
	DownloadCount int64          `gorm:"type:bigint;default:0"`
	CreatedAt     time.Time      `gorm:"type:timestamptz;default:now()"`

	// Sharing-related fields
	Access         AccessLevel    `gorm:"type:varchar(50);default:'private'"`
	LinkToken      *string        `gorm:"type:varchar(255);unique;index"` // Unique token for the short URL
	AllowedUserIDs pq.StringArray `gorm:"type:text[]"`                    // For restricted access
}
