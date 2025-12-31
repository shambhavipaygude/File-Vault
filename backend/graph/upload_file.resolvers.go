package graph

import (
	"bytes"
	"context"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"io"
	"path"
	"strings"
	"time"

	"balkanid-backend/graph/model"
	"balkanid-backend/internal/db"
	"balkanid-backend/internal/middleware"
	"balkanid-backend/internal/models"
	"balkanid-backend/internal/s3client"

	"github.com/aws/aws-sdk-go-v2/aws"
	"github.com/aws/aws-sdk-go-v2/service/s3"
	"github.com/google/uuid"
	"gorm.io/gorm"
)

func sanitizeFilename(name string) string {
	return strings.ReplaceAll(name, "/", "_")
}

func (r *Resolver) UploadFiles(ctx context.Context, uploads []*model.UploadFileInput) ([]*model.File, error) {
	userID, ok := middleware.GetUserIDFromContext(ctx)
	if !ok {
		return nil, fmt.Errorf("user not authenticated")
	}

	var user models.User
	if err := db.DB.First(&user, "id = ?", userID).Error; err != nil {
		return nil, fmt.Errorf("user not found")
	}

	// Calculate current usage
	var totalNewSize int64
	var currentUsage int64
	db.DB.Model(&models.File{}).
		Joins("join blobs on blobs.id = files.blob_id").
		Where("files.owner_id = ?", userID).
		Select("SUM(blobs.size)").
		Row().
		Scan(&currentUsage)

	for _, uploadInput := range uploads {
		totalNewSize += uploadInput.File.Size
	}

	if currentUsage+totalNewSize > user.Quota {
		return nil, fmt.Errorf("upload exceeds storage quota")
	}

	createdGQLFiles := []*model.File{}

	for _, uploadInput := range uploads {
		file := uploadInput.File
		filePath := path.Clean("/" + uploadInput.Path)

		// Check if file already exists
		var existingFile models.File
		if err := db.DB.Where("owner_id = ? AND path = ?", userID, filePath).First(&existingFile).Error; err != gorm.ErrRecordNotFound {
			if err == nil {
				return nil, fmt.Errorf("a file already exists at this path: %s", filePath)
			}
			return nil, fmt.Errorf("error checking for existing file path: %w", err)
		}

		// Read file content
		buf := new(bytes.Buffer)
		size, err := io.Copy(buf, file.File)
		if err != nil {
			return nil, fmt.Errorf("could not read file content for %s: %w", file.Filename, err)
		}
		if size == 0 {
			return nil, fmt.Errorf("file %s is empty", file.Filename)
		}

		fileBytes := buf.Bytes()
		hash := sha256.Sum256(fileBytes)
		sha256sum := hex.EncodeToString(hash[:])

		var blob models.Blob
		var blobKey string
		err = db.DB.Where("sha256 = ?", sha256sum).First(&blob).Error
		if err != nil && err == gorm.ErrRecordNotFound {
			// New blob, upload to S3
			blobKey = uuid.New().String() + "_" + sanitizeFilename(file.Filename)
			bodyReader := bytes.NewReader(fileBytes)

			fmt.Printf("Uploading file to S3: %s (Size: %d bytes)\n", blobKey, file.Size)
			_, err = s3client.Client.PutObject(ctx, &s3.PutObjectInput{
				Bucket:        aws.String(s3client.Bucket),
				Key:           aws.String(blobKey),
				Body:          bodyReader,
				ContentLength: aws.Int64(file.Size),
			})
			if err != nil {
				return nil, fmt.Errorf("failed to upload file to S3: %w", err)
			}

			blob = models.Blob{
				Sha256:      sha256sum,
				StoragePath: blobKey,
				Size:        file.Size,
				RefCount:    1,
			}
			if err := db.DB.Create(&blob).Error; err != nil {
				return nil, fmt.Errorf("could not create blob record: %w", err)
			}
		} else if err != nil {
			return nil, fmt.Errorf("could not query blob storage: %w", err)
		} else {
			// Blob exists, increment ref count
			blob.RefCount++
			if err := db.DB.Save(&blob).Error; err != nil {
				return nil, fmt.Errorf("could not update blob ref count: %w", err)
			}
		}

		// Create file metadata
		metadataJSON, _ := json.Marshal(models.FileMetadata{
			Size: file.Size,
			Mime: file.ContentType,
		})

		newFile := models.File{
			OwnerID:  userID,
			BlobID:   blob.ID,
			Path:     filePath,
			Metadata: metadataJSON,
			Access:   models.AccessPrivate,
		}

		if err := db.DB.Create(&newFile).Error; err != nil {
			return nil, fmt.Errorf("could not create file record: %w", err)
		}

		createdGQLFiles = append(createdGQLFiles, &model.File{
			ID:        newFile.ID.String(),
			Name:      path.Base(newFile.Path),
			Path:      newFile.Path,
			Metadata: &model.FileMetadata{
				Mime: file.ContentType,
				Size: int32(size),
			},
			CreatedAt: newFile.CreatedAt.Format(time.RFC3339),
			Access:    string(newFile.Access),
		})
	}

	return createdGQLFiles, nil
}
