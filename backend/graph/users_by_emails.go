package graph

import (
	"balkanid-backend/graph/model"
	"balkanid-backend/internal/db"
	"balkanid-backend/internal/models"
	"context"
	"fmt"
)

func (r *Resolver) UsersByEmails(ctx context.Context, emails []string) ([]*model.User, error) {
	if len(emails) == 0 {
		return []*model.User{}, nil
	}

	var users []models.User
	if err := db.DB.Where("email IN ?", emails).Find(&users).Error; err != nil {
		return nil, fmt.Errorf("could not query users by email: %w", err)
	}

	var gqlUsers []*model.User
	for _, u := range users {
		gqlUsers = append(gqlUsers, &model.User{
			ID:        u.ID.String(),
			Username:  u.Username,
			Email:     u.Email,
			CreatedAt: u.CreatedAt.String(),
		})
	}

	return gqlUsers, nil
}
