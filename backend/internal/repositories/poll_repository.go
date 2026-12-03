package repositories

import (
	"context"
	"errors"
	"time"

	"go.mongodb.org/mongo-driver/bson"
	"go.mongodb.org/mongo-driver/bson/primitive"
	"go.mongodb.org/mongo-driver/mongo"
	"go.mongodb.org/mongo-driver/mongo/options"

	"pulsevote/internal/models"
)

// PollRepository provides data access for polls.
type PollRepository struct {
	col *mongo.Collection
}

// NewPollRepository builds a PollRepository and ensures required indexes.
func NewPollRepository(db *mongo.Database) *PollRepository {
	repo := &PollRepository{col: db.Collection("polls")}
	ctx := context.Background()
	// Unique slug index guarantees globally unique public URLs.
	_, _ = repo.col.Indexes().CreateOne(ctx, mongo.IndexModel{
		Keys:    bson.D{{Key: "slug", Value: 1}},
		Options: optionsUnique(),
	})
	// Supports the creator dashboard listing query.
	_, _ = repo.col.Indexes().CreateOne(ctx, mongo.IndexModel{
		Keys: bson.D{{Key: "creatorId", Value: 1}, {Key: "createdAt", Value: -1}},
	})
	return repo
}

// Create inserts a new poll, normalising timestamps and version.
func (r *PollRepository) Create(ctx context.Context, p *models.Poll) error {
	now := time.Now()
	p.CreatedAt = now
	p.UpdatedAt = now
	p.ResultVersion = 0
	_, err := r.col.InsertOne(ctx, p)
	return err
}

// FindBySlug returns the poll with the given public slug, or nil if not found.
func (r *PollRepository) FindBySlug(ctx context.Context, slug string) (*models.Poll, error) {
	var p models.Poll
	err := r.col.FindOne(ctx, bson.M{"slug": slug}).Decode(&p)
	if errors.Is(err, mongo.ErrNoDocuments) {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}
	return &p, nil
}

// FindByID returns the poll with the given id, or nil if not found.
func (r *PollRepository) FindByID(ctx context.Context, id primitive.ObjectID) (*models.Poll, error) {
	var p models.Poll
	err := r.col.FindOne(ctx, bson.M{"_id": id}).Decode(&p)
	if errors.Is(err, mongo.ErrNoDocuments) {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}
	return &p, nil
}

// ListByCreator returns all polls owned by a creator, newest first.
func (r *PollRepository) ListByCreator(ctx context.Context, creatorID primitive.ObjectID) ([]models.Poll, error) {
	opts := options.Find().SetSort(bson.D{{Key: "createdAt", Value: -1}})
	cursor, err := r.col.Find(ctx, bson.M{"creatorId": creatorID}, opts)
	if err != nil {
		return nil, err
	}
	defer cursor.Close(ctx)

	var polls = make([]models.Poll, 0)
	if err := cursor.All(ctx, &polls); err != nil {
		return nil, err
	}
	return polls, nil
}

// SetStatus updates the status of a poll (e.g. "closed").
func (r *PollRepository) SetStatus(ctx context.Context, id primitive.ObjectID, status string) error {
	_, err := r.col.UpdateOne(ctx,
		bson.M{"_id": id},
		bson.M{"$set": bson.M{"status": status, "updatedAt": time.Now()}},
	)
	return err
}

// Delete removes a poll by id.
func (r *PollRepository) Delete(ctx context.Context, id primitive.ObjectID) error {
	_, err := r.col.DeleteOne(ctx, bson.M{"_id": id})
	return err
}

// ApplyVote atomically increments an option's vote count and the result version.
// The filter on "options.id" ensures the option belongs to the poll.
func (r *PollRepository) ApplyVote(ctx context.Context, pollID primitive.ObjectID, optionID string) error {
	_, err := r.col.UpdateOne(ctx,
		bson.M{"_id": pollID, "options.id": optionID},
		bson.M{
			"$inc": bson.M{"options.$.votes": 1, "resultVersion": 1},
			"$set": bson.M{"updatedAt": time.Now()},
		},
	)
	return err
}
