package handlers

import (
	"net/http"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
	"go.mongodb.org/mongo-driver/bson/primitive"

	"pulsevote/internal/middleware"
	"pulsevote/internal/models"
	"pulsevote/internal/services"
	"pulsevote/internal/utils"
)

type createPollRequest struct {
	Question          string     `json:"question"`
	Options           []string   `json:"options"`
	ExpiresAt         *time.Time `json:"expiresAt"`
	ResultsVisibility string     `json:"resultsVisibility"`
}

// CreatePoll handles POST /api/me/polls.
func (h *Handlers) CreatePoll(c *gin.Context) {
	creatorID, err := primitive.ObjectIDFromHex(middleware.CurrentUserID(c))
	if err != nil {
		utils.Fail(c, http.StatusUnauthorized, "invalid session")
		return
	}
	var req createPollRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.Fail(c, http.StatusBadRequest, "invalid request body")
		return
	}
	poll, err := h.Poll.Create(c.Request.Context(), creatorID, req.Question, req.Options, req.ExpiresAt, req.ResultsVisibility)
	if err != nil {
		status := http.StatusInternalServerError
		if err == services.ErrInvalidPoll || err == services.ErrInvalidExpiry {
			status = http.StatusBadRequest
		}
		utils.Fail(c, status, err.Error())
		return
	}
	utils.Created(c, poll)
}

// ListPolls handles GET /api/me/polls (creator's own polls).
func (h *Handlers) ListPolls(c *gin.Context) {
	creatorID, err := primitive.ObjectIDFromHex(middleware.CurrentUserID(c))
	if err != nil {
		utils.Fail(c, http.StatusUnauthorized, "invalid session")
		return
	}
	polls, err := h.Poll.ListByCreator(c.Request.Context(), creatorID)
	if err != nil {
		utils.Fail(c, http.StatusInternalServerError, "failed to load polls")
		return
	}
	utils.OK(c, polls)
}

// GetPublicPoll handles GET /api/polls/:slug (public, no auth).
func (h *Handlers) GetPublicPoll(c *gin.Context) {
	slug := c.Param("slug")
	poll, err := h.Poll.GetBySlug(c.Request.Context(), slug)
	if err != nil {
		status := http.StatusInternalServerError
		if err == services.ErrPollNotFound {
			status = http.StatusNotFound
		}
		utils.Fail(c, status, err.Error())
		return
	}
	voterID := c.Query("voterId")
	if !h.Poll.CanViewResults(c.Request.Context(), poll, voterID, h.isOwner(c, poll)) {
		utils.OK(c, services.RedactPoll(poll))
		return
	}
	utils.OK(c, poll)
}

// GetResults handles GET /api/polls/:slug/results.
func (h *Handlers) GetResults(c *gin.Context) {
	slug := c.Param("slug")
	poll, err := h.Poll.GetBySlug(c.Request.Context(), slug)
	if err != nil {
		status := http.StatusInternalServerError
		if err == services.ErrPollNotFound {
			status = http.StatusNotFound
		}
		utils.Fail(c, status, err.Error())
		return
	}
	snap, err := h.Poll.Results(c.Request.Context(), slug, c.Query("voterId"), h.isOwner(c, poll))
	if err != nil {
		utils.Fail(c, http.StatusInternalServerError, "failed to load results")
		return
	}
	utils.OK(c, snap)
}

// GetTimeline handles GET /api/me/polls/:id/timeline (owner analytics).
func (h *Handlers) GetTimeline(c *gin.Context) {
	creatorID, err := primitive.ObjectIDFromHex(middleware.CurrentUserID(c))
	if err != nil {
		utils.Fail(c, http.StatusUnauthorized, "invalid session")
		return
	}
	pollID, err := primitive.ObjectIDFromHex(c.Param("id"))
	if err != nil {
		utils.Fail(c, http.StatusBadRequest, "invalid poll id")
		return
	}
	votes, err := h.Poll.Timeline(c.Request.Context(), creatorID, pollID)
	if err != nil {
		status := http.StatusInternalServerError
		if err == services.ErrPollNotFound {
			status = http.StatusNotFound
		} else if err == services.ErrNotOwner {
			status = http.StatusForbidden
		}
		utils.Fail(c, status, err.Error())
		return
	}
	utils.OK(c, votes)
}

// ClosePoll handles PATCH /api/me/polls/:id/close.
func (h *Handlers) ClosePoll(c *gin.Context) {
	creatorID, err := primitive.ObjectIDFromHex(middleware.CurrentUserID(c))
	if err != nil {
		utils.Fail(c, http.StatusUnauthorized, "invalid session")
		return
	}
	pollID, err := primitive.ObjectIDFromHex(c.Param("id"))
	if err != nil {
		utils.Fail(c, http.StatusBadRequest, "invalid poll id")
		return
	}
	poll, err := h.Poll.Close(c.Request.Context(), creatorID, pollID)
	if err != nil {
		status := http.StatusInternalServerError
		if err == services.ErrPollNotFound {
			status = http.StatusNotFound
		} else if err == services.ErrNotOwner {
			status = http.StatusForbidden
		}
		utils.Fail(c, status, err.Error())
		return
	}
	utils.OK(c, poll)
}

// DeletePoll handles DELETE /api/me/polls/:id.
func (h *Handlers) DeletePoll(c *gin.Context) {
	creatorID, err := primitive.ObjectIDFromHex(middleware.CurrentUserID(c))
	if err != nil {
		utils.Fail(c, http.StatusUnauthorized, "invalid session")
		return
	}
	pollID, err := primitive.ObjectIDFromHex(c.Param("id"))
	if err != nil {
		utils.Fail(c, http.StatusBadRequest, "invalid poll id")
		return
	}
	if err := h.Poll.Delete(c.Request.Context(), creatorID, pollID); err != nil {
		status := http.StatusInternalServerError
		if err == services.ErrPollNotFound {
			status = http.StatusNotFound
		} else if err == services.ErrNotOwner {
			status = http.StatusForbidden
		}
		utils.Fail(c, status, err.Error())
		return
	}
	utils.OK(c, gin.H{"deleted": true})
}

// ExportPoll handles GET /api/me/polls/:id/export.
func (h *Handlers) ExportPoll(c *gin.Context) {
	creatorID, err := primitive.ObjectIDFromHex(middleware.CurrentUserID(c))
	if err != nil {
		utils.Fail(c, http.StatusUnauthorized, "invalid session")
		return
	}
	pollID, err := primitive.ObjectIDFromHex(c.Param("id"))
	if err != nil {
		utils.Fail(c, http.StatusBadRequest, "invalid poll id")
		return
	}
	csv, filename, err := h.Poll.ExportCSV(c.Request.Context(), creatorID, pollID)
	if err != nil {
		status := http.StatusInternalServerError
		if err == services.ErrPollNotFound {
			status = http.StatusNotFound
		} else if err == services.ErrNotOwner {
			status = http.StatusForbidden
		}
		utils.Fail(c, status, err.Error())
		return
	}
	c.Header("Content-Type", "text/csv")
	c.Header("Content-Disposition", "attachment; filename="+filename)
	c.String(http.StatusOK, csv)
}

// isOwner reports whether the request carries a valid token of the poll's creator.
func (h *Handlers) isOwner(c *gin.Context, poll *models.Poll) bool {
	auth := c.GetHeader("Authorization")
	if !strings.HasPrefix(auth, "Bearer ") {
		return false
	}
	uid, err := utils.ParseJWT(h.Cfg.JWTSecret, strings.TrimPrefix(auth, "Bearer "))
	if err != nil {
		return false
	}
	return uid == poll.CreatorID.Hex()
}
