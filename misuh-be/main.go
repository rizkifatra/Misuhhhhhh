package main

import (
	"context"
	"fmt"
	"log"
	"net/http"
	"os"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/joho/godotenv"
	"github.com/rizkifatra/misuh-be/internal/handler"
	"github.com/rizkifatra/misuh-be/internal/middleware"
	"github.com/rizkifatra/misuh-be/internal/repository"
	"github.com/rizkifatra/misuh-be/pkg/response"
)

func main() {
	_ = godotenv.Load()

	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}

	var repo repository.Repository

	dbURL := os.Getenv("DATABASE_URL")
	if dbURL != "" {
		ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
		defer cancel()

		config, err := pgxpool.ParseConfig(dbURL)
		if err != nil {
			log.Printf("Failed to parse DB config: %v. Falling back to memory repo.", err)
			repo = repository.NewMemoryRepository()
		} else {
			// Supabase transaction pooler (port 6543) does not support prepared statements
			config.ConnConfig.DefaultQueryExecMode = pgx.QueryExecModeSimpleProtocol

			pool, err := pgxpool.NewWithConfig(ctx, config)
			if err != nil {
				log.Printf("Failed to connect to Postgres pool: %v. Falling back to memory repo.", err)
				repo = repository.NewMemoryRepository()
			} else if err := pool.Ping(ctx); err != nil {
				log.Printf("Postgres ping failed: %v. Falling back to memory repo.", err)
				repo = repository.NewMemoryRepository()
			} else {
				log.Println("Connected to Supabase PostgreSQL!")
				pgRepo := repository.NewPostgresRepository(pool)
				// Ensure fallback dev profile exists
				if err := pgRepo.EnsureDevUser(context.Background(), "00000000-0000-0000-0000-000000000001", "anon_kucing"); err != nil {
					log.Printf("EnsureDevUser warning: %v", err)
				}
				repo = pgRepo
			}
		}
	} else {
		log.Println("ℹNo DATABASE_URL set. Running with memory repository.")
		repo = repository.NewMemoryRepository()
	}

	h := handler.NewHandler(repo)

	mux := http.NewServeMux()

	// Health check
	mux.HandleFunc("GET /health", func(w http.ResponseWriter, r *http.Request) {
		response.JSON(w, http.StatusOK, map[string]string{
			"status": "healthy",
			"time":   time.Now().UTC().Format(time.RFC3339),
		})
	})

	// API routes: Posts & Feeds
	mux.HandleFunc("GET /api/posts", h.GetPosts)
	mux.HandleFunc("GET /api/posts/trending", h.GetTrendingPosts)
	mux.HandleFunc("GET /api/search", h.SearchPosts)
	mux.HandleFunc("GET /api/posts/{id}", h.GetPostByID)
	mux.HandleFunc("POST /api/posts", h.CreatePost)
	mux.HandleFunc("DELETE /api/posts/{id}", h.DeletePost)
	mux.HandleFunc("PATCH /api/posts/{id}/hide", h.SetPostHidden)

	// API routes: Interactions
	mux.HandleFunc("POST /api/posts/{id}/laugh", h.ToggleLaugh)
	mux.HandleFunc("POST /api/posts/{id}/save", h.ToggleSave)
	mux.HandleFunc("POST /api/posts/{id}/share", h.RecordShare)
	mux.HandleFunc("POST /api/posts/{id}/interact", h.Interact)
	mux.HandleFunc("GET /api/posts/{id}/interactions", h.GetInteractionUsers)

	// API routes: Moderation & Feed Filter
	mux.HandleFunc("POST /api/posts/{id}/not-interested", h.MarkNotInterested)
	mux.HandleFunc("DELETE /api/posts/{id}/not-interested", h.UndoNotInterested)
	mux.HandleFunc("POST /api/posts/{id}/report", h.ReportPost)

	// API routes: Drafts
	mux.HandleFunc("GET /api/drafts", h.GetDrafts)
	mux.HandleFunc("POST /api/drafts", h.SaveDraft)
	mux.HandleFunc("DELETE /api/drafts/{id}", h.DeleteDraft)

	// API routes: Personal lists ("Yours", "Laughed", "Saved", "Shared")
	mux.HandleFunc("GET /api/my/posts", h.GetMyPosts)
	mux.HandleFunc("GET /api/my/laughed", h.GetMyLaughed)
	mux.HandleFunc("GET /api/my/saved", h.GetMySaved)
	mux.HandleFunc("GET /api/my/shared", h.GetMyShared)

	// API routes: Search history & user directory
	mux.HandleFunc("GET /api/search/history", h.GetSearchHistory)
	mux.HandleFunc("POST /api/search/history", h.SaveSearchHistory)
	mux.HandleFunc("DELETE /api/search/history", h.ClearSearchHistory)
	mux.HandleFunc("GET /api/search/users", h.SearchUsers)

	// User routes
	mux.HandleFunc("GET /api/users/me", h.GetMe)
	mux.HandleFunc("PATCH /api/users/me", h.UpdateProfile)
	mux.HandleFunc("POST /api/auth/dev-login", h.DevLogin)

	// Apply Middlewares: CORS + Authenticate + Logger
	handlerWithMiddleware := middleware.CORS(middleware.Authenticate(middleware.Logger(mux)))

	server := &http.Server{
		Addr:         fmt.Sprintf(":%s", port),
		Handler:      handlerWithMiddleware,
		ReadTimeout:  10 * time.Second,
		WriteTimeout: 10 * time.Second,
	}

	log.Printf("MISUH! API running at http://localhost:%s", port)
	log.Printf("Health check: http://localhost:%s/health", port)
	if err := server.ListenAndServe(); err != nil && err != http.ErrServerClosed {
		log.Fatalf("Server failed: %v", err)
	}
}
