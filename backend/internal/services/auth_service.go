package services

import (
	"context"
	"errors"
	"strings"
	"time"

	"go.mongodb.org/mongo-driver/bson/primitive"

	"pulsevote/internal/config"
	"pulsevote/internal/models"
	"pulsevote/internal/repositories"
	"pulsevote/internal/utils"
)

// Auth service errors.
var (
	ErrEmailExists  = errors.New("an account with this email already exists")
	ErrInvalidCreds = errors.New("invalid email or password")
	ErrValidation   = errors.New("please provide a name, valid email and a password of at least 6 characters")
)

// AuthService handles registration and login.
type AuthService struct {
	users *repositories.UserRepository
	cfg   *config.Config
}

// NewAuthService creates an AuthService.
func NewAuthService(users *repositories.UserRepository, cfg *config.Config) *AuthService {
	return &AuthService{users: users, cfg: cfg}
}

// Register validates input, hashes the password, stores the user and returns a JWT.
func (s *AuthService) Register(ctx context.Context, name, email, password string) (*models.User, string, error) {
	name = strings.TrimSpace(name)
	email = strings.ToLower(strings.TrimSpace(email))
	if name == "" || !strings.Contains(email, "@") || len(password) < 6 {
		return nil, "", ErrValidation
	}

	existing, err := s.users.FindByEmail(ctx, email)
	if err != nil {
		return nil, "", err
	}
	if existing != nil {
		return nil, "", ErrEmailExists
	}

	hash, err := utils.HashPassword(password)
	if err != nil {
		return nil, "", err
	}

	user := &models.User{
		ID:        primitive.NewObjectID(),
		Name:      name,
		Email:     email,
		Password:  hash,
		CreatedAt: time.Now(),
	}
	if err := s.users.Create(ctx, user); err != nil {
		// A concurrent insert with the same email trips the unique index.
		return nil, "", ErrEmailExists
	}

	token, err := utils.GenerateJWT(s.cfg.JWTSecret, user.ID.Hex(), s.cfg.JWTExpiry)
	if err != nil {
		return nil, "", err
	}
	return user, token, nil
}

// Login verifies credentials and returns the user plus a JWT.
func (s *AuthService) Login(ctx context.Context, email, password string) (*models.User, string, error) {
	email = strings.ToLower(strings.TrimSpace(email))
	user, err := s.users.FindByEmail(ctx, email)
	if err != nil {
		return nil, "", err
	}
	if user == nil || !utils.CheckPassword(user.Password, password) {
		return nil, "", ErrInvalidCreds
	}
	token, err := utils.GenerateJWT(s.cfg.JWTSecret, user.ID.Hex(), s.cfg.JWTExpiry)
	if err != nil {
		return nil, "", err
	}
	return user, token, nil
}

// GetUser looks up a user by ID.
func (s *AuthService) GetUser(ctx context.Context, id primitive.ObjectID) (*models.User, error) {
	return s.users.FindByID(ctx, id)
}
