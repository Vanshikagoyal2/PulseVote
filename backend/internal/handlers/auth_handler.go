package handlers

import (
	"net/http"

	"github.com/gin-gonic/gin"
	"go.mongodb.org/mongo-driver/bson/primitive"

	"pulsevote/internal/middleware"
	"pulsevote/internal/models"
	"pulsevote/internal/services"
	"pulsevote/internal/utils"
)

type registerRequest struct {
	Name     string `json:"name"`
	Email    string `json:"email"`
	Password string `json:"password"`
}

type loginRequest struct {
	Email    string `json:"email"`
	Password string `json:"password"`
}

// Register handles POST /api/auth/register.
func (h *Handlers) Register(c *gin.Context) {
	var req registerRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.Fail(c, http.StatusBadRequest, "invalid request body")
		return
	}
	user, token, err := h.Auth.Register(c.Request.Context(), req.Name, req.Email, req.Password)
	if err != nil {
		status := http.StatusInternalServerError
		if err == services.ErrEmailExists || err == services.ErrValidation {
			status = http.StatusBadRequest
		}
		utils.Fail(c, status, err.Error())
		return
	}
	utils.Created(c, gin.H{"token": token, "user": publicUser(user)})
}

// Login handles POST /api/auth/login.
func (h *Handlers) Login(c *gin.Context) {
	var req loginRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.Fail(c, http.StatusBadRequest, "invalid request body")
		return
	}
	user, token, err := h.Auth.Login(c.Request.Context(), req.Email, req.Password)
	if err != nil {
		status := http.StatusInternalServerError
		if err == services.ErrInvalidCreds {
			status = http.StatusUnauthorized
		}
		utils.Fail(c, status, err.Error())
		return
	}
	utils.OK(c, gin.H{"token": token, "user": publicUser(user)})
}

// Me handles GET /api/auth/me.
func (h *Handlers) Me(c *gin.Context) {
	raw := middleware.CurrentUserID(c)
	id, err := primitive.ObjectIDFromHex(raw)
	if err != nil {
		utils.Fail(c, http.StatusUnauthorized, "invalid session")
		return
	}
	user, err := h.Auth.GetUser(c.Request.Context(), id)
	if err != nil || user == nil {
		utils.Fail(c, http.StatusUnauthorized, "user not found")
		return
	}
	utils.OK(c, publicUser(user))
}

func publicUser(u *models.User) gin.H {
	return gin.H{"id": u.ID.Hex(), "name": u.Name, "email": u.Email}
}
