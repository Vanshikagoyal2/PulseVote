package handlers

import (
	"encoding/json"
	"fmt"
	"net/http"
	"time"

	"github.com/gin-gonic/gin"

	"pulsevote/internal/realtime"
)

// StreamResults handles GET /api/polls/:slug/stream (SSE).
// It sends an initial snapshot, then pushes live updates until the client leaves.
// Per-client result visibility is enforced by redacting snapshots the viewer may
// not see yet (e.g. "after_vote" / "after_close" polls).
func (h *Handlers) StreamResults(c *gin.Context) {
	slug := c.Param("slug")
	voterID := c.Query("voterId")

	poll, err := h.Poll.GetBySlug(c.Request.Context(), slug)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"success": false, "error": "poll not found"})
		return
	}

	c.Writer.Header().Set("Content-Type", "text/event-stream")
	c.Writer.Header().Set("Cache-Control", "no-cache")
	c.Writer.Header().Set("Connection", "keep-alive")
	c.Writer.Header().Set("X-Accel-Buffering", "no")

	flusher, ok := c.Writer.(http.Flusher)
	if !ok {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "streaming unsupported"})
		return
	}

	isOwner := h.isOwner(c, poll)
	canSee := h.Poll.CanViewResults(c.Request.Context(), poll, voterID, isOwner)

	// Send the current snapshot immediately so a reconnecting client recovers state.
	if snap, err := h.Poll.Results(c.Request.Context(), slug, voterID, isOwner); err == nil && snap != nil {
		fmt.Fprintf(c.Writer, "data: %s\n\n", mustJSON(snap))
		flusher.Flush()
	}

	msgs, cleanup := h.Hub.AddClient(slug)
	defer cleanup()

	// Heartbeat keeps the connection alive through idle proxies/load balancers.
	heartbeat := time.NewTicker(25 * time.Second)
	defer heartbeat.Stop()

	clientGone := c.Request.Context().Done()
	for {
		select {
		case <-clientGone:
			return
		case <-heartbeat.C:
			fmt.Fprint(c.Writer, ": ping\n\n")
			flusher.Flush()
		case msg, ok := <-msgs:
			if !ok {
				return
			}
			out := msg
			if !canSee {
				// Reveal results to everyone once an "after_close" poll closes.
				if poll.ResultsVisibility == "after_close" {
					canSee = h.Poll.CanViewResults(c.Request.Context(), poll, voterID, isOwner)
				}
				if !canSee {
					var snap realtime.Snapshot
					if json.Unmarshal([]byte(msg), &snap) == nil {
						out = string(mustJSON(snap.Redact()))
					}
				}
			}
			fmt.Fprintf(c.Writer, "data: %s\n\n", out)
			flusher.Flush()
		}
	}
}
