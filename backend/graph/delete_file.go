package graph

import (
	"balkanid-backend/internal/models"
	"context"
	"fmt"
	"path"
    "balkanid-backend/internal/db"
    "balkanid-backend/internal/s3client"
	"github.com/aws/aws-sdk-go-v2/aws"
	"github.com/aws/aws-sdk-go-v2/service/s3"
    "balkanid-backend/internal/middleware"
	"github.com/google/uuid"
	"gorm.io/gorm"
)

func (r *Resolver) DeleteResource(ctx context.Context, resourcePath string) (bool, error) {
	userID, ok := middleware.GetUserIDFromContext(ctx)
	if !ok {
		return false, fmt.Errorf("user not authenticated")
	}

	cleanPath := path.Clean("/" + resourcePath)

	err := db.DB.Transaction(func(tx *gorm.DB) error {
		var filesToDelete []models.File
		searchPath := cleanPath
		if searchPath != "/" {
			var count int64
			tx.Model(&models.File{}).Where("owner_id = ? AND path LIKE ?", userID, cleanPath+"/%").Count(&count)
			if count > 0 { // It's a directory
				searchPath += "/%"
			}
		} else {
			searchPath += "%" // Root directory case
		}
		
		if err := tx.Where("owner_id = ? AND (path = ? OR path LIKE ?)", userID, cleanPath, searchPath).Find(&filesToDelete).Error; err != nil {
			return fmt.Errorf("could not query for resource to delete")
		}

		if len(filesToDelete) == 0 {
			return fmt.Errorf("resource not found at path: %s", cleanPath)
		}

		var blobIDs []uuid.UUID
		for _, file := range filesToDelete {
			blobIDs = append(blobIDs, file.BlobID)
		}

		if err := tx.Where("id IN ?", func() []uuid.UUID {
			var ids []uuid.UUID
			for _, f := range filesToDelete {
				ids = append(ids, f.ID)
			}
			return ids
		}()).Delete(&models.File{}).Error; err != nil {
			return fmt.Errorf("failed to delete file records")
		}

		for _, blobID := range blobIDs {
			var blob models.Blob
			if err := tx.First(&blob, "id = ?", blobID).Error; err != nil {
				continue
			}

			blob.RefCount--

			if blob.RefCount <= 0 {
				_, err :=  s3client.Client.DeleteObject(ctx, &s3.DeleteObjectInput{
					Bucket: aws.String(s3client.Bucket),
					Key:    aws.String(blob.StoragePath),
				})
				if err != nil {
					return fmt.Errorf("failed to delete object from S3")
				}
				if err := tx.Delete(&blob).Error; err != nil {
					return fmt.Errorf("failed to delete blob record")
				}
			} else {
				if err := tx.Save(&blob).Error; err != nil {
					return fmt.Errorf("failed to update blob ref count")
				}
			}
		}
		return nil
	})

	if err != nil {
		return false, err
	}

	return true, nil
}

