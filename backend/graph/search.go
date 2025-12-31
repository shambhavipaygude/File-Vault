package graph

import (
	"balkanid-backend/graph/model"
	"balkanid-backend/internal/db"
	"balkanid-backend/internal/models"
	"balkanid-backend/internal/middleware"
	"context"
	"encoding/json"
	"fmt"
	"path"
	"strings"
	"time"
)

func (r *Resolver) SearchMyFiles(ctx context.Context, query string, filters *model.FileFilters) ([]model.DirectoryItem, error) {
	// 1️⃣ Get user ID
	userID, ok := middleware.GetUserIDFromContext(ctx)
	if !ok {
		return nil, fmt.Errorf("user not authenticated")
	}

	// 2️⃣ Return empty if query is blank
	if strings.TrimSpace(query) == "" {
		return []model.DirectoryItem{}, nil
	}

	searchQuery := "%" + query + "%"

	// 3️⃣ Build DB query
	queryBuilder := db.DB.Where("owner_id = ? AND path ILIKE ?", userID, searchQuery)

	// 4️⃣ Apply backend filters if provided
	if filters != nil {
		// --- Type filter ---
		if filters.Type != nil && *filters.Type != "all" {
			switch *filters.Type {
			case "image":
				queryBuilder = queryBuilder.Where("metadata ->> 'mime' LIKE 'image/%'")
			case "pdf":
				queryBuilder = queryBuilder.Where("metadata ->> 'mime' = 'application/pdf'")
			case "text":
				queryBuilder = queryBuilder.Where("metadata ->> 'mime' LIKE 'text/%'")
			}
		}

		// --- Date filter ---
		if filters.Date != nil && *filters.Date != "all" {
			now := time.Now()
			switch *filters.Date {
			case "today":
				startOfDay := time.Date(now.Year(), now.Month(), now.Day(), 0, 0, 0, 0, now.Location())
				queryBuilder = queryBuilder.Where("created_at >= ?", startOfDay)
			case "week":
				weekAgo := now.AddDate(0, 0, -7)
				queryBuilder = queryBuilder.Where("created_at >= ?", weekAgo)
			}
		}
	}

	// 5️⃣ Execute query
	var foundFiles []models.File
	if err := queryBuilder.Find(&foundFiles).Error; err != nil {
		return nil, fmt.Errorf("error during search: %w", err)
	}

	// 6️⃣ Map to GraphQL DirectoryItem
	var results []model.DirectoryItem
	for _, file := range foundFiles {
		var metadata models.FileMetadata
		_ = json.Unmarshal(file.Metadata, &metadata)
		fileName := path.Base(file.Path)

		results = append(results, &model.File{
			ID:   file.ID.String(),
			Name: fileName,
			Path: file.Path,
			Metadata: &model.FileMetadata{
				Size: int32(metadata.Size),
				Mime: metadata.Mime,
			},
			DownloadCount: int32(file.DownloadCount),
			CreatedAt:     file.CreatedAt.Format(time.RFC3339), // ✅ Return ISO date
			Access:        string(file.Access),
		})
	}

	return results, nil
}
