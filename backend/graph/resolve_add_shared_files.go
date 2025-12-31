package graph

import (
	"balkanid-backend/graph/model"
	"balkanid-backend/internal/db"
	"balkanid-backend/internal/middleware"
	"balkanid-backend/internal/models"
	"context"
	"encoding/json"
	"fmt"
	"path"

	"github.com/google/uuid"
	"gorm.io/gorm"
)

func (r *Resolver) ResolveSharedLink(ctx context.Context, linkToken string) (*model.File, error) {
	var file models.File
	if err := db.DB.Where("link_token = ?", linkToken).First(&file).Error; err != nil {
		return nil, fmt.Errorf("invalid or expired share link")
	}

	if file.Access == models.AccessRestricted {
		userID, ok := middleware.GetUserIDFromContext(ctx)
		if !ok {
			return nil, fmt.Errorf("authentication is required to view this file")
		}

		isAllowed := false
		for _, allowedID := range file.AllowedUserIDs {
			if allowedID == userID.String() {
				isAllowed = true
				break
			}
		}
		if !isAllowed {
			return nil, fmt.Errorf("you do not have permission to view this file")
		}
	}

	var metadata models.FileMetadata
	_ = json.Unmarshal(file.Metadata, &metadata)
	fileName := path.Base(file.Path)
	fullShareLink := generateShareLink(file.LinkToken)

	return &model.File{
		ID:   file.ID.String(),
		Name: fileName,
		Path: file.Path,
		Metadata: &model.FileMetadata{
			Size: int32(metadata.Size),
			Mime: metadata.Mime,
		},
		DownloadCount: int32(file.DownloadCount),
		CreatedAt:     file.CreatedAt.String(),
		Access:        string(file.Access),
		ShareLink:     fullShareLink,
	}, nil
}

func (r *Resolver) AddSharedFileToVault(ctx context.Context, linkToken string, destinationPath string) (*model.File, error) {
	userID, ok := middleware.GetUserIDFromContext(ctx)
	if !ok {
		return nil, fmt.Errorf("user not authenticated")
	}

	var originalFile models.File
	if err := db.DB.Where("link_token = ?", linkToken).First(&originalFile).Error; err != nil {
		return nil, fmt.Errorf("invalid or expired share link")
	}

	if originalFile.Access == models.AccessRestricted {
		isAllowed := false
		for _, allowedID := range originalFile.AllowedUserIDs {
			if allowedID == userID.String() {
				isAllowed = true
				break
			}
		}
		if !isAllowed {
			return nil, fmt.Errorf("you do not have permission to add this file")
		}
	}

	cleanDestPath := path.Clean("/" + destinationPath)
	finalPath := path.Join(cleanDestPath, path.Base(originalFile.Path))

	newFileEntry := models.File{
		ID:             uuid.New(),
		OwnerID:        userID,
		BlobID:         originalFile.BlobID,
		Path:           finalPath,
		Metadata:       originalFile.Metadata,
		Access:         models.AccessPrivate,
		AllowedUserIDs: []string{},
	}

	err := db.DB.Transaction(func(tx *gorm.DB) error {
		var existingFile int64
		tx.Model(&models.File{}).Where("owner_id = ? AND path = ?", userID, finalPath).Count(&existingFile)
		if existingFile > 0 {
			return fmt.Errorf("a file already exists at the destination path")
		}

		if err := tx.Create(&newFileEntry).Error; err != nil {
			return fmt.Errorf("could not add file to vault")
		}

		if err := tx.Model(&models.Blob{}).Where("id = ?", originalFile.BlobID).Update("ref_count", gorm.Expr("ref_count + 1")).Error; err != nil {
			return fmt.Errorf("failed to update blob reference count")
		}
		return nil
	})

	if err != nil {
		return nil, err
	}
	var metadata models.FileMetadata
	_ = json.Unmarshal(newFileEntry.Metadata, &metadata)

	return &model.File{
		ID:   newFileEntry.ID.String(),
		Path: newFileEntry.Path,
		Name: path.Base(newFileEntry.Path),
		Metadata: &model.FileMetadata{
			Size: int32(metadata.Size),
			Mime: metadata.Mime,
		},
	}, nil
}

