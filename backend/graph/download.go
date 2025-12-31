package graph

import (
	"archive/zip"
	"balkanid-backend/internal/models"
	"bytes"
	"context"
	"fmt"
	"io"
	"path"
	"strings"
	"time"

	"github.com/aws/aws-sdk-go-v2/aws"
	"github.com/aws/aws-sdk-go-v2/service/s3"
	"github.com/google/uuid"

	"balkanid-backend/internal/db"
	"balkanid-backend/internal/middleware"
	"balkanid-backend/internal/s3client"
)

// GetDownloadURL handles both direct file download (by path) and shared link download.
func (r *Resolver) GetDownloadURL(ctx context.Context, filePath *string, linkToken *string) (string, error) {
	userID, _ := middleware.GetUserIDFromContext(ctx)

	if linkToken != nil {
		return r.downloadSharedResource(ctx, *linkToken, userID)
	}

	if filePath != nil {
		if userID == uuid.Nil {
			return "", fmt.Errorf("you must be logged in to download your own files")
		}
		return r.downloadOwnedFile(ctx, *filePath, userID)
	}

	return "", fmt.Errorf("either a file path or a link token must be provided")
}

// downloadOwnedFile handles downloading a file that belongs to the logged-in user.
func (r *Resolver) downloadOwnedFile(ctx context.Context, filePath string, userID uuid.UUID) (string, error) {
	cleanPath := path.Clean("/" + filePath)

	var file models.File
	if err := db.DB.Where("owner_id = ? AND path = ?", userID, cleanPath).First(&file).Error; err != nil {
		return "", fmt.Errorf("file not found or you do not have permission")
	}

	var blob models.Blob
	if err := db.DB.First(&blob, "id = ?", file.BlobID).Error; err != nil {
		return "", fmt.Errorf("could not find storage information")
	}

	// Update download count
	file.DownloadCount++
	db.DB.Save(&file)

	// Use the actual stored S3 key (no path.Base)
	s3Key := blob.StoragePath
	return r.generatePresignedURL(ctx, s3Key)
}

// downloadSharedResource handles downloading files via a shared link.
func (r *Resolver) downloadSharedResource(ctx context.Context, linkToken string, currentUserID uuid.UUID) (string, error) {
	var files []models.File
	if err := db.DB.Where("link_token = ?", linkToken).Find(&files).Error; err != nil || len(files) == 0 {
		return "", fmt.Errorf("invalid or expired share link")
	}

	firstFile := files[0]
	if firstFile.Access == models.AccessRestricted {
		if currentUserID == uuid.Nil {
			return "", fmt.Errorf("authentication is required to download this file")
		}
		isAllowed := false
		for _, allowedID := range firstFile.AllowedUserIDs {
			if allowedID == currentUserID.String() {
				isAllowed = true
				break
			}
		}
		if !isAllowed {
			return "", fmt.Errorf("you do not have permission to download this file")
		}
	}

	// Single file case
	if len(files) == 1 {
		file := files[0]
		var blob models.Blob
		if err := db.DB.First(&blob, "id = ?", file.BlobID).Error; err != nil {
			return "", fmt.Errorf("could not find storage information for shared file")
		}

		file.DownloadCount++
		db.DB.Save(&file)

		s3Key := blob.StoragePath
		return r.generatePresignedURL(ctx, s3Key)
	}

	// Multiple files → create a zip
	return r.createAndServeZip(ctx, files)
}

// createAndServeZip downloads multiple files from S3 and creates a temporary zip.
func (r *Resolver) createAndServeZip(ctx context.Context, files []models.File) (string, error) {
	buf := new(bytes.Buffer)
	zipWriter := zip.NewWriter(buf)
	basePath := findcommonpath(files)

	for _, file := range files {
		var blob models.Blob
		if err := db.DB.First(&blob, "id = ?", file.BlobID).Error; err != nil {
			fmt.Printf("Warning: skipping file %s in zip, could not find blob: %v\n", file.Path, err)
			continue
		}

		// Use exact S3 key
		s3Key := blob.StoragePath
		fileContent, err := r.downloadFromS3(ctx, s3Key)
		if err != nil {
			fmt.Printf("Warning: skipping file with key %s in zip: %v\n", s3Key, err)
			continue
		}

		relativePath := strings.TrimPrefix(file.Path, basePath)
		if relativePath == "" {
			relativePath = path.Base(file.Path)
		}

		zipFile, _ := zipWriter.Create(relativePath)
		zipFile.Write(fileContent)

		file.DownloadCount++
		db.DB.Save(&file)
	}

	zipWriter.Close()

	zipKey := fmt.Sprintf("temp-zips/%s.zip", uuid.New().String())
	_, err := s3client.Client.PutObject(ctx, &s3.PutObjectInput{
		Bucket: aws.String(s3client.Bucket),
		Key:    aws.String(zipKey),
		Body:   bytes.NewReader(buf.Bytes()),
	})
	if err != nil {
		return "", fmt.Errorf("failed to upload temporary zip file: %v", err)
	}

	return r.generatePresignedURL(ctx, zipKey)
}

// findcommonpath finds the common directory path for a list of files.
func findcommonpath(files []models.File) string {
	if len(files) == 0 {
		return ""
	}
	firstPath := files[0].Path
	dir := path.Dir(firstPath)
	return dir + "/"
}

// generatePresignedURL creates a presigned URL for an S3 object.
func (r *Resolver) generatePresignedURL(ctx context.Context, key string) (string, error) {
	presignClient := s3.NewPresignClient(s3client.Client)
	presignedURL, err := presignClient.PresignGetObject(ctx, &s3.GetObjectInput{
		Bucket: aws.String(s3client.Bucket),
		Key:    &key,
	}, func(opts *s3.PresignOptions) {
		opts.Expires = time.Duration(15 * time.Minute)
	})
	if err != nil {
		return "", fmt.Errorf("failed to generate presigned URL: %v", err)
	}
	return presignedURL.URL, nil
}

// downloadFromS3 fetches a file from S3.
func (r *Resolver) downloadFromS3(ctx context.Context, key string) ([]byte, error) {
	output, err := s3client.Client.GetObject(ctx, &s3.GetObjectInput{
		Bucket: aws.String(s3client.Bucket),
		Key:    &key,
	})
	if err != nil {
		return nil, err
	}
	defer output.Body.Close()
	return io.ReadAll(output.Body)
}
