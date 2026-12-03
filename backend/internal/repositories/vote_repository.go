package repositories

import (
	"context"

	"go.mongodb.org/mongo-driver/bson"
	"go.mongodb.org/mongo-driver/bson/primitive"
	"go.mongodb.org/mongo-driver/mongo"
	"go.mongodb.org/mongo-driver/mongo/options"

	"pulsevote/internal/models"
)

// VoteRepository provides data access for votes.
type VoteRepository struct {
	col *mongo.Collection
}

// NewVoteRepository builds a VoteRepository and ensures the compound unique index
// that enforces one vote per (poll, voter) pair at the database level.
func NewVoteRepository(db *mongo.Database) *VoteRepository {
	repo := &VoteRepository{col: db.Collection("votes")}
	_, _ = repo.col.Indexes().CreateOne(context.Background(), mongo.IndexModel{
		Keys:    bson.D{{Key: "pollId", Value: 1}, {Key: "voterId", Value: 1}},
		Options: optionsUnique(),
	})
	return repo
}

// Create inserts a vote. A duplicate (pollId, voterId) returns a mongo duplicate
// key error, which the service layer maps to a friendly conflict response.
func (r *VoteRepository) Create(ctx context.Context, v *models.Vote) error {
	_, err := r.col.InsertOne(ctx, v)
	return err
}

// CountByPoll returns the total number of votes for a poll.
func (r *VoteRepository) CountByPoll(ctx context.Context, pollID primitive.ObjectID) (int64, error) {
	return r.col.CountDocuments(ctx, bson.M{"pollId": pollID})
}

// ExistsByPollAndVoter reports whether the given voter already voted on the poll.
func (r *VoteRepository) ExistsByPollAndVoter(ctx context.Context, pollID primitive.ObjectID, voterID string) (bool, error) {
	count, err := r.col.CountDocuments(ctx, bson.M{"pollId": pollID, "voterId": voterID})
	if err != nil {
		return false, err
	}
	return count > 0, nil
}

// TimelineByPoll returns all votes for a poll ordered oldest-first (for analytics).
func (r *VoteRepository) TimelineByPoll(ctx context.Context, pollID primitive.ObjectID) ([]models.Vote, error) {
	opts := options.Find().SetSort(bson.D{{Key: "createdAt", Value: 1}})
	cursor, err := r.col.Find(ctx, bson.M{"pollId": pollID}, opts)
	if err != nil {
		return nil, err
	}
	defer cursor.Close(ctx)

	votes := make([]models.Vote, 0)
	if err := cursor.All(ctx, &votes); err != nil {
		return nil, err
	}
	return votes, nil
}
