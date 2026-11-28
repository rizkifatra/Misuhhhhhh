package repository

import (
	"errors"
	"fmt"
	"strings"
	"sync"
	"time"

	"github.com/rizkifatra/misuh-be/internal/domain"
)

var (
	ErrNotFound  = errors.New("not found")
	ErrForbidden = errors.New("forbidden")
)

// Repository manages persistence for users, posts, and interactions.
type Repository interface {
	GetAllPosts() ([]domain.Post, error)
	GetTrendingPosts(limit int) ([]domain.Post, error)
	SearchPosts(query string) ([]domain.Post, error)
	GetPostByID(id string) (*domain.Post, error)
	CreatePost(post *domain.Post) error
	UpdatePostStatus(postID, authorID string, status domain.PostStatus) error
	DeletePost(postID, authorID string) error

	ToggleInteraction(postID, userID string, kind domain.InteractionKind) (*domain.InteractionResult, error)
	RecordShare(postID, userID string) (int, error)
	GetInteractionUsers(postID string, kind domain.InteractionKind) ([]domain.User, error)

	GetDrafts(userID string) ([]domain.Draft, error)
	SaveDraft(draft *domain.Draft) error
	DeleteDraft(draftID, userID string) error

	// User content lists
	GetMyPosts(userID string) ([]domain.Post, error)
	GetMyInteractions(userID string, kind domain.InteractionKind) ([]domain.Post, error)

	// Moderation & Personalization
	MarkNotInterested(userID, postID string) error
	UndoNotInterested(userID, postID string) error
	ReportPost(report *domain.Report) error

	// Search history & users
	GetSearchHistory(userID string) ([]string, error)
	SaveSearchHistory(userID, query string) error
	ClearSearchHistory(userID string) error
	SearchUsers(query string) ([]domain.User, error)

	GetUser(id string) (*domain.User, error)
	SaveUser(user *domain.User) error
	UpdateUsername(userID, newUsername string) error
}

type MemoryRepository struct {
	mu            sync.RWMutex
	posts         map[string]domain.Post
	users         map[string]domain.User
	drafts        map[string]domain.Draft
	interactions  []domain.Interaction
	notInterested map[string]map[string]bool // userID -> set of postIDs
	reports       []domain.Report
	searchHistory map[string][]string // userID -> queries
}

func NewMemoryRepository() *MemoryRepository {
	repo := &MemoryRepository{
		posts:         make(map[string]domain.Post),
		users:         make(map[string]domain.User),
		drafts:        make(map[string]domain.Draft),
		notInterested: make(map[string]map[string]bool),
		searchHistory: make(map[string][]string),
	}

	// Initial seed mock data for development
	repo.users["u-me"] = domain.User{
		ID:        "u-me",
		Username:  "anon_banana",
		CreatedAt: time.Now().Add(-24 * time.Hour),
		UpdatedAt: time.Now().Add(-24 * time.Hour),
	}

	seedPosts := []domain.Post{
		{
			ID:        "p-1",
			ShortID:   "p-1",
			AuthorID:  "u-me",
			Author:    &domain.User{ID: "u-me", Username: "anon_banana"},
			Body:      "hari senin kenapa selalu datang lebih cepat dari gajian ya",
			Status:    domain.StatusPublished,
			Laughs:    14,
			Shares:    2,
			Saves:     5,
			CreatedAt: time.Now().Add(-2 * time.Hour).UnixMilli(),
			UpdatedAt: time.Now().Add(-2 * time.Hour).UnixMilli(),
		},
		{
			ID:        "p-2",
			ShortID:   "p-2",
			AuthorID:  "u-me",
			Author:    &domain.User{ID: "u-me", Username: "anon_banana"},
			Body:      "pengen liburan sebulan tapi tetep dibayar full, kira kira kerja apa ya",
			Status:    domain.StatusPublished,
			Laughs:    28,
			Shares:    7,
			Saves:     12,
			CreatedAt: time.Now().Add(-5 * time.Hour).UnixMilli(),
			UpdatedAt: time.Now().Add(-5 * time.Hour).UnixMilli(),
		},
	}

	for _, p := range seedPosts {
		repo.posts[p.ID] = p
	}

	return repo
}

func (m *MemoryRepository) GetAllPosts() ([]domain.Post, error) {
	m.mu.RLock()
	defer m.mu.RUnlock()

	var list []domain.Post
	for _, p := range m.posts {
		if p.Status == domain.StatusPublished {
			list = append(list, p)
		}
	}
	return list, nil
}

func (m *MemoryRepository) GetTrendingPosts(limit int) ([]domain.Post, error) {
	m.mu.RLock()
	defer m.mu.RUnlock()

	var list []domain.Post
	for _, p := range m.posts {
		if p.Status == domain.StatusPublished {
			list = append(list, p)
		}
	}
	if limit > 0 && len(list) > limit {
		list = list[:limit]
	}
	return list, nil
}

func (m *MemoryRepository) SearchPosts(q string) ([]domain.Post, error) {
	m.mu.RLock()
	defer m.mu.RUnlock()

	query := strings.ToLower(strings.TrimSpace(q))
	var list []domain.Post
	for _, p := range m.posts {
		if p.Status == domain.StatusPublished {
			if query == "" || strings.Contains(strings.ToLower(p.Body), query) {
				list = append(list, p)
			}
		}
	}
	return list, nil
}

func (m *MemoryRepository) GetPostByID(id string) (*domain.Post, error) {
	m.mu.RLock()
	defer m.mu.RUnlock()

	post, ok := m.posts[id]
	if !ok {
		return nil, ErrNotFound
	}
	return &post, nil
}

func (m *MemoryRepository) CreatePost(post *domain.Post) error {
	m.mu.Lock()
	defer m.mu.Unlock()

	m.posts[post.ID] = *post
	return nil
}

func (m *MemoryRepository) ToggleInteraction(postID, userID string, kind domain.InteractionKind) (*domain.InteractionResult, error) {
	m.mu.Lock()
	defer m.mu.Unlock()

	post, ok := m.posts[postID]
	if !ok {
		return nil, ErrNotFound
	}

	foundIdx := -1
	for i, inter := range m.interactions {
		if inter.PostID == postID && inter.UserID == userID && inter.Kind == kind {
			foundIdx = i
			break
		}
	}

	res := &domain.InteractionResult{}
	if foundIdx >= 0 {
		m.interactions = append(m.interactions[:foundIdx], m.interactions[foundIdx+1:]...)
		res.Active = false
		switch kind {
		case domain.InteractionLaugh:
			if post.Laughs > 0 {
				post.Laughs--
			}
		case domain.InteractionSave:
			if post.Saves > 0 {
				post.Saves--
			}
		}
	} else {
		m.interactions = append(m.interactions, domain.Interaction{
			ID:     fmt.Sprintf("int-%d", time.Now().UnixNano()),
			PostID: postID,
			UserID: userID,
			Kind:   kind,
			At:     time.Now().UnixMilli(),
		})
		res.Active = true
		switch kind {
		case domain.InteractionLaugh:
			post.Laughs++
		case domain.InteractionSave:
			post.Saves++
		}
	}

	m.posts[postID] = post
	res.LaughCount = post.Laughs
	res.SaveCount = post.Saves
	res.ShareCount = post.Shares
	return res, nil
}

func (m *MemoryRepository) RecordShare(postID, userID string) (int, error) {
	m.mu.Lock()
	defer m.mu.Unlock()

	post, ok := m.posts[postID]
	if !ok {
		return 0, ErrNotFound
	}

	post.Shares++
	m.posts[postID] = post

	m.interactions = append(m.interactions, domain.Interaction{
		ID:     fmt.Sprintf("shr-%d", time.Now().UnixNano()),
		PostID: postID,
		UserID: userID,
		Kind:   domain.InteractionShare,
		At:     time.Now().UnixMilli(),
	})

	return post.Shares, nil
}

func (m *MemoryRepository) GetInteractionUsers(postID string, kind domain.InteractionKind) ([]domain.User, error) {
	m.mu.RLock()
	defer m.mu.RUnlock()

	var users []domain.User
	for _, inter := range m.interactions {
		if inter.PostID == postID && inter.Kind == kind {
			if u, ok := m.users[inter.UserID]; ok {
				users = append(users, u)
			}
		}
	}
	return users, nil
}

func (m *MemoryRepository) UpdatePostStatus(postID, authorID string, status domain.PostStatus) error {
	m.mu.Lock()
	defer m.mu.Unlock()

	post, ok := m.posts[postID]
	if !ok {
		return ErrNotFound
	}
	if post.AuthorID != authorID {
		return ErrForbidden
	}
	post.Status = status
	m.posts[postID] = post
	return nil
}

func (m *MemoryRepository) DeletePost(postID, authorID string) error {
	return m.UpdatePostStatus(postID, authorID, domain.StatusDeleted)
}

func (m *MemoryRepository) GetDrafts(userID string) ([]domain.Draft, error) {
	m.mu.RLock()
	defer m.mu.RUnlock()

	var res []domain.Draft
	for _, d := range m.drafts {
		if d.AuthorID == userID {
			res = append(res, d)
		}
	}
	return res, nil
}

func (m *MemoryRepository) SaveDraft(draft *domain.Draft) error {
	m.mu.Lock()
	defer m.mu.Unlock()

	if draft.ID == "" {
		draft.ID = fmt.Sprintf("draft-%d", time.Now().UnixMilli())
	}
	draft.UpdatedAt = time.Now().UnixMilli()
	m.drafts[draft.ID] = *draft
	return nil
}

func (m *MemoryRepository) DeleteDraft(draftID, userID string) error {
	m.mu.Lock()
	defer m.mu.Unlock()

	d, ok := m.drafts[draftID]
	if !ok || d.AuthorID != userID {
		return ErrNotFound
	}
	delete(m.drafts, draftID)
	return nil
}

func (m *MemoryRepository) GetMyPosts(userID string) ([]domain.Post, error) {
	m.mu.RLock()
	defer m.mu.RUnlock()

	var posts []domain.Post
	for _, p := range m.posts {
		if p.AuthorID == userID && p.Status != domain.StatusDeleted {
			posts = append(posts, p)
		}
	}
	return posts, nil
}

func (m *MemoryRepository) GetMyInteractions(userID string, kind domain.InteractionKind) ([]domain.Post, error) {
	m.mu.RLock()
	defer m.mu.RUnlock()

	var postIDs []string
	for _, inter := range m.interactions {
		if inter.UserID == userID && inter.Kind == kind {
			postIDs = append(postIDs, inter.PostID)
		}
	}

	var res []domain.Post
	for _, id := range postIDs {
		if p, ok := m.posts[id]; ok && p.Status == domain.StatusPublished {
			res = append(res, p)
		}
	}
	return res, nil
}

func (m *MemoryRepository) MarkNotInterested(userID, postID string) error {
	m.mu.Lock()
	defer m.mu.Unlock()

	if _, ok := m.notInterested[userID]; !ok {
		m.notInterested[userID] = make(map[string]bool)
	}
	m.notInterested[userID][postID] = true
	return nil
}

func (m *MemoryRepository) UndoNotInterested(userID, postID string) error {
	m.mu.Lock()
	defer m.mu.Unlock()

	if set, ok := m.notInterested[userID]; ok {
		delete(set, postID)
	}
	return nil
}

func (m *MemoryRepository) ReportPost(report *domain.Report) error {
	m.mu.Lock()
	defer m.mu.Unlock()

	if report.ID == "" {
		report.ID = fmt.Sprintf("rep-%d", time.Now().UnixNano())
	}
	report.CreatedAt = time.Now().UnixMilli()
	report.Status = "open"
	m.reports = append(m.reports, *report)
	return nil
}

func (m *MemoryRepository) GetSearchHistory(userID string) ([]string, error) {
	m.mu.RLock()
	defer m.mu.RUnlock()

	history, ok := m.searchHistory[userID]
	if !ok {
		return []string{}, nil
	}
	return history, nil
}

func (m *MemoryRepository) SaveSearchHistory(userID, query string) error {
	m.mu.Lock()
	defer m.mu.Unlock()

	list := m.searchHistory[userID]
	filtered := []string{query}
	for _, q := range list {
		if q != query {
			filtered = append(filtered, q)
		}
		if len(filtered) >= 10 {
			break
		}
	}
	m.searchHistory[userID] = filtered
	return nil
}

func (m *MemoryRepository) ClearSearchHistory(userID string) error {
	m.mu.Lock()
	defer m.mu.Unlock()

	delete(m.searchHistory, userID)
	return nil
}

func (m *MemoryRepository) SearchUsers(query string) ([]domain.User, error) {
	m.mu.RLock()
	defer m.mu.RUnlock()

	q := strings.ToLower(query)
	var matches []domain.User
	for _, u := range m.users {
		if strings.Contains(strings.ToLower(u.Username), q) {
			matches = append(matches, u)
		}
	}
	return matches, nil
}

func (m *MemoryRepository) UpdateUsername(userID, newUsername string) error {
	m.mu.Lock()
	defer m.mu.Unlock()

	u, ok := m.users[userID]
	if !ok {
		return ErrNotFound
	}
	u.Username = newUsername
	m.users[userID] = u
	return nil
}

func (m *MemoryRepository) GetUser(id string) (*domain.User, error) {
	m.mu.RLock()
	defer m.mu.RUnlock()

	user, ok := m.users[id]
	if !ok {
		return nil, ErrNotFound
	}
	return &user, nil
}

func (m *MemoryRepository) SaveUser(user *domain.User) error {
	m.mu.Lock()
	defer m.mu.Unlock()

	m.users[user.ID] = *user
	return nil
}
