package graph

import (
	"balkanid-backend/graph/model"
	"balkanid-backend/internal/db"
	"balkanid-backend/internal/middleware"
	"balkanid-backend/internal/models"
	"context"
	"encoding/json"
	"errors"
	"path"
	"strings"
)

func (r *Resolver) ListDirectory(ctx context.Context, requestedPath string) (*model.DirectoryResponse, error) {
	userID, ok := middleware.GetUserIDFromContext(ctx)
	if !ok {
		return nil, errors.New("user not authenticated")
	}

	cleanPath := path.Clean("/" + requestedPath)

	var allUserFiles []models.File
	if err := db.DB.Where("owner_id = ?", userID).Find(&allUserFiles).Error; err != nil {
		return nil, errors.New("could not fetch user files")
	}

	// Calculate the total number of files in the user's vault for the stats card.
	vaultFileCount := len(allUserFiles)

	folders := make(map[string]bool)
	var directoryContents []model.DirectoryItem
	var filesInDir []*model.File // Separate slice to add files after folders

	for _, file := range allUserFiles {
		childName, isChild := isDirectChildOf(cleanPath, file.Path)
		if !isChild {
			continue
		}

		childFullPath := path.Join(cleanPath, childName)

		if childFullPath == file.Path {
			var metadata models.FileMetadata
			_ = json.Unmarshal(file.Metadata, &metadata) // Ignore error for simplicity

			filesInDir = append(filesInDir, &model.File{
				ID:   file.ID.String(),
				Name: childName,
				Path: file.Path,
				Metadata: &model.FileMetadata{
					Size: int32(metadata.Size),
					Mime: metadata.Mime,
				},
				DownloadCount: int32(file.DownloadCount),
				CreatedAt:     file.CreatedAt.String(),
				Access:        string(file.Access),
				ShareLink:     generateShareLink(file.LinkToken),
			})
		} else {
			if !folders[childName] {
				folders[childName] = true
				directoryContents = append(directoryContents, &model.Folder{
					Name: childName,
					Path: childFullPath,
				})
			}
		}
	}

	// Append files to the list so folders appear first
	for _, f := range filesInDir {
		directoryContents = append(directoryContents, f)
	}
	response := &model.DirectoryResponse{
		Contents:       directoryContents,
		VaultFileCount: int32(vaultFileCount),
	}

	return response, nil
}

func isDirectChildOf(parentPath, childPath string) (string, bool) {
	if parentPath != "/" && strings.HasSuffix(parentPath, "/") {
		parentPath = strings.TrimSuffix(parentPath, "/")
	}

	if !strings.HasPrefix(childPath, parentPath) {
		return "", false
	}

	var relPath string
	if parentPath == "/" {
		relPath = strings.TrimPrefix(childPath, "/")
	} else {
		relPath = strings.TrimPrefix(childPath, parentPath+"/")
	}

	if relPath == "" || strings.Contains(relPath, "//") {
		return "", false
	}

	return strings.Split(relPath, "/")[0], true
}

func generateShareLink(token *string) *string {
	if token == nil {
		return nil
	}
	link := "https://vit-2026-capstone-internship-hiring-chi.vercel.app/share/" + *token
	return &link
}

