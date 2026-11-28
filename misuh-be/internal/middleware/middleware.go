package middleware

import (
	"context"
	"log"
	"net/http"
	"os"
	"strings"
	"time"
)

type contextKey string

const (
	UserIDKey    contextKey = "userId"
	DevDefaultID            = "00000000-0000-0000-0000-000000000001"
)

// GetUserID retrieves authenticated user id from context, or default fallback.
func GetUserID(ctx context.Context) string {
	if val, ok := ctx.Value(UserIDKey).(string); ok && val != "" {
		return val
	}
	return DevDefaultID
}

// Authenticate extracts user ID from Authorization header Bearer token or dev-user header.
// Supports: "Authorization: Bearer <uid>" or "X-User-ID: <uid>"
func Authenticate(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		userID := ""

		if header := r.Header.Get("X-User-ID"); header != "" {
			userID = strings.TrimSpace(header)
		} else if auth := r.Header.Get("Authorization"); strings.HasPrefix(auth, "Bearer ") {
			token := strings.TrimSpace(strings.TrimPrefix(auth, "Bearer "))
			if token != "" {
				userID = token
			}
		}

		if userID == "" {
			userID = DevDefaultID
		}

		ctx := context.WithValue(r.Context(), UserIDKey, userID)
		next.ServeHTTP(w, r.WithContext(ctx))
	})
}

// Logger logs each incoming HTTP request with method, path, and duration.
func Logger(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		start := time.Now()
		next.ServeHTTP(w, r)
		log.Printf("%s %s %s", r.Method, r.URL.Path, time.Since(start))
	})
}

// CORS permits requests only from allowed origins.
func CORS(next http.Handler) http.Handler {
	allowed := os.Getenv("ALLOWED_ORIGINS")
	originMap := make(map[string]bool)
	if allowed != "" {
		for _, o := range strings.Split(allowed, ",") {
			originMap[strings.TrimSpace(o)] = true
		}
	} else {
		originMap["http://localhost:3000"] = true
		originMap["http://127.0.0.1:3000"] = true
	}

	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		origin := r.Header.Get("Origin")
		if originMap[origin] {
			w.Header().Set("Access-Control-Allow-Origin", origin)
			w.Header().Set("Vary", "Origin")
		} else if origin == "" {
			// Non-browser request or same-origin
		}

		w.Header().Set("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS")
		w.Header().Set("Access-Control-Allow-Headers", "Content-Type, Authorization, X-User-ID")
		w.Header().Set("Access-Control-Allow-Credentials", "true")

		if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusNoContent)
			return
		}

		next.ServeHTTP(w, r)
	})
}
