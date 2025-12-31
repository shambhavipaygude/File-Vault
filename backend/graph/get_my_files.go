package graph

import (
	"balkanid-backend/graph/model"
	"balkanid-backend/internal/db"
	"balkanid-backend/internal/models"
	"balkanid-backend/internal/middleware"
	"context"
	"fmt"
)

func (r *Resolver) Me(ctx context.Context) (*model.User, error) {
	userID, ok := middleware.GetUserIDFromContext(ctx)
	if !ok {
		return nil, fmt.Errorf("user not authenticated")
	}

	var user models.User
	if err := db.DB.First(&user, "id = ?", userID).Error; err != nil {
		return nil, fmt.Errorf("user not found")
	}

	return &model.User{
		ID:        user.ID.String(),
		Username:  user.Username,
		Email:     user.Email,
		CreatedAt: user.CreatedAt.String(),
	}, nil
}

