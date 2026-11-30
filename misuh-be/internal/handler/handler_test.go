package handler_test

import (
	"bytes"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/rizkifatra/misuh-be/internal/domain"
	"github.com/rizkifatra/misuh-be/internal/handler"
	"github.com/rizkifatra/misuh-be/internal/repository"
)

func TestInteractionsAndDrafts(t *testing.T) {
	repo := repository.NewMemoryRepository()
	h := handler.NewHandler(repo)

	mux := http.NewServeMux()
	mux.HandleFunc("POST /api/posts/{id}/laugh", h.ToggleLaugh)
	mux.HandleFunc("POST /api/posts/{id}/save", h.ToggleSave)
	mux.HandleFunc("POST /api/posts/{id}/share", h.RecordShare)
	mux.HandleFunc("GET /api/drafts", h.GetDrafts)
	mux.HandleFunc("POST /api/drafts", h.SaveDraft)
	mux.HandleFunc("DELETE /api/drafts/{id}", h.DeleteDraft)

	// Toggle laugh on seeded post 'p-1'
	req := httptest.NewRequest("POST", "/api/posts/p-1/laugh", nil)
	rec := httptest.NewRecorder()
	mux.ServeHTTP(rec, req)

	if rec.Code != http.StatusOK {
		t.Fatalf("expected status 200, got %d", rec.Code)
	}

	// Save draft
	draftBody := bytes.NewBufferString(`{"id":"draft-1","body":"Test draft content"}`)
	req = httptest.NewRequest("POST", "/api/drafts", draftBody)
	rec = httptest.NewRecorder()
	mux.ServeHTTP(rec, req)

	if rec.Code != http.StatusOK {
		t.Fatalf("expected status 200, got %d", rec.Code)
	}

	// Fetch drafts
	req = httptest.NewRequest("GET", "/api/drafts", nil)
	rec = httptest.NewRecorder()
	mux.ServeHTTP(rec, req)

	if rec.Code != http.StatusOK {
		t.Fatalf("expected status 200, got %d", rec.Code)
	}

	var res struct {
		Success bool           `json:"success"`
		Data    []domain.Draft `json:"data"`
	}
	if err := json.NewDecoder(rec.Body).Decode(&res); err != nil {
		t.Fatalf("failed decoding draft response: %v", err)
	}
	if len(res.Data) != 1 || res.Data[0].Body != "Test draft content" {
		t.Fatalf("unexpected draft data: %+v", res.Data)
	}

	// Test My Posts route
	mux.HandleFunc("GET /api/my/posts", h.GetMyPosts)
	req = httptest.NewRequest("GET", "/api/my/posts", nil)
	rec = httptest.NewRecorder()
	mux.ServeHTTP(rec, req)

	if rec.Code != http.StatusOK {
		t.Fatalf("expected status 200, got %d", rec.Code)
	}

	// Test Report route
	mux.HandleFunc("POST /api/posts/{id}/report", h.ReportPost)
	repBody := bytes.NewBufferString(`{"reason":"spam","context":"harassment test"}`)
	req = httptest.NewRequest("POST", "/api/posts/p-1/report", repBody)
	rec = httptest.NewRecorder()
	mux.ServeHTTP(rec, req)

	if rec.Code != http.StatusOK {
		t.Fatalf("expected status 200, got %d", rec.Code)
	}
}

func TestSearchUsersReturnsEmptyArrayWhenNoMatches(t *testing.T) {
	h := handler.NewHandler(repository.NewMemoryRepository())
	mux := http.NewServeMux()
	mux.HandleFunc("GET /api/search/users", h.SearchUsers)

	req := httptest.NewRequest("GET", "/api/search/users?q=no-such-user", nil)
	rec := httptest.NewRecorder()
	mux.ServeHTTP(rec, req)

	if rec.Code != http.StatusOK {
		t.Fatalf("expected status 200, got %d", rec.Code)
	}

	var res struct {
		Data []domain.User `json:"data"`
	}
	if err := json.NewDecoder(rec.Body).Decode(&res); err != nil {
		t.Fatalf("failed decoding user search response: %v", err)
	}
	if res.Data == nil {
		t.Fatal("expected an empty user array, got null")
	}
	if len(res.Data) != 0 {
		t.Fatalf("expected no users, got %+v", res.Data)
	}
}
