package services

import (
	"context"
	"errors"
	"time"

	"go.mongodb.org/mongo-driver/bson/primitive"
	"go.mongodb.org/mongo-driver/mongo"

	"pulsevote/internal/models"
	"pulsevote/internal/realtime"
	"pulsevote/internal/repositories"
)

// Vote service errors.
var (
	ErrPollClosed    = errors.New("this poll is closed or has expired")
	ErrInvalidOption = errors.New("the selected option does not belong to this poll")
	ErrDuplicateVote = errors.New("you have already voted on this poll")
	ErrNoVoterID     = errors.New("missing voter identity")
)

// VoteService handles casting votes and broadcasting results.
type VoteService struct {
	polls *repositories.PollRepository
	votes *repositories.VoteRepository
	hub   *realtime.Hub
}

// NewVoteService creates a VoteService.
func NewVoteService(polls *repositories.PollRepository, votes *repositories.VoteRepository, hub *realtime.Hub) *VoteService {
	return &VoteService{polls: polls, votes: votes, hub: hub}
}

// Cast validates and records a vote, then publishes the updated snapshot.
// It returns the fresh snapshot so the caller can render it immediately.
func (s *VoteService) Cast(ctx context.Context, slug, voterID, optionID string) (*realtime.Snapshot, error) {
	if voterID == "" {
		return nil, ErrNoVoterID
	}

	poll, err := s.polls.FindBySlug(ctx, slug)
	if err != nil {
		return nil, err
	}
	if poll == nil {
		return nil, ErrPollNotFound
	}
	if !poll.IsActive() {
		return nil, ErrPollClosed
	}

	valid := false
	for _, o := range poll.Options {
		if o.ID == optionID {
			valid = true
			break
		}
	}
	if !valid {
		return nil, ErrInvalidOption
	}

	vote := &models.Vote{
		ID:        primitive.NewObjectID(),
		PollID:    poll.ID,
		VoterID:   voterID,
		OptionID:  optionID,
		CreatedAt: time.Now(),
	}
	if err := s.votes.Create(ctx, vote); err != nil {
		if mongo.IsDuplicateKeyError(err) {
			return nil, ErrDuplicateVote
		}
		return nil, err
	}

	if err := s.polls.ApplyVote(ctx, poll.ID, optionID); err != nil {
		return nil, err
	}

	updated, err := s.polls.FindByID(ctx, poll.ID)
	if err != nil {
		return nil, err
	}
	snap := realtime.BuildSnapshot(updated)
	// Enforce result visibility: an "after_close" poll still in progress hides
	// counts even from the voter who just voted (they still get confirmation).
	if updated.ResultsVisibility == "after_close" && updated.IsActive() {
		redacted := snap.Redact()
		snap = redacted
	}
	// Publishing is best-effort: MongoDB is the durable source of truth and new
	// SSE subscribers hydrate from it, so a Redis hiccup cannot lose votes.
	_ = s.hub.Publish(ctx, snap)
	return &snap, nil
}
