package models

import (
	"time"
	"github.com/google/uuid"
)

type User struct {
	ID           uuid.UUID `gorm:"type:uuid;primaryKey;default:gen_random_uuid()"`
	Username     string    `gorm:"type:text;unique;not null"`
	Email        string    `gorm:"type:text;unique;not null"`
	PasswordHash string    `gorm:"type:text;not null"` 
	GoogleID     string    `gorm:"type:text"` // Nullable
	Role         string    `gorm:"type:text;not null;default:'user'"`
	Quota        int64     `gorm:"type:bigint;default:10485760"`
	CreatedAt    time.Time `gorm:"type:timestamptz;default:now()"`

	// Relationships
	Files []File `gorm:"foreignKey:OwnerID"`
}