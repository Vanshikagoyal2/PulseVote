package middleware

import (
	"net/http"
	"sync"
	"time"

	"github.com/gin-gonic/gin"

	"pulsevote/internal/utils"
)

// RateLimiter is a simple per-IP fixed-window limiter.
type RateLimiter struct {
	mu       sync.Mutex
	requests map[string][]time.Time
	limit    int
	window   time.Duration
}

// NewRateLimiter creates a limiter allowing `perMin` requests per minute per IP.
func NewRateLimiter(perMin int) *RateLimiter {
	return &RateLimiter{
		requests: make(map[string][]time.Time),
		limit:    perMin,
		window:   time.Minute,
	}
}

// Middleware returns the gin handler enforcing the limit.
func (rl *RateLimiter) Middleware() gin.HandlerFunc {
	return func(c *gin.Context) {
		ip := c.ClientIP()
		now := time.Now()
		cutoff := now.Add(-rl.window)

		rl.mu.Lock()
		times := rl.requests[ip]
		kept := times[:0]
		for _, t := range times {
			if t.After(cutoff) {
				kept = append(kept, t)
			}
		}
		if len(kept) >= rl.limit {
			rl.requests[ip] = kept
			rl.mu.Unlock()
			utils.Fail(c, http.StatusTooManyRequests, "too many requests, please slow down")
			c.Abort()
			return
		}
		rl.requests[ip] = append(kept, now)
		rl.mu.Unlock()
		c.Next()
	}
}
