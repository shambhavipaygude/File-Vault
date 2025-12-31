package graph

import (
	"balkanid-backend/internal/db"
	"balkanid-backend/internal/middleware"
	"balkanid-backend/internal/models"
	"context"
	"crypto/rand"
	"encoding/hex"
	"fmt"
	"path"
	"strings"

	"github.com/lib/pq"
	"gorm.io/gorm"
)

func (r *Resolver) CreateShareLink(ctx context.Context, resourcePath string, access models.AccessLevel, allowedUserEmails []string) (string, error) {
	userID, ok := middleware.GetUserIDFromContext(ctx)
	if !ok {
		return "", fmt.Errorf("user not authenticated")
	}

	cleanPath := path.Clean("/" + resourcePath)
	if access != models.AccessPublic && access != models.AccessRestricted {
		return "", fmt.Errorf("invalid access level specified")
	}

	var allowedUserIDs []string
	if access == models.AccessRestricted {
		if len(allowedUserEmails) == 0 {
			return "", fmt.Errorf("for restricted access, at least one user email must be provided")
		}
		var users []models.User
		if err := db.DB.Where("email IN ?", allowedUserEmails).Find(&users).Error; err != nil {
			return "", fmt.Errorf("could not look up user emails")
		}
		for _, u := range users {
			allowedUserIDs = append(allowedUserIDs, u.ID.String())
		}
	}

	tokenBytes := make([]byte, 16)
	if _, err := rand.Read(tokenBytes); err != nil {
		return "", fmt.Errorf("failed to generate secure token")
	}
	linkToken := hex.EncodeToString(tokenBytes)

	err := db.DB.Transaction(func(tx *gorm.DB) error {
		searchPath := cleanPath
		// If it's a directory path, add a wildcard
		if !strings.Contains(path.Base(cleanPath), ".") {
			searchPath = cleanPath + "/%"
		}

		updateData := map[string]interface{}{
			"access":           access,
			"link_token":       &linkToken,
			"allowed_user_ids": pq.StringArray(allowedUserIDs),
		}

		result := tx.Model(&models.File{}).Where("owner_id = ? AND (path = ? OR path LIKE ?)", userID, cleanPath, searchPath).Updates(updateData)
		if result.Error != nil {
			return result.Error
		}
		if result.RowsAffected == 0 {
			return fmt.Errorf("no files found at the specified path")
		}
		return nil
	})

	if err != nil {
		return "", fmt.Errorf("failed to create share link: %v", err)
	}

	// NOTE: Email sending logic would go here.
	// After successfully creating the link, you would loop through `allowedUserEmails`
	// and trigger an email service to send them the shareURL.

	shareURL := "https://vit-2026-capstone-internship-hiring-chi.vercel.app/share/" + linkToken
	return shareURL, nil
}

func (r *Resolver) RevokeShareLink(ctx context.Context, resourcePath string) (bool, error) {
	userID, ok := middleware.GetUserIDFromContext(ctx)
	if !ok {
		return false, fmt.Errorf("user not authenticated")
	}

	cleanPath := path.Clean("/" + resourcePath)
	searchPath := cleanPath
	if !strings.Contains(path.Base(cleanPath), ".") {
		searchPath = cleanPath + "/%"
	}

	updates := map[string]interface{}{
		"access":           models.AccessPrivate,
		"link_token":       nil,
		"allowed_user_ids": gorm.Expr("NULL"),
	}

	err := db.DB.Model(&models.File{}).
		Where("owner_id = ? AND (path = ? OR path LIKE ?)", userID, cleanPath, searchPath).
		Updates(updates).Error

	if err != nil {
		return false, fmt.Errorf("failed to revoke share link")
	}

	return true, nil
}
