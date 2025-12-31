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
)

func (r *Resolver) MySharedFiles(ctx context.Context) ([]*model.File, error) {
	userID, ok := middleware.GetUserIDFromContext(ctx)
	if !ok {
		return nil, fmt.Errorf("user not authenticated")
	}

	var files []models.File
	if err := db.DB.Where("owner_id = ? AND access != ?", userID, models.AccessPrivate).Find(&files).Error; err != nil {
		return nil, fmt.Errorf("could not fetch shared files")
	}

	var gqlFiles []*model.File
	for _, file := range files {
		var metadata models.FileMetadata
		_ = json.Unmarshal(file.Metadata, &metadata)
		fileName := path.Base(file.Path)
		fullShareLink := generateShareLink(file.LinkToken)

		gqlFiles = append(gqlFiles, &model.File{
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
		})
	}
	return gqlFiles, nil
}

func (r *Resolver) FilesSharedWithMe(ctx context.Context) ([]*model.File, error) {
	userID, ok := middleware.GetUserIDFromContext(ctx)
	if !ok {
		return nil, fmt.Errorf("user not authenticated")
	}

	var files []models.File
	userIDStr := userID.String()
	if err := db.DB.Where("? = ANY(allowed_user_ids)", userIDStr).Find(&files).Error; err != nil {
		return nil, fmt.Errorf("could not fetch files shared with you")
	}

	var gqlFiles []*model.File
	for _, file := range files {
		var metadata models.FileMetadata
		_ = json.Unmarshal(file.Metadata, &metadata)
		fileName := path.Base(file.Path)
		fullShareLink := generateShareLink(file.LinkToken)

		gqlFiles = append(gqlFiles, &model.File{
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
		})
	}
	return gqlFiles, nil
}

