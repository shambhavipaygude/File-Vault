package graph

import (
	"balkanid-backend/graph/model"
	"balkanid-backend/internal/config"
	"balkanid-backend/internal/db"
	"balkanid-backend/internal/models"
	"context"
	"fmt"
	"time"

	"github.com/golang-jwt/jwt/v5"
	"github.com/google/uuid"
	"golang.org/x/crypto/bcrypt"
)

func (r *Resolver) RegisterUser(ctx context.Context, input model.RegisterUserInput) (*model.User, error) {
	// Check if password is provided
	if input.Password == nil || *input.Password == "" {
		return nil, fmt.Errorf("password is required")
	}

	hashedPassword, err := bcrypt.GenerateFromPassword([]byte(*input.Password), bcrypt.DefaultCost)
	if err != nil {
		return nil, fmt.Errorf("failed to hash password: %w", err)
	}

	newUser := models.User{
		ID:           uuid.New(),
		Username:     input.Username,
		Email:        input.Email,
		PasswordHash: string(hashedPassword),
	}

	if err := db.DB.Create(&newUser).Error; err != nil {
		return nil, fmt.Errorf("could not create user: %w", err)
	}

	return &model.User{
		ID:        newUser.ID.String(),
		Username:  newUser.Username,
		Email:     newUser.Email,
		CreatedAt: newUser.CreatedAt.String(),
	}, nil
}

func (r *Resolver) LoginUser(ctx context.Context, input model.LoginUserInput) (*model.LoginResponse, error) {
	var user models.User
	if result := db.DB.Where("email = ?", input.Email).First(&user); result.Error != nil {
		return nil, fmt.Errorf("invalid email or password")
	}

	if err := bcrypt.CompareHashAndPassword([]byte(user.PasswordHash), []byte(input.Password)); err != nil {
		return nil, fmt.Errorf("invalid email or password")
	}

	token, err := generateJWT(user.ID.String())
	if err != nil {
		return nil, fmt.Errorf("failed to generate token")
	}

	return &model.LoginResponse{
		Token: token,
		User: &model.User{
			ID:        user.ID.String(),
			Username:  user.Username,
			Email:     user.Email,
			CreatedAt: user.CreatedAt.String(),
		},
	}, nil
}

// generateJWT is a helper function to create a new JWT token.
func generateJWT(userID string) (string, error) {
	claims := jwt.MapClaims{
		"user_id": userID,
		"exp":     time.Now().Add(time.Hour * 72).Unix(),
	}
	token := jwt.NewWithClaims(jwt.SigningMethodHS256, claims)
	return token.SignedString([]byte(config.JWTSecret))
}

