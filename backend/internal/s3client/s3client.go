package s3client

import (
	"context"
	"fmt"
	"io/ioutil"
	"log"
	"os"
	"time"
	"bytes"

	"github.com/aws/aws-sdk-go-v2/aws"
	"github.com/aws/aws-sdk-go-v2/config"
	"github.com/aws/aws-sdk-go-v2/service/s3"
	"github.com/joho/godotenv"
)

var Client *s3.Client
var PresignClient *s3.PresignClient
var Bucket string

// Init initializes the S3 client and presign client
func Init() {
	if err := godotenv.Load(); err != nil {
		log.Println("No .env file found, relying on system environment variables")
	}

	cfg, err := config.LoadDefaultConfig(context.TODO(), config.WithRegion("ap-south-1"))
	if err != nil {
		log.Fatalf("unable to load AWS config: %v", err)
	}

	Client = s3.NewFromConfig(cfg)
	PresignClient = s3.NewPresignClient(Client)

	Bucket = os.Getenv("AWS_BUCKET")
	if Bucket == "" {
		log.Fatal("AWS_BUCKET is not set in environment")
	}

	log.Println("S3 client initialized for bucket:", Bucket)
}

// GetPresignedURL generates a presigned GET URL valid for expiryMinutes
func GetPresignedURL(objectKey string, expiryMinutes int64) (string, error) {
	if PresignClient == nil {
		return "", fmt.Errorf("S3 presign client not initialized")
	}

	req, err := PresignClient.PresignGetObject(context.TODO(), &s3.GetObjectInput{
		Bucket: aws.String(Bucket),
		Key:    aws.String(objectKey),
	}, func(opts *s3.PresignOptions) {
		opts.Expires = time.Duration(expiryMinutes) * time.Minute
	})
	if err != nil {
		return "", fmt.Errorf("failed to presign GET object: %w", err)
	}

	return req.URL, nil
}

// DownloadFile downloads the object from S3 and returns its bytes
func DownloadFile(key string) ([]byte, error) {
	if Client == nil {
		return nil, fmt.Errorf("S3 client not initialized")
	}

	input := &s3.GetObjectInput{
		Bucket: aws.String(Bucket),
		Key:    aws.String(key),
	}

	result, err := Client.GetObject(context.TODO(), input)
	if err != nil {
		return nil, fmt.Errorf("failed to get object from S3: %w", err)
	}
	defer result.Body.Close()

	data, err := ioutil.ReadAll(result.Body)
	if err != nil {
		return nil, fmt.Errorf("failed to read object body: %w", err)
	}

	return data, nil
}

// UploadFile uploads raw bytes to S3 under the given key
func UploadFiles(key string, data []byte) error {
	if Client == nil {
		return fmt.Errorf("S3 client not initialized")
	}

	_, err := Client.PutObject(context.TODO(), &s3.PutObjectInput{
		Bucket: aws.String(Bucket),
		Key:    aws.String(key),
		Body:   bytes.NewReader(data),
	})
	if err != nil {
		return fmt.Errorf("failed to upload object to S3: %w", err)
	}

	return nil
}

// DeleteFile deletes an object from S3
func DeleteFile(key string) error {
	if Client == nil {
		return fmt.Errorf("S3 client not initialized")
	}

	_, err := Client.DeleteObject(context.TODO(), &s3.DeleteObjectInput{
		Bucket: aws.String(Bucket),
		Key:    aws.String(key),
	})
	if err != nil {
		return fmt.Errorf("failed to delete object from S3: %w", err)
	}

	return nil
}

//upload(foo/bar/something.txt)