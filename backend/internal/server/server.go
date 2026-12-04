package server

import (
	"net/http"
	"strings"

	"github.com/gin-gonic/gin"

	"pulsevote/internal/config"
	"pulsevote/internal/database"
	"pulsevote/internal/handlers"
	"pulsevote/internal/middleware"
	"pulsevote/internal/realtime"
	"pulsevote/internal/repositories"
	"pulsevote/internal/services"
)

// New builds the fully wired Gin router, connecting to MongoDB and Redis.
func New(cfg *config.Config) (*gin.Engine, error) {
	db, err := database.ConnectMongo(cfg.MongoURI, cfg.MongoDB)
	if err != nil {
		return nil, err
	}
	rdb, err := database.ConnectRedis(cfg.RedisAddr, cfg.RedisPassword, cfg.RedisTLS)
	if err != nil {
		return nil, err
	}

	userRepo := repositories.NewUserRepository(db)
	pollRepo := repositories.NewPollRepository(db)
	voteRepo := repositories.NewVoteRepository(db)

	hub := realtime.NewHub(rdb)

	authSvc := services.NewAuthService(userRepo, cfg)
	pollSvc := services.NewPollService(pollRepo, voteRepo, hub)
	voteSvc := services.NewVoteService(pollRepo, voteRepo, hub)

	h := handlers.New(authSvc, pollSvc, voteSvc, hub, cfg)

	router := gin.Default()
	router.Use(middleware.CORS(cfg.FrontendOrigins))
	router.Use(middleware.NewRateLimiter(cfg.RateLimitPerMin).Middleware())

	// Handle preflight OPTIONS requests globally
	router.OPTIONS("/*path", func(c *gin.Context) {
		c.AbortWithStatus(http.StatusNoContent)
	})

	api := router.Group("/api")
	{
		api.GET("/health", h.Health)

		auth := api.Group("/auth")
		{
			auth.POST("/register", h.Register)
			auth.POST("/login", h.Login)
			auth.GET("/me", middleware.Auth(cfg.JWTSecret), h.Me)
		}

		// Public poll access, voting and live results.
		api.GET("/polls/:slug", h.GetPublicPoll)
		api.GET("/polls/:slug/results", h.GetResults)
		api.POST("/polls/:slug/vote", h.CastVote)
		api.GET("/polls/:slug/stream", h.StreamResults)

		// Protected creator routes (mounted under /me to avoid wildcard conflicts).
		secured := api.Group("/me/polls", middleware.Auth(cfg.JWTSecret))
		{
			secured.POST("", h.CreatePoll)
			secured.GET("", h.ListPolls)
			secured.PATCH("/:id/close", h.ClosePoll)
			secured.DELETE("/:id", h.DeletePoll)
			secured.GET("/:id/export", h.ExportPoll)
			secured.GET("/:id/timeline", h.GetTimeline)
		}
	}

	router.NoRoute(func(c *gin.Context) {
		if strings.HasPrefix(c.Request.URL.Path, "/api") {
			c.JSON(http.StatusNotFound, gin.H{"success": false, "error": "not found"})
			return
		}
		c.File("./frontend/dist/index.html")
	})

	return router, nil
}
