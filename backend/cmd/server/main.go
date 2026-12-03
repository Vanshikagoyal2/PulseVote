package main

import (
	"log"

	"pulsevote/internal/config"
	"pulsevote/internal/server"
)

func main() {
	cfg := config.Load()

	router, err := server.New(cfg)
	if err != nil {
		log.Fatalf("startup failed: %v", err)
	}

	addr := ":" + cfg.Port
	log.Printf("PulseVote backend listening on %s", addr)
	if err := router.Run(addr); err != nil {
		log.Fatalf("server failed: %v", err)
	}
}
