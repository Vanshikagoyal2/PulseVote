package realtime

import (
	"testing"

	"go.mongodb.org/mongo-driver/bson/primitive"

	"pulsevote/internal/models"
)

func TestBuildSnapshot(t *testing.T) {
	poll := &models.Poll{
		ID:       primitive.NewObjectID(),
		Slug:     "abc123",
		Question: "Q?",
		Status:   "active",
		Options: []models.PollOption{
			{ID: "o1", Text: "A", Votes: 3},
			{ID: "o2", Text: "B", Votes: 1},
		},
		ResultVersion: 4,
	}
	snap := BuildSnapshot(poll)

	if snap.TotalVotes != 4 {
		t.Fatalf("total votes = %d, want 4", snap.TotalVotes)
	}
	if snap.Version != 4 {
		t.Fatalf("version = %d, want 4", snap.Version)
	}
	if snap.Options[0].Percent != 75 {
		t.Fatalf("option A percent = %v, want 75", snap.Options[0].Percent)
	}
	if snap.Options[1].Percent != 25 {
		t.Fatalf("option B percent = %v, want 25", snap.Options[1].Percent)
	}
}

func TestBuildSnapshotZeroVotes(t *testing.T) {
	poll := &models.Poll{
		ID:     primitive.NewObjectID(),
		Slug:   "empty",
		Status: "active",
		Options: []models.PollOption{
			{ID: "o1", Text: "A"},
			{ID: "o2", Text: "B"},
		},
	}
	snap := BuildSnapshot(poll)
	if snap.TotalVotes != 0 {
		t.Fatalf("total = %d, want 0", snap.TotalVotes)
	}
	for _, o := range snap.Options {
		if o.Percent != 0 {
			t.Fatalf("percent = %v, want 0 for zero-vote poll", o.Percent)
		}
	}
}
