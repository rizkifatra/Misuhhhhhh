package handler

import (
	"encoding/json"
	"errors"
	"fmt"
	"log"
	"net/http"
	"strconv"
	"strings"
	"time"
	"unicode/utf8"

	"github.com/rizkifatra/misuh-be/internal/domain"
	"github.com/rizkifatra/misuh-be/internal/middleware"
	"github.com/rizkifatra/misuh-be/internal/repository"
	"github.com/rizkifatra/misuh-be/pkg/response"
)

type Handler struct {
	repo repository.Repository
}

func NewHandler(repo repository.Repository) *Handler {
	return &Handler{repo: repo}
}

// DevLogin creates the local development user used by the frontend sign-in flow.
func (h *Handler) DevLogin(w http.ResponseWriter, r *http.Request) {
	const userID = middleware.DevDefaultID
	user := &domain.User{ID: userID, Username: "anon_banana"}
	if err := h.repo.SaveUser(user); err != nil {
		response.Error(w, http.StatusInternalServerError, "Failed to create development user")
		return
	}
	response.JSON(w, http.StatusOK, user)
}

// GetPosts returns published posts for the feed.
func (h *Handler) GetPosts(w http.ResponseWriter, r *http.Request) {
	posts, err := h.repo.GetAllPosts()
	if err != nil {
		response.Error(w, http.StatusInternalServerError, "Failed to load posts")
		return
	}
	response.JSON(w, http.StatusOK, posts)
}

// GetTrendingPosts returns top scoring posts.
func (h *Handler) GetTrendingPosts(w http.ResponseWriter, r *http.Request) {
	limitStr := r.URL.Query().Get("limit")
	limit := 20
	if limitStr != "" {
		if val, err := strconv.Atoi(limitStr); err == nil && val > 0 {
			limit = val
		}
	}

	posts, err := h.repo.GetTrendingPosts(limit)
	if err != nil {
		response.Error(w, http.StatusInternalServerError, "Failed to load trending posts")
		return
	}
	response.JSON(w, http.StatusOK, posts)
}

// SearchPosts handles full-text search across posts.
func (h *Handler) SearchPosts(w http.ResponseWriter, r *http.Request) {
	q := strings.TrimSpace(r.URL.Query().Get("q"))
	if q == "" {
		response.JSON(w, http.StatusOK, []domain.Post{})
		return
	}

	posts, err := h.repo.SearchPosts(q)
	if err != nil {
		response.Error(w, http.StatusInternalServerError, "Search failed")
		return
	}
	response.JSON(w, http.StatusOK, posts)
}

// GetPostByID returns a single post by id.
func (h *Handler) GetPostByID(w http.ResponseWriter, r *http.Request) {
	id := r.PathValue("id")
	if id == "" {
		response.Error(w, http.StatusBadRequest, "Missing post id")
		return
	}

	post, err := h.repo.GetPostByID(id)
	if err != nil {
		response.Error(w, http.StatusNotFound, "Post not found")
		return
	}

	response.JSON(w, http.StatusOK, post)
}

type CreatePostInput struct {
	Body string `json:"body"`
}

// CreatePost handles posting a new anonymous misuh.
func (h *Handler) CreatePost(w http.ResponseWriter, r *http.Request) {
	var input CreatePostInput
	if err := json.NewDecoder(r.Body).Decode(&input); err != nil {
		response.Error(w, http.StatusBadRequest, "Invalid JSON payload")
		return
	}

	if strings.TrimSpace(input.Body) == "" {
		response.Error(w, http.StatusBadRequest, "Post cannot be empty")
		return
	}
	if utf8.RuneCountInString(input.Body) > 500 {
		response.Error(w, http.StatusBadRequest, "Post exceeds 500 characters limit")
		return
	}

	userID := middleware.GetUserID(r.Context())
	post := domain.Post{
		ID:        fmt.Sprintf("p-%d", time.Now().UnixNano()),
		AuthorID:  userID,
		Body:      input.Body,
		Status:    domain.StatusPublished,
		CreatedAt: time.Now().UnixMilli(),
		UpdatedAt: time.Now().UnixMilli(),
	}

	if err := h.repo.CreatePost(&post); err != nil {
		log.Printf("CreatePost error: %v", err)
		response.Error(w, http.StatusInternalServerError, "Failed to save post")
		return
	}

	response.JSON(w, http.StatusCreated, post)
}

type InteractInput struct {
	Kind domain.InteractionKind `json:"kind"`
}

// ToggleLaugh toggles laugh reaction on a post.
func (h *Handler) ToggleLaugh(w http.ResponseWriter, r *http.Request) {
	id := r.PathValue("id")
	if id == "" {
		response.Error(w, http.StatusBadRequest, "Missing post id")
		return
	}

	userID := middleware.GetUserID(r.Context())
	result, err := h.repo.ToggleInteraction(id, userID, domain.InteractionLaugh)
	if err != nil {
		if errors.Is(err, repository.ErrNotFound) {
			response.Error(w, http.StatusNotFound, "Post not found")
			return
		}
		response.Error(w, http.StatusInternalServerError, "Failed to toggle laugh")
		return
	}

	response.JSON(w, http.StatusOK, result)
}

// ToggleSave toggles bookmark/save on a post.
func (h *Handler) ToggleSave(w http.ResponseWriter, r *http.Request) {
	id := r.PathValue("id")
	if id == "" {
		response.Error(w, http.StatusBadRequest, "Missing post id")
		return
	}

	userID := middleware.GetUserID(r.Context())
	result, err := h.repo.ToggleInteraction(id, userID, domain.InteractionSave)
	if err != nil {
		if errors.Is(err, repository.ErrNotFound) {
			response.Error(w, http.StatusNotFound, "Post not found")
			return
		}
		response.Error(w, http.StatusInternalServerError, "Failed to toggle save")
		return
	}

	response.JSON(w, http.StatusOK, result)
}

// RecordShare tracks share interaction and increments share counter.
func (h *Handler) RecordShare(w http.ResponseWriter, r *http.Request) {
	id := r.PathValue("id")
	if id == "" {
		response.Error(w, http.StatusBadRequest, "Missing post id")
		return
	}

	userID := middleware.GetUserID(r.Context())
	count, err := h.repo.RecordShare(id, userID)
	if err != nil {
		if errors.Is(err, repository.ErrNotFound) {
			response.Error(w, http.StatusNotFound, "Post not found")
			return
		}
		response.Error(w, http.StatusInternalServerError, "Failed to record share")
		return
	}

	response.JSON(w, http.StatusOK, map[string]int{"shares": count})
}

// GetInteractionUsers returns users who interacted with a post.
func (h *Handler) GetInteractionUsers(w http.ResponseWriter, r *http.Request) {
	id := r.PathValue("id")
	kind := domain.InteractionKind(r.URL.Query().Get("kind"))
	if kind != domain.InteractionLaugh && kind != domain.InteractionSave && kind != domain.InteractionShare {
		kind = domain.InteractionLaugh
	}

	users, err := h.repo.GetInteractionUsers(id, kind)
	if err != nil {
		response.Error(w, http.StatusInternalServerError, "Failed to get interaction users")
		return
	}
	response.JSON(w, http.StatusOK, users)
}

// DeletePost marks post deleted. Caller must be author.
func (h *Handler) DeletePost(w http.ResponseWriter, r *http.Request) {
	id := r.PathValue("id")
	userID := middleware.GetUserID(r.Context())
	if err := h.repo.DeletePost(id, userID); err != nil {
		if errors.Is(err, repository.ErrNotFound) {
			response.Error(w, http.StatusNotFound, "Post not found")
			return
		}
		if errors.Is(err, repository.ErrForbidden) {
			response.Error(w, http.StatusForbidden, "Cannot delete another user's post")
			return
		}
		response.Error(w, http.StatusInternalServerError, "Failed to delete post")
		return
	}
	response.JSON(w, http.StatusOK, map[string]bool{"deleted": true})
}

// GetDrafts returns user's saved drafts.
func (h *Handler) GetDrafts(w http.ResponseWriter, r *http.Request) {
	userID := middleware.GetUserID(r.Context())
	drafts, err := h.repo.GetDrafts(userID)
	if err != nil {
		response.Error(w, http.StatusInternalServerError, "Failed to get drafts")
		return
	}
	response.JSON(w, http.StatusOK, drafts)
}

type SaveDraftInput struct {
	ID   string `json:"id"`
	Body string `json:"body"`
}

// SaveDraft creates or updates a draft.
func (h *Handler) SaveDraft(w http.ResponseWriter, r *http.Request) {
	var input SaveDraftInput
	if err := json.NewDecoder(r.Body).Decode(&input); err != nil {
		response.Error(w, http.StatusBadRequest, "Invalid JSON payload")
		return
	}

	userID := middleware.GetUserID(r.Context())
	draft := &domain.Draft{
		ID:       input.ID,
		AuthorID: userID,
		Body:     input.Body,
	}

	if err := h.repo.SaveDraft(draft); err != nil {
		response.Error(w, http.StatusInternalServerError, "Failed to save draft")
		return
	}

	response.JSON(w, http.StatusOK, draft)
}

// DeleteDraft removes a draft by ID.
func (h *Handler) DeleteDraft(w http.ResponseWriter, r *http.Request) {
	id := r.PathValue("id")
	userID := middleware.GetUserID(r.Context())
	if err := h.repo.DeleteDraft(id, userID); err != nil {
		if errors.Is(err, repository.ErrNotFound) {
			response.Error(w, http.StatusNotFound, "Draft not found")
			return
		}
		response.Error(w, http.StatusInternalServerError, "Failed to delete draft")
		return
	}
	response.JSON(w, http.StatusOK, map[string]bool{"deleted": true})
}

// Interact handles laughs, shares, and saves.
func (h *Handler) Interact(w http.ResponseWriter, r *http.Request) {
	id := r.PathValue("id")
	if id == "" {
		response.Error(w, http.StatusBadRequest, "Missing post id")
		return
	}

	var input InteractInput
	if err := json.NewDecoder(r.Body).Decode(&input); err != nil {
		response.Error(w, http.StatusBadRequest, "Invalid JSON payload")
		return
	}

	if input.Kind != domain.InteractionLaugh &&
		input.Kind != domain.InteractionShare &&
		input.Kind != domain.InteractionSave {
		response.Error(w, http.StatusBadRequest, "Invalid interaction kind")
		return
	}

	userID := middleware.GetUserID(r.Context())
	if input.Kind == domain.InteractionShare {
		shares, err := h.repo.RecordShare(id, userID)
		if err != nil {
			response.Error(w, http.StatusInternalServerError, "Failed to record share")
			return
		}
		response.JSON(w, http.StatusOK, map[string]any{"shares": shares})
		return
	}

	result, err := h.repo.ToggleInteraction(id, userID, input.Kind)
	if err != nil {
		response.Error(w, http.StatusInternalServerError, "Failed to record interaction")
		return
	}

	response.JSON(w, http.StatusOK, result)
}

// GetMe returns current session user.
func (h *Handler) GetMe(w http.ResponseWriter, r *http.Request) {
	userID := middleware.GetUserID(r.Context())
	user, err := h.repo.GetUser(userID)
	if err != nil {
		response.Error(w, http.StatusNotFound, "User not found")
		return
	}
	response.JSON(w, http.StatusOK, user)
}

// UpdateProfile updates username.
func (h *Handler) UpdateProfile(w http.ResponseWriter, r *http.Request) {
	var input struct {
		Username string `json:"username"`
	}
	if err := json.NewDecoder(r.Body).Decode(&input); err != nil {
		response.Error(w, http.StatusBadRequest, "Invalid JSON body")
		return
	}
	uname := strings.TrimSpace(input.Username)
	if uname == "" {
		response.Error(w, http.StatusBadRequest, "Username cannot be empty")
		return
	}

	userID := middleware.GetUserID(r.Context())
	if err := h.repo.UpdateUsername(userID, uname); err != nil {
		response.Error(w, http.StatusInternalServerError, "Failed to update profile")
		return
	}
	response.JSON(w, http.StatusOK, map[string]string{"username": uname})
}

// GetMyPosts returns posts created by current user ("Yours" tab).
func (h *Handler) GetMyPosts(w http.ResponseWriter, r *http.Request) {
	userID := middleware.GetUserID(r.Context())
	posts, err := h.repo.GetMyPosts(userID)
	if err != nil {
		response.Error(w, http.StatusInternalServerError, "Failed to fetch user posts")
		return
	}
	response.JSON(w, http.StatusOK, posts)
}

// GetMyLaughed returns posts current user reacted laugh to.
func (h *Handler) GetMyLaughed(w http.ResponseWriter, r *http.Request) {
	userID := middleware.GetUserID(r.Context())
	posts, err := h.repo.GetMyInteractions(userID, domain.InteractionLaugh)
	if err != nil {
		response.Error(w, http.StatusInternalServerError, "Failed to fetch laughed posts")
		return
	}
	response.JSON(w, http.StatusOK, posts)
}

// GetMySaved returns posts saved by current user.
func (h *Handler) GetMySaved(w http.ResponseWriter, r *http.Request) {
	userID := middleware.GetUserID(r.Context())
	posts, err := h.repo.GetMyInteractions(userID, domain.InteractionSave)
	if err != nil {
		response.Error(w, http.StatusInternalServerError, "Failed to fetch saved posts")
		return
	}
	response.JSON(w, http.StatusOK, posts)
}

// GetMyShared returns posts shared by current user.
func (h *Handler) GetMyShared(w http.ResponseWriter, r *http.Request) {
	userID := middleware.GetUserID(r.Context())
	posts, err := h.repo.GetMyInteractions(userID, domain.InteractionShare)
	if err != nil {
		response.Error(w, http.StatusInternalServerError, "Failed to fetch shared posts")
		return
	}
	response.JSON(w, http.StatusOK, posts)
}

// MarkNotInterested marks a post so it won't appear in feed.
func (h *Handler) MarkNotInterested(w http.ResponseWriter, r *http.Request) {
	id := r.PathValue("id")
	userID := middleware.GetUserID(r.Context())
	if err := h.repo.MarkNotInterested(userID, id); err != nil {
		response.Error(w, http.StatusInternalServerError, "Failed to mark not interested")
		return
	}
	response.JSON(w, http.StatusOK, map[string]bool{"hidden": true})
}

// UndoNotInterested removes post from not-interested filter.
func (h *Handler) UndoNotInterested(w http.ResponseWriter, r *http.Request) {
	id := r.PathValue("id")
	userID := middleware.GetUserID(r.Context())
	if err := h.repo.UndoNotInterested(userID, id); err != nil {
		response.Error(w, http.StatusInternalServerError, "Failed to undo not interested")
		return
	}
	response.JSON(w, http.StatusOK, map[string]bool{"hidden": false})
}

// ReportPost submits report on a post.
func (h *Handler) ReportPost(w http.ResponseWriter, r *http.Request) {
	id := r.PathValue("id")
	var input struct {
		Reason  domain.ReportReason `json:"reason"`
		Context string              `json:"context"`
	}
	if err := json.NewDecoder(r.Body).Decode(&input); err != nil {
		response.Error(w, http.StatusBadRequest, "Invalid JSON payload")
		return
	}

	userID := middleware.GetUserID(r.Context())
	report := &domain.Report{
		PostID:     id,
		ReporterID: userID,
		Reason:     input.Reason,
		Context:    input.Context,
	}

	if err := h.repo.ReportPost(report); err != nil {
		response.Error(w, http.StatusInternalServerError, "Failed to report post")
		return
	}

	response.JSON(w, http.StatusOK, report)
}

// GetSearchHistory returns past search queries for current user.
func (h *Handler) GetSearchHistory(w http.ResponseWriter, r *http.Request) {
	userID := middleware.GetUserID(r.Context())
	history, err := h.repo.GetSearchHistory(userID)
	if err != nil {
		response.Error(w, http.StatusInternalServerError, "Failed to get search history")
		return
	}
	response.JSON(w, http.StatusOK, history)
}

// SaveSearchHistory records a search query.
func (h *Handler) SaveSearchHistory(w http.ResponseWriter, r *http.Request) {
	var input struct {
		Query string `json:"query"`
	}
	if err := json.NewDecoder(r.Body).Decode(&input); err != nil {
		response.Error(w, http.StatusBadRequest, "Invalid JSON payload")
		return
	}
	userID := middleware.GetUserID(r.Context())
	q := strings.TrimSpace(input.Query)
	if q != "" {
		_ = h.repo.SaveSearchHistory(userID, q)
	}
	response.JSON(w, http.StatusOK, map[string]bool{"saved": true})
}

// ClearSearchHistory wipes recent search queries.
func (h *Handler) ClearSearchHistory(w http.ResponseWriter, r *http.Request) {
	userID := middleware.GetUserID(r.Context())
	_ = h.repo.ClearSearchHistory(userID)
	response.JSON(w, http.StatusOK, map[string]bool{"cleared": true})
}

// SearchUsers searches profiles by username.
func (h *Handler) SearchUsers(w http.ResponseWriter, r *http.Request) {
	q := strings.TrimSpace(r.URL.Query().Get("q"))
	if q == "" {
		response.JSON(w, http.StatusOK, []domain.User{})
		return
	}
	users, err := h.repo.SearchUsers(q)
	if err != nil {
		response.Error(w, http.StatusInternalServerError, "Failed to search users")
		return
	}
	if users == nil {
		users = []domain.User{}
	}
	response.JSON(w, http.StatusOK, users)
}

// HidePost allows owner to hide/unhide post.
func (h *Handler) SetPostHidden(w http.ResponseWriter, r *http.Request) {
	id := r.PathValue("id")
	var input struct {
		Hidden bool `json:"hidden"`
	}
	if err := json.NewDecoder(r.Body).Decode(&input); err != nil {
		response.Error(w, http.StatusBadRequest, "Invalid JSON payload")
		return
	}

	status := domain.StatusPublished
	if input.Hidden {
		status = domain.StatusHiddenByOwner
	}

	userID := middleware.GetUserID(r.Context())
	if err := h.repo.UpdatePostStatus(id, userID, status); err != nil {
		if errors.Is(err, repository.ErrNotFound) {
			response.Error(w, http.StatusNotFound, "Post not found")
			return
		}
		if errors.Is(err, repository.ErrForbidden) {
			response.Error(w, http.StatusForbidden, "Cannot modify another user's post")
			return
		}
		response.Error(w, http.StatusInternalServerError, "Failed to update post status")
		return
	}

	response.JSON(w, http.StatusOK, map[string]any{"id": id, "status": status})
}
