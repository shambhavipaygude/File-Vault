package graph

import (
	"balkanid-backend/internal/models"
	"balkanid-backend/graph/model"
	"context"
	"path"
	"balkanid-backend/internal/db"
)

func (r *queryResolver) GetFileStats(ctx context.Context) (*model.FileStats, error) {
    // 1️⃣ Fetch all blobs to calculate storage usage
    var blobs []models.Blob
    if err := db.DB.Find(&blobs).Error; err != nil {
        return nil, err
    }

    dedupSize := int64(0)
    originalSize := int64(0)
    for _, b := range blobs {
        dedupSize += b.Size
        originalSize += b.Size * int64(b.RefCount)  // original size before dedup
    }

    // 2️⃣ Fetch all public files
    var publicFiles []models.File
    if err := db.DB.Where("access = ?", models.AccessPublic).Find(&publicFiles).Error; err != nil {
        return nil, err
    }

    stats := &model.FileStats{
        DedupSize:    float64(dedupSize),
        OriginalSize: float64(originalSize),
        PublicFiles:  make([]*model.PublicFileStat, len(publicFiles)),
    }

    for i, f := range publicFiles {
        stats.PublicFiles[i] = &model.PublicFileStat{
            ID:            f.ID.String(),
            Name:          path.Base(f.Path),
            DownloadCount: int32(f.DownloadCount),
        }
    }

    return stats, nil
}
