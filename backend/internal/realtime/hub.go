package realtime

import (
	"context"
	"encoding/json"
	"sync"

	"github.com/redis/go-redis/v9"

	"pulsevote/internal/models"
)

// OptionResult is the per-option tally included in a snapshot.
type OptionResult struct {
	ID      string  `json:"id"`
	Text    string  `json:"text"`
	Votes   int64   `json:"votes"`
	Percent float64 `json:"percent"`
}

// Snapshot is the live result payload broadcast to clients.
type Snapshot struct {
	PollID     string         `json:"pollId"`
	Slug       string         `json:"slug"`
	Question   string         `json:"question"`
	Status     string         `json:"status"`
	Version    int64          `json:"version"`
	TotalVotes int64          `json:"totalVotes"`
	Options    []OptionResult `json:"options"`
	// Hidden is true when the viewer is not permitted to see counts yet.
	Hidden bool `json:"hidden"`
}

// Redact returns a copy of the snapshot with all counts hidden.
func (s Snapshot) Redact() Snapshot {
	redacted := s
	redacted.TotalVotes = 0
	redacted.Hidden = true
	opts := make([]OptionResult, len(s.Options))
	for i, o := range s.Options {
		opts[i] = OptionResult{ID: o.ID, Text: o.Text, Votes: 0, Percent: 0}
	}
	redacted.Options = opts
	return redacted
}

// BuildSnapshot computes a snapshot from a poll document.
func BuildSnapshot(p *models.Poll) Snapshot {
	var total int64
	for _, o := range p.Options {
		total += o.Votes
	}
	opts := make([]OptionResult, len(p.Options))
	for i, o := range p.Options {
		pct := 0.0
		if total > 0 {
			pct = float64(o.Votes) / float64(total) * 100
		}
		opts[i] = OptionResult{ID: o.ID, Text: o.Text, Votes: o.Votes, Percent: pct}
	}
	return Snapshot{
		PollID:     p.ID.Hex(),
		Slug:       p.Slug,
		Question:   p.Question,
		Status:     p.Status,
		Version:    p.ResultVersion,
		TotalVotes: total,
		Options:    opts,
	}
}

// Hub manages Redis-backed snapshots, pub/sub publishing and SSE client fan-out.
type Hub struct {
	rdb     *redis.Client
	mu      sync.Mutex
	clients map[string]map[chan string]struct{}
	cancels map[string]context.CancelFunc
}

// NewHub creates a new realtime hub.
func NewHub(rdb *redis.Client) *Hub {
	return &Hub{
		rdb:     rdb,
		clients: make(map[string]map[chan string]struct{}),
		cancels: make(map[string]context.CancelFunc),
	}
}

func snapshotKey(slug string) string { return "poll:snapshot:" + slug }
func channel(slug string) string     { return "poll:updates:" + slug }

// SetSnapshot stores the latest snapshot in Redis for fast recovery.
func (h *Hub) SetSnapshot(ctx context.Context, s Snapshot) error {
	b, err := json.Marshal(s)
	if err != nil {
		return err
	}
	return h.rdb.Set(ctx, snapshotKey(s.Slug), b, 0).Err()
}

// GetSnapshot reads the cached snapshot, returning (nil, nil) when absent.
func (h *Hub) GetSnapshot(ctx context.Context, slug string) (*Snapshot, error) {
	b, err := h.rdb.Get(ctx, snapshotKey(slug)).Bytes()
	if err == redis.Nil {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}
	var s Snapshot
	if err := json.Unmarshal(b, &s); err != nil {
		return nil, err
	}
	return &s, nil
}

// Publish stores the snapshot and broadcasts it to all subscribers of the poll.
// A Redis snapshot failure is non-fatal because MongoDB remains the source of truth.
func (h *Hub) Publish(ctx context.Context, s Snapshot) error {
	b, err := json.Marshal(s)
	if err != nil {
		return err
	}
	_ = h.SetSnapshot(ctx, s)
	return h.rdb.Publish(ctx, channel(s.Slug), b).Err()
}

// AddClient registers an SSE client for a poll and returns its message channel
// plus a cleanup function that must be called when the client disconnects.
func (h *Hub) AddClient(slug string) (chan string, func()) {
	ch := make(chan string, 32)

	h.mu.Lock()
	if h.clients[slug] == nil {
		h.clients[slug] = make(map[chan string]struct{})
		ctx, cancel := context.WithCancel(context.Background())
		h.cancels[slug] = cancel
		go h.listen(ctx, slug)
	}
	h.clients[slug][ch] = struct{}{}
	h.mu.Unlock()

	cleanup := func() {
		h.mu.Lock()
		if subs := h.clients[slug]; subs != nil {
			delete(subs, ch)
			if len(subs) == 0 {
				delete(h.clients, slug)
				if cancel := h.cancels[slug]; cancel != nil {
					cancel()
					delete(h.cancels, slug)
				}
			}
		}
		h.mu.Unlock()
		close(ch)
	}
	return ch, cleanup
}

// listen forwards Redis pub/sub messages to all local SSE clients for a slug.
func (h *Hub) listen(ctx context.Context, slug string) {
	sub := h.rdb.Subscribe(ctx, channel(slug))
	defer sub.Close()
	msgs := sub.Channel()
	for {
		select {
		case <-ctx.Done():
			return
		case msg, ok := <-msgs:
			if !ok {
				return
			}
			h.mu.Lock()
			for client := range h.clients[slug] {
				select {
				case client <- msg.Payload:
				default:
				}
			}
			h.mu.Unlock()
		}
	}
}
