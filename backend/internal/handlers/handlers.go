package handlers

import (
	"pulsevote/internal/config"
	"pulsevote/internal/realtime"
	"pulsevote/internal/services"
)

// Handlers bundles the service dependencies used by HTTP handlers.
type Handlers struct {
	Auth *services.AuthService
	Poll *services.PollService
	Vote *services.VoteService
	Hub  *realtime.Hub
	Cfg  *config.Config
}

// New builds the Handlers aggregate.
func New(auth *services.AuthService, poll *services.PollService, vote *services.VoteService, hub *realtime.Hub, cfg *config.Config) *Handlers {
	return &Handlers{Auth: auth, Poll: poll, Vote: vote, Hub: hub, Cfg: cfg}
}
