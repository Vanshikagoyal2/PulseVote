package services

import (
	"context"
	"errors"
	"fmt"
	"strings"
	"time"

	"go.mongodb.org/mongo-driver/bson/primitive"

	"pulsevote/internal/models"
	"pulsevote/internal/realtime"
	"pulsevote/internal/repositories"
	"pulsevote/internal/utils"
)

// Poll service errors.
var (
	ErrPollNotFound  = errors.New("poll not found")
	ErrInvalidPoll   = errors.New("a question and at least two non-empty, unique options are required")
	ErrNotOwner      = errors.New("you are not allowed to manage this poll")
	ErrInvalidExpiry = errors.New("expiry time must be in the future")
)

// PollService handles poll lifecycle and results.
type PollService struct {
	polls *repositories.PollRepository
	votes *repositories.VoteRepository
	hub   *realtime.Hub
}

// NewPollService creates a PollService.
func NewPollService(polls *repositories.PollRepository, votes *repositories.VoteRepository, hub *realtime.Hub) *PollService {
	return &PollService{polls: polls, votes: votes, hub: hub}
}

// Create validates and persists a new poll owned by creatorID.
func (s *PollService) Create(ctx context.Context, creatorID primitive.ObjectID, question string, options []string, expiresAt *time.Time, visibility string) (*models.Poll, error) {
	question = strings.TrimSpace(question)
	if question == "" || len(options) < 2 {
		return nil, ErrInvalidPoll
	}

	if visibility != "always" && visibility != "after_vote" && visibility != "after_close" {
		visibility = "always"
	}

	seen := make(map[string]bool)
	cleaned := make([]string, 0, len(options))
	for _, opt := range options {
		t := strings.TrimSpace(opt)
		if t == "" {
			return nil, ErrInvalidPoll
		}
		key := strings.ToLower(t)
		if seen[key] {
			return nil, ErrInvalidPoll
		}
		seen[key] = true
		cleaned = append(cleaned, t)
	}

	if expiresAt != nil && !expiresAt.After(time.Now()) {
		return nil, ErrInvalidExpiry
	}

	opts := make([]models.PollOption, len(cleaned))
	for i, text := range cleaned {
		opts[i] = models.PollOption{
			ID:   primitive.NewObjectID().Hex(),
			Text: text,
		}
	}

	poll := &models.Poll{
		ID:                primitive.NewObjectID(),
		CreatorID:         creatorID,
		Slug:              utils.GenerateSlug(),
		Question:          question,
		Options:           opts,
		Status:            "active",
		ExpiresAt:         expiresAt,
		ResultsVisibility: visibility,
	}
	if err := s.polls.Create(ctx, poll); err != nil {
		return nil, err
	}
	return poll, nil
}

// GetBySlug returns a public poll by slug.
func (s *PollService) GetBySlug(ctx context.Context, slug string) (*models.Poll, error) {
	poll, err := s.polls.FindBySlug(ctx, slug)
	if err != nil {
		return nil, err
	}
	if poll == nil {
		return nil, ErrPollNotFound
	}
	return poll, nil
}

// ListByCreator returns all polls owned by a creator.
func (s *PollService) ListByCreator(ctx context.Context, creatorID primitive.ObjectID) ([]models.Poll, error) {
	return s.polls.ListByCreator(ctx, creatorID)
}

// GetOwned returns a poll only if it belongs to the creator.
func (s *PollService) GetOwned(ctx context.Context, creatorID, pollID primitive.ObjectID) (*models.Poll, error) {
	poll, err := s.polls.FindByID(ctx, pollID)
	if err != nil {
		return nil, err
	}
	if poll == nil {
		return nil, ErrPollNotFound
	}
	if poll.CreatorID != creatorID {
		return nil, ErrNotOwner
	}
	return poll, nil
}

// Close marks a poll as closed and broadcasts the final snapshot.
func (s *PollService) Close(ctx context.Context, creatorID, pollID primitive.ObjectID) (*models.Poll, error) {
	poll, err := s.GetOwned(ctx, creatorID, pollID)
	if err != nil {
		return nil, err
	}
	if err := s.polls.SetStatus(ctx, pollID, "closed"); err != nil {
		return nil, err
	}
	poll.Status = "closed"
	snap := realtime.BuildSnapshot(poll)
	_ = s.hub.Publish(ctx, snap)
	return poll, nil
}

// Delete removes a poll owned by the creator.
func (s *PollService) Delete(ctx context.Context, creatorID, pollID primitive.ObjectID) error {
	poll, err := s.GetOwned(ctx, creatorID, pollID)
	if err != nil {
		return err
	}
	_ = poll
	return s.polls.Delete(ctx, pollID)
}

// Results returns the live snapshot for a poll, preferring the Redis cache but
// falling back to MongoDB (the durable source of truth) on a cache miss.
// When the viewer may not see counts yet, a redacted snapshot is returned.
func (s *PollService) Results(ctx context.Context, slug, voterID string, isOwner bool) (*realtime.Snapshot, error) {
	snap, err := s.snapshot(ctx, slug)
	if err != nil {
		return nil, err
	}
	poll, err := s.polls.FindBySlug(ctx, slug)
	if err != nil {
		return nil, err
	}
	if poll == nil {
		return nil, ErrPollNotFound
	}
	if !s.CanViewResults(ctx, poll, voterID, isOwner) {
		redacted := snap.Redact()
		return &redacted, nil
	}
	return snap, nil
}

// snapshot loads the current snapshot from Redis, else rebuilds from MongoDB.
func (s *PollService) snapshot(ctx context.Context, slug string) (*realtime.Snapshot, error) {
	if snap, err := s.hub.GetSnapshot(ctx, slug); err == nil && snap != nil {
		return snap, nil
	}
	poll, err := s.polls.FindBySlug(ctx, slug)
	if err != nil {
		return nil, err
	}
	if poll == nil {
		return nil, ErrPollNotFound
	}
	snap := realtime.BuildSnapshot(poll)
	_ = s.hub.SetSnapshot(ctx, snap)
	return &snap, nil
}

// CanViewResults decides whether a viewer may see result counts.
func (s *PollService) CanViewResults(ctx context.Context, poll *models.Poll, voterID string, isOwner bool) bool {
	if isOwner || poll.ResultsVisibility == "" || poll.ResultsVisibility == "always" {
		return true
	}
	// Results are revealed to everyone once the poll is no longer active.
	if !poll.IsActive() {
		return true
	}
	if poll.ResultsVisibility == "after_close" {
		return false
	}
	// after_vote: only voters who already voted can see counts.
	if voterID == "" {
		return false
	}
	voted, err := s.votes.ExistsByPollAndVoter(ctx, poll.ID, voterID)
	if err != nil {
		return false
	}
	return voted
}

// RedactPoll returns a copy of the poll with per-option vote counts zeroed.
func RedactPoll(poll *models.Poll) *models.Poll {
	copy := *poll
	opts := make([]models.PollOption, len(poll.Options))
	for i, o := range poll.Options {
		opts[i] = models.PollOption{ID: o.ID, Text: o.Text, Votes: 0}
	}
	copy.Options = opts
	return &copy
}

// Timeline returns the raw vote events for a poll (owner analytics).
func (s *PollService) Timeline(ctx context.Context, creatorID, pollID primitive.ObjectID) ([]models.Vote, error) {
	if _, err := s.GetOwned(ctx, creatorID, pollID); err != nil {
		return nil, err
	}
	return s.votes.TimelineByPoll(ctx, pollID)
}

// ExportCSV returns CSV text of the poll's results.
func (s *PollService) ExportCSV(ctx context.Context, creatorID, pollID primitive.ObjectID) (string, string, error) {
	poll, err := s.GetOwned(ctx, creatorID, pollID)
	if err != nil {
		return "", "", err
	}
	var b strings.Builder
	b.WriteString("Option,Votes,Percentage\n")
	var total int64
	for _, o := range poll.Options {
		total += o.Votes
	}
	for _, o := range poll.Options {
		pct := 0.0
		if total > 0 {
			pct = float64(o.Votes) / float64(total) * 100
		}
		fmt.Fprintf(&b, "%q,%d,%.2f\n", o.Text, o.Votes, pct)
	}
	filename := fmt.Sprintf("poll-%s-results.csv", poll.Slug)
	return b.String(), filename, nil
}
