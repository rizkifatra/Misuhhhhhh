package domain

import (
	"time"
)

type PostStatus string

const (
	StatusPublished      PostStatus = "published"
	StatusHiddenByOwner  PostStatus = "hidden_by_owner"
	StatusUnderReview    PostStatus = "under_review"
	StatusRemoved        PostStatus = "removed"
	StatusDeleted        PostStatus = "deleted"
)

type User struct {
	ID        string    `json:"id"`
	Email     string    `json:"-"`
	Username  string    `json:"username"`
	AvatarURL string    `json:"avatarUrl,omitempty"`
	CreatedAt time.Time `json:"createdAt,omitempty"`
	UpdatedAt time.Time `json:"updatedAt,omitempty"`
}

type Post struct {
	ID        string     `json:"id"`
	ShortID   string     `json:"short_id"`
	AuthorID  string     `json:"authorId"`
	Author    *User      `json:"author,omitempty"`
	Body      string     `json:"body"`
	Status    PostStatus `json:"status"`
	Laughs    int        `json:"laughs"`
	Shares    int        `json:"shares"`
	Saves     int        `json:"saves"`
	CreatedAt int64      `json:"createdAt"`
	UpdatedAt int64      `json:"updatedAt"`
}

type InteractionKind string

const (
	InteractionLaugh InteractionKind = "laugh"
	InteractionShare InteractionKind = "share"
	InteractionSave  InteractionKind = "save"
)

type Interaction struct {
	ID        string          `json:"id"`
	PostID    string          `json:"postId"`
	UserID    string          `json:"userId"`
	Kind      InteractionKind `json:"kind"`
	At        int64           `json:"at"`
}

type InteractionResult struct {
	LaughCount int  `json:"laughCount"`
	ShareCount int  `json:"shareCount"`
	SaveCount  int  `json:"saveCount"`
	Active     bool `json:"active"`
}

type Draft struct {
	ID        string `json:"id"`
	AuthorID  string `json:"authorId,omitempty"`
	Body      string `json:"body"`
	UpdatedAt int64  `json:"updatedAt"`
}

type ReportReason string

const (
	ReportReasonPII         ReportReason = "pii"
	ReportReasonHarassment  ReportReason = "harassment"
	ReportReasonThreat      ReportReason = "threat"
	ReportReasonHate        ReportReason = "hate"
	ReportReasonMinorSexual ReportReason = "minor_sexual"
	ReportReasonSpam        ReportReason = "spam"
	ReportReasonSelfHarm    ReportReason = "self_harm"
	ReportReasonOther       ReportReason = "other"
)

type Report struct {
	ID         string       `json:"id"`
	PostID     string       `json:"postId"`
	ReporterID string       `json:"reporterId"`
	Reason     ReportReason `json:"reason"`
	Context    string       `json:"context,omitempty"`
	Status     string       `json:"status"`
	CreatedAt  int64        `json:"createdAt"`
}

type NotInterested struct {
	UserID    string `json:"userId"`
	PostID    string `json:"postId"`
	CreatedAt int64  `json:"createdAt"`
}

type SearchHistoryItem struct {
	Query      string `json:"query"`
	LastUsedAt int64  `json:"lastUsedAt"`
}
