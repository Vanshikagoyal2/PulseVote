package handlers

import (
	"net/http"

	"github.com/gin-gonic/gin"

	"pulsevote/internal/services"
	"pulsevote/internal/utils"
)

type voteRequest struct {
	OptionID string `json:"optionId"`
}

// CastVote handles POST /api/polls/:slug/vote (public).
func (h *Handlers) CastVote(c *gin.Context) {
	voterID := c.GetHeader("X-Voter-Id")
	if voterID == "" {
		utils.Fail(c, http.StatusBadRequest, services.ErrNoVoterID.Error())
		return
	}
	var req voteRequest
	if err := c.ShouldBindJSON(&req); err != nil || req.OptionID == "" {
		utils.Fail(c, http.StatusBadRequest, "invalid request body")
		return
	}
	snap, err := h.Vote.Cast(c.Request.Context(), c.Param("slug"), voterID, req.OptionID)
	if err != nil {
		status := http.StatusInternalServerError
		switch err {
		case services.ErrPollNotFound:
			status = http.StatusNotFound
		case services.ErrPollClosed:
			status = http.StatusGone
		case services.ErrInvalidOption:
			status = http.StatusBadRequest
		case services.ErrDuplicateVote:
			status = http.StatusConflict
		case services.ErrNoVoterID:
			status = http.StatusBadRequest
		}
		utils.Fail(c, status, err.Error())
		return
	}
	// The voter who just voted is always allowed to see results for "after_vote".
	utils.OK(c, snap)
}
