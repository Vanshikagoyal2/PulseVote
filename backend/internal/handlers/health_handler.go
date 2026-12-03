package handlers

import (
	"encoding/json"

	"github.com/gin-gonic/gin"

	"pulsevote/internal/utils"
)

// Health handles GET /api/health.
func (h *Handlers) Health(c *gin.Context) {
	utils.OK(c, gin.H{"status": "ok"})
}

// mustJSON marshals a value to JSON, returning "{}" on failure.
func mustJSON(v interface{}) []byte {
	b, err := json.Marshal(v)
	if err != nil {
		return []byte("{}")
	}
	return b
}
