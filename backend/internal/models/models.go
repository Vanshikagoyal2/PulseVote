package models

import (
	"time"

	"go.mongodb.org/mongo-driver/bson/primitive"
)

// User represents an authenticated poll creator.
type User struct {
	ID        primitive.ObjectID `bson:"_id,omitempty" json:"id"`
	Name      string             `bson:"name" json:"name"`
	Email     string             `bson:"email" json:"email"`
	Password  string             `bson:"password" json:"-"`
	CreatedAt time.Time          `bson:"createdAt" json:"createdAt"`
}

// PollOption is a single choice within a poll.
type PollOption struct {
	ID    string `bson:"id" json:"id"`
	Text  string `bson:"text" json:"text"`
	Votes int64  `bson:"votes" json:"votes"`
}

// Poll is the core aggregate for a live poll.
type Poll struct {
	ID        primitive.ObjectID `bson:"_id,omitempty" json:"id"`
	CreatorID primitive.ObjectID `bson:"creatorId" json:"creatorId"`
	Slug      string             `bson:"slug" json:"slug"`
	Question  string             `bson:"question" json:"question"`
	Options   []PollOption       `bson:"options" json:"options"`
	Status    string             `bson:"status" json:"status"`
	ExpiresAt *time.Time         `bson:"expiresAt,omitempty" json:"expiresAt,omitempty"`
	// ResultsVisibility controls who can see live counts: "always", "after_vote" or "after_close".
	ResultsVisibility string    `bson:"resultsVisibility" json:"resultsVisibility"`
	ResultVersion     int64     `bson:"resultVersion" json:"resultVersion"`
	CreatedAt         time.Time `bson:"createdAt" json:"createdAt"`
	UpdatedAt         time.Time `bson:"updatedAt" json:"updatedAt"`
}

// IsExpired reports whether the poll has passed its expiry time.
func (p *Poll) IsExpired() bool {
	return p.ExpiresAt != nil && time.Now().After(*p.ExpiresAt)
}

// IsActive reports whether the poll is currently accepting votes.
func (p *Poll) IsActive() bool {
	return p.Status == "active" && !p.IsExpired()
}

// Vote is a single anonymous vote tied to a voter identity.
type Vote struct {
	ID        primitive.ObjectID `bson:"_id,omitempty" json:"id"`
	PollID    primitive.ObjectID `bson:"pollId" json:"pollId"`
	VoterID   string             `bson:"voterId" json:"voterId"`
	OptionID  string             `bson:"optionId" json:"optionId"`
	CreatedAt time.Time          `bson:"createdAt" json:"createdAt"`
}
