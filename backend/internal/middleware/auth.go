package middleware

import (
	"net/http"
	"strings"

	"github.com/gin-gonic/gin"

	"pulsevote/internal/utils"
)

// Auth validates the Bearer token and stores the user ID in the context.
func Auth(jwtSecret string) gin.HandlerFunc {
	return func(c *gin.Context) {
		auth := c.GetHeader("Authorization")
		if auth == "" || !strings.HasPrefix(auth, "Bearer ") {
			utils.Fail(c, http.StatusUnauthorized, "authentication required")
			c.Abort()
			return
		}
		token := strings.TrimPrefix(auth, "Bearer ")
		userID, err := utils.ParseJWT(jwtSecret, token)
		if err != nil {
			utils.Fail(c, http.StatusUnauthorized, "invalid or expired token")
			c.Abort()
			return
		}
		c.Set("userID", userID)
		c.Next()
	}
}

// CurrentUserID returns the authenticated user's ObjectID hex from context.
func CurrentUserID(c *gin.Context) string {
	if v, ok := c.Get("userID"); ok {
		if s, ok := v.(string); ok {
			return s
		}
	}
	return ""
}
