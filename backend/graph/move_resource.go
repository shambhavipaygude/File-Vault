package graph

import (
	"balkanid-backend/internal/models"
	"balkanid-backend/internal/middleware"
	"context"
	"fmt"
	"path"
	"strings"
	"balkanid-backend/internal/db"
	"gorm.io/gorm"
)

func (r *Resolver) MoveResource(ctx context.Context, sourcePath string, destinationPath string) (bool, error) {
	userID, ok := middleware.GetUserIDFromContext(ctx)
	if !ok {
		return false, fmt.Errorf("user not authenticated")
	}

	cleanSource := path.Clean("/" + sourcePath)
	cleanDest := path.Clean("/" + destinationPath)

	err := db.DB.Transaction(func(tx *gorm.DB) error {
		var existingDest int64
		tx.Model(&models.File{}).Where("owner_id = ? AND path = ?", userID, cleanDest).Count(&existingDest)
		if existingDest > 0 {
			return fmt.Errorf("a resource already exists at the destination path")
		}

		var filesToMove []models.File
		searchPath := cleanSource + "/%"
		if err := tx.Where("owner_id = ? AND (path = ? OR path LIKE ?)", userID, cleanSource, searchPath).Find(&filesToMove).Error; err != nil {
			return fmt.Errorf("could not find source resource")
		}

		if len(filesToMove) == 0 {
			return fmt.Errorf("source resource not found")
		}

		for _, file := range filesToMove {
			newPath := strings.Replace(file.Path, cleanSource, cleanDest, 1)
			if err := tx.Model(&file).Update("path", newPath).Error; err != nil {
				return fmt.Errorf("failed to update path for %s", file.Path)
			}
		}

		return nil
	})

	if err != nil {
		return false, err
	}

	return true, nil
}
