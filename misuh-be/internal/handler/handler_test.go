package handler_test

import (
	"bytes"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/rizkifatra/misuh-be/internal/domain"
	"github.com/rizkifatra/misuh-be/internal/handler"
	"github.com/rizkifatra/misuh-be/internal/middleware"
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

func TestMyInteractionListsAreScopedToAuthenticatedUser(t *testing.T) {
	h := handler.NewHandler(repository.NewMemoryRepository())
	mux := http.NewServeMux()
	mux.HandleFunc("POST /api/posts/{id}/interact", h.Interact)
	mux.HandleFunc("POST /api/posts/{id}/share", h.RecordShare)
	mux.HandleFunc("GET /api/my/laughed", h.GetMyLaughed)
	mux.HandleFunc("GET /api/my/shared", h.GetMyShared)
	mux.HandleFunc("GET /api/my/saved", h.GetMySaved)
	api := middleware.Authenticate(mux)

	userID := "11111111-1111-4111-8111-111111111111"
	otherUserID := "22222222-2222-4222-8222-222222222222"
	for _, kind := range []string{"laugh", "save"} {
		req := httptest.NewRequest("POST", "/api/posts/p-1/interact", bytes.NewBufferString(`{"kind":"`+kind+`"}`))
		req.Header.Set("X-User-ID", userID)
		rec := httptest.NewRecorder()
		api.ServeHTTP(rec, req)
		if rec.Code != http.StatusOK {
			t.Fatalf("interact %q: expected status 200, got %d", kind, rec.Code)
		}
	}

	req := httptest.NewRequest("POST", "/api/posts/p-1/share", nil)
	req.Header.Set("X-User-ID", userID)
	rec := httptest.NewRecorder()
	api.ServeHTTP(rec, req)
	if rec.Code != http.StatusOK {
		t.Fatalf("share: expected status 200, got %d", rec.Code)
	}

	for _, test := range []struct {
		kind string
		path string
	}{
		{kind: "laugh", path: "/api/my/laughed"},
		{kind: "share", path: "/api/my/shared"},
		{kind: "save", path: "/api/my/saved"},
	} {
		req = httptest.NewRequest("GET", test.path, nil)
		req.Header.Set("X-User-ID", userID)
		rec = httptest.NewRecorder()
		api.ServeHTTP(rec, req)
		if rec.Code != http.StatusOK {
			t.Fatalf("%s list: expected status 200, got %d", test.kind, rec.Code)
		}
		var own struct {
			Data []domain.Post `json:"data"`
		}
		if err := json.NewDecoder(rec.Body).Decode(&own); err != nil {
			t.Fatalf("%s list: decode response: %v", test.kind, err)
		}
		if len(own.Data) != 1 || own.Data[0].ID != "p-1" {
			t.Fatalf("%s list: expected p-1 for acting user, got %+v", test.kind, own.Data)
		}

		req = httptest.NewRequest("GET", test.path, nil)
		req.Header.Set("X-User-ID", otherUserID)
		rec = httptest.NewRecorder()
		api.ServeHTTP(rec, req)
		var other struct {
			Data []domain.Post `json:"data"`
		}
		if err := json.NewDecoder(rec.Body).Decode(&other); err != nil {
			t.Fatalf("%s list for another user: decode response: %v", test.kind, err)
		}
		if len(other.Data) != 0 {
			t.Fatalf("%s list leaked another user's activity: %+v", test.kind, other.Data)
		}
	}
}
