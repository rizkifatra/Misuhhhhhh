package repository

import (
	"context"
	"errors"
	"fmt"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/rizkifatra/misuh-be/internal/domain"
)

type PostgresRepository struct {
	pool *pgxpool.Pool
}

func NewPostgresRepository(pool *pgxpool.Pool) *PostgresRepository {
	return &PostgresRepository{pool: pool}
}

// EnsureDevUser guarantees a development user exists in public.profiles.
func (p *PostgresRepository) EnsureDevUser(ctx context.Context, id, username string) error {
	// First ensure auth.users has the dev user so foreign key passes
	authQuery := `
		INSERT INTO auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
		VALUES ($1, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'dev@misuh.local', '', now(), '{"provider":"email","providers":["email"]}', '{}', now(), now())
		ON CONFLICT (id) DO NOTHING;
	`
	_, _ = p.pool.Exec(ctx, authQuery, id)

	query := `
		INSERT INTO public.profiles (id, username, avatar_key, role, status)
		VALUES ($1, $2, 'avatar', 'user', 'active')
		ON CONFLICT (id) DO UPDATE SET username = EXCLUDED.username;
	`
	_, err := p.pool.Exec(ctx, query, id, username)
	return err
}

func (p *PostgresRepository) GetAllPosts() ([]domain.Post, error) {
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	query := `
		SELECT 
			p.id, 
			p.short_id, 
			p.author_id, 
			p.body, 
			p.status, 
			p.laugh_count, 
			p.share_count, 
			p.save_count, 
			p.created_at, 
			p.updated_at,
			prof.username,
			prof.avatar_key
		FROM public.posts p
		LEFT JOIN public.profiles prof ON p.author_id = prof.id
		WHERE p.status = 'published'
		ORDER BY p.created_at DESC;
	`

	rows, err := p.pool.Query(ctx, query)
	if err != nil {
		return nil, fmt.Errorf("query posts: %w", err)
	}
	defer rows.Close()

	var posts []domain.Post
	for rows.Next() {
		var (
			post      domain.Post
			createdAt time.Time
			updatedAt time.Time
			username  *string
			avatar    *string
		)

		err := rows.Scan(
			&post.ID,
			&post.ShortID,
			&post.AuthorID,
			&post.Body,
			&post.Status,
			&post.Laughs,
			&post.Shares,
			&post.Saves,
			&createdAt,
			&updatedAt,
			&username,
			&avatar,
		)
		if err != nil {
			return nil, fmt.Errorf("scan post: %w", err)
		}

		post.CreatedAt = createdAt.UnixMilli()
		post.UpdatedAt = updatedAt.UnixMilli()
		if username != nil {
			post.Author = &domain.User{
				ID:        post.AuthorID,
				Username:  *username,
				AvatarURL: avatarValue(avatar),
			}
		}

		posts = append(posts, post)
	}

	if posts == nil {
		posts = []domain.Post{}
	}
	return posts, nil
}

func (p *PostgresRepository) GetTrendingPosts(limit int) ([]domain.Post, error) {
	if limit <= 0 {
		limit = 20
	}
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	query := `
		SELECT 
			p.id, 
			p.short_id, 
			p.author_id, 
			p.body, 
			p.status, 
			p.laugh_count, 
			p.share_count, 
			p.save_count, 
			p.created_at, 
			p.updated_at,
			prof.username,
			prof.avatar_key
		FROM public.posts p
		LEFT JOIN public.profiles prof ON p.author_id = prof.id
		WHERE p.status = 'published'
		ORDER BY p.trending_score DESC, (p.laugh_count + p.share_count*2 + p.save_count*1.5) DESC, p.created_at DESC
		LIMIT $1;
	`

	rows, err := p.pool.Query(ctx, query, limit)
	if err != nil {
		return nil, fmt.Errorf("query trending posts: %w", err)
	}
	defer rows.Close()

	var posts []domain.Post
	for rows.Next() {
		var (
			post      domain.Post
			createdAt time.Time
			updatedAt time.Time
			username  *string
			avatar    *string
		)

		err := rows.Scan(
			&post.ID,
			&post.ShortID,
			&post.AuthorID,
			&post.Body,
			&post.Status,
			&post.Laughs,
			&post.Shares,
			&post.Saves,
			&createdAt,
			&updatedAt,
			&username,
			&avatar,
		)
		if err != nil {
			return nil, fmt.Errorf("scan trending post: %w", err)
		}

		post.CreatedAt = createdAt.UnixMilli()
		post.UpdatedAt = updatedAt.UnixMilli()
		if username != nil {
			post.Author = &domain.User{
				ID:        post.AuthorID,
				Username:  *username,
				AvatarURL: avatarValue(avatar),
			}
		}

		posts = append(posts, post)
	}

	if posts == nil {
		posts = []domain.Post{}
	}
	return posts, nil
}

func (p *PostgresRepository) SearchPosts(searchQuery string) ([]domain.Post, error) {
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	query := `
		SELECT 
			p.id, 
			p.short_id, 
			p.author_id, 
			p.body, 
			p.status, 
			p.laugh_count, 
			p.share_count, 
			p.save_count, 
			p.created_at, 
			p.updated_at,
			prof.username,
			prof.avatar_key
		FROM public.posts p
		LEFT JOIN public.profiles prof ON p.author_id = prof.id
		WHERE p.status = 'published' 
		  AND (
		    p.search_tsv @@ plainto_tsquery('simple', $1) 
		    OR p.body ILIKE '%' || $1 || '%'
		  )
		ORDER BY p.created_at DESC
		LIMIT 50;
	`

	rows, err := p.pool.Query(ctx, query, searchQuery)
	if err != nil {
		return nil, fmt.Errorf("query search posts: %w", err)
	}
	defer rows.Close()

	var posts []domain.Post
	for rows.Next() {
		var (
			post      domain.Post
			createdAt time.Time
			updatedAt time.Time
			username  *string
			avatar    *string
		)

		err := rows.Scan(
			&post.ID,
			&post.ShortID,
			&post.AuthorID,
			&post.Body,
			&post.Status,
			&post.Laughs,
			&post.Shares,
			&post.Saves,
			&createdAt,
			&updatedAt,
			&username,
			&avatar,
		)
		if err != nil {
			return nil, fmt.Errorf("scan search post: %w", err)
		}

		post.CreatedAt = createdAt.UnixMilli()
		post.UpdatedAt = updatedAt.UnixMilli()
		if username != nil {
			post.Author = &domain.User{
				ID:        post.AuthorID,
				Username:  *username,
				AvatarURL: avatarValue(avatar),
			}
		}

		posts = append(posts, post)
	}

	if posts == nil {
		posts = []domain.Post{}
	}
	return posts, nil
}

func (p *PostgresRepository) GetPostByID(id string) (*domain.Post, error) {
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	query := `
		SELECT 
			p.id, 
			p.short_id, 
			p.author_id, 
			p.body, 
			p.status, 
			p.laugh_count, 
			p.share_count, 
			p.save_count, 
			p.created_at, 
			p.updated_at,
			prof.username,
			prof.avatar_key
		FROM public.posts p
		LEFT JOIN public.profiles prof ON p.author_id = prof.id
		WHERE p.id = $1 OR p.short_id = $1;
	`

	var (
		post      domain.Post
		createdAt time.Time
		updatedAt time.Time
		username  *string
		avatar    *string
	)

	err := p.pool.QueryRow(ctx, query, id).Scan(
		&post.ID,
		&post.ShortID,
		&post.AuthorID,
		&post.Body,
		&post.Status,
		&post.Laughs,
		&post.Shares,
		&post.Saves,
		&createdAt,
		&updatedAt,
		&username,
		&avatar,
	)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return nil, ErrNotFound
		}
		return nil, fmt.Errorf("query post by id: %w", err)
	}

	post.CreatedAt = createdAt.UnixMilli()
	post.UpdatedAt = updatedAt.UnixMilli()
	if username != nil {
		post.Author = &domain.User{
			ID:        post.AuthorID,
			Username:  *username,
			AvatarURL: avatarValue(avatar),
		}
	}

	return &post, nil
}

func (p *PostgresRepository) CreatePost(post *domain.Post) error {
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	query := `
		INSERT INTO public.posts (author_id, body, status)
		VALUES ($1, $2, $3)
		RETURNING id, short_id, created_at, updated_at;
	`

	var (
		createdAt time.Time
		updatedAt time.Time
	)

	err := p.pool.QueryRow(ctx, query, post.AuthorID, post.Body, post.Status).Scan(
		&post.ID,
		&post.ShortID,
		&createdAt,
		&updatedAt,
	)
	if err != nil {
		return fmt.Errorf("insert post: %w", err)
	}

	post.CreatedAt = createdAt.UnixMilli()
	post.UpdatedAt = updatedAt.UnixMilli()
	return nil
}

func (p *PostgresRepository) ToggleInteraction(postID, userID string, kind domain.InteractionKind) (*domain.InteractionResult, error) {
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	tx, err := p.pool.Begin(ctx)
	if err != nil {
		return nil, fmt.Errorf("begin tx: %w", err)
	}
	defer tx.Rollback(ctx)

	var exists bool
	checkQuery := `SELECT EXISTS(SELECT 1 FROM public.post_interactions WHERE post_id = $1 AND user_id = $2 AND kind = $3);`
	if err := tx.QueryRow(ctx, checkQuery, postID, userID, string(kind)).Scan(&exists); err != nil {
		return nil, fmt.Errorf("check interaction: %w", err)
	}

	var active bool
	if exists {
		delQuery := `DELETE FROM public.post_interactions WHERE post_id = $1 AND user_id = $2 AND kind = $3;`
		if _, err := tx.Exec(ctx, delQuery, postID, userID, string(kind)); err != nil {
			return nil, fmt.Errorf("delete interaction: %w", err)
		}
		active = false

		col := "laugh_count"
		if kind == domain.InteractionSave {
			col = "save_count"
		}
		updQuery := fmt.Sprintf(`UPDATE public.posts SET %s = GREATEST(0, %s - 1) WHERE id = $1;`, col, col)
		if _, err := tx.Exec(ctx, updQuery, postID); err != nil {
			return nil, fmt.Errorf("decrement count: %w", err)
		}
	} else {
		insQuery := `INSERT INTO public.post_interactions (post_id, user_id, kind) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING;`
		if _, err := tx.Exec(ctx, insQuery, postID, userID, string(kind)); err != nil {
			return nil, fmt.Errorf("insert interaction: %w", err)
		}
		active = true

		col := "laugh_count"
		if kind == domain.InteractionSave {
			col = "save_count"
		}
		updQuery := fmt.Sprintf(`UPDATE public.posts SET %s = %s + 1 WHERE id = $1;`, col, col)
		if _, err := tx.Exec(ctx, updQuery, postID); err != nil {
			return nil, fmt.Errorf("increment count: %w", err)
		}
	}

	var res domain.InteractionResult
	res.Active = active
	cntQuery := `SELECT laugh_count, share_count, save_count FROM public.posts WHERE id = $1;`
	if err := tx.QueryRow(ctx, cntQuery, postID).Scan(&res.LaughCount, &res.ShareCount, &res.SaveCount); err != nil {
		return nil, fmt.Errorf("get updated counts: %w", err)
	}

	if err := tx.Commit(ctx); err != nil {
		return nil, fmt.Errorf("commit tx: %w", err)
	}
	return &res, nil
}

func (p *PostgresRepository) RecordShare(postID, userID string) (int, error) {
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	tx, err := p.pool.Begin(ctx)
	if err != nil {
		return 0, fmt.Errorf("begin tx: %w", err)
	}
	defer tx.Rollback(ctx)

	insQuery := `INSERT INTO public.post_interactions (post_id, user_id, kind) VALUES ($1, $2, 'share') ON CONFLICT DO NOTHING;`
	tag, err := tx.Exec(ctx, insQuery, postID, userID)
	if err != nil {
		return 0, fmt.Errorf("insert share: %w", err)
	}

	if tag.RowsAffected() > 0 {
		updQuery := `UPDATE public.posts SET share_count = share_count + 1 WHERE id = $1;`
		if _, err := tx.Exec(ctx, updQuery, postID); err != nil {
			return 0, fmt.Errorf("increment share_count: %w", err)
		}
	}

	var shares int
	if err := tx.QueryRow(ctx, `SELECT share_count FROM public.posts WHERE id = $1;`, postID).Scan(&shares); err != nil {
		return 0, fmt.Errorf("get share_count: %w", err)
	}

	if err := tx.Commit(ctx); err != nil {
		return 0, fmt.Errorf("commit tx: %w", err)
	}
	return shares, nil
}

func (p *PostgresRepository) GetInteractionUsers(postID string, kind domain.InteractionKind) ([]domain.User, error) {
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	query := `
		SELECT prof.id, prof.username, prof.avatar_key, prof.created_at
		FROM public.post_interactions pi
		JOIN public.profiles prof ON pi.user_id = prof.id
		WHERE pi.post_id = $1 AND pi.kind = $2
		ORDER BY pi.created_at DESC
		LIMIT 50;
	`
	rows, err := p.pool.Query(ctx, query, postID, string(kind))
	if err != nil {
		return nil, fmt.Errorf("query interaction users: %w", err)
	}
	defer rows.Close()

	var users []domain.User
	for rows.Next() {
		var (
			u         domain.User
			avatar    *string
			createdAt time.Time
		)
		if err := rows.Scan(&u.ID, &u.Username, &avatar, &createdAt); err != nil {
			return nil, fmt.Errorf("scan user: %w", err)
		}
		u.AvatarURL = avatarValue(avatar)
		u.CreatedAt = createdAt
		users = append(users, u)
	}
	return users, nil
}

func (p *PostgresRepository) UpdatePostStatus(postID, authorID string, status domain.PostStatus) error {
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	var existingAuthor string
	err := p.pool.QueryRow(ctx, `SELECT author_id FROM public.posts WHERE id = $1;`, postID).Scan(&existingAuthor)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return ErrNotFound
		}
		return fmt.Errorf("check post author: %w", err)
	}
	if existingAuthor != authorID {
		return ErrForbidden
	}

	query := `UPDATE public.posts SET status = $1, updated_at = now() WHERE id = $2 AND author_id = $3;`
	tag, err := p.pool.Exec(ctx, query, string(status), postID, authorID)
	if err != nil {
		return fmt.Errorf("update post status: %w", err)
	}
	if tag.RowsAffected() == 0 {
		return ErrNotFound
	}
	return nil
}

func (p *PostgresRepository) DeletePost(postID, authorID string) error {
	return p.UpdatePostStatus(postID, authorID, domain.StatusDeleted)
}

func (p *PostgresRepository) GetDrafts(userID string) ([]domain.Draft, error) {
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	query := `
		SELECT id, user_id, body, updated_at
		FROM public.drafts
		WHERE user_id = $1
		ORDER BY updated_at DESC;
	`
	rows, err := p.pool.Query(ctx, query, userID)
	if err != nil {
		return nil, fmt.Errorf("query drafts: %w", err)
	}
	defer rows.Close()

	var drafts []domain.Draft
	for rows.Next() {
		var (
			d         domain.Draft
			updatedAt time.Time
		)
		if err := rows.Scan(&d.ID, &d.AuthorID, &d.Body, &updatedAt); err != nil {
			return nil, fmt.Errorf("scan draft: %w", err)
		}
		d.UpdatedAt = updatedAt.UnixMilli()
		drafts = append(drafts, d)
	}
	return drafts, nil
}

func (p *PostgresRepository) SaveDraft(draft *domain.Draft) error {
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	var (
		query     string
		updatedAt time.Time
		err       error
	)
	if draft.ID == "" {
		query = `
			INSERT INTO public.drafts (user_id, body)
			VALUES ($1, $2)
			RETURNING id, updated_at;
		`
		err = p.pool.QueryRow(ctx, query, draft.AuthorID, draft.Body).Scan(&draft.ID, &updatedAt)
	} else {
		query = `
			INSERT INTO public.drafts (id, user_id, body, updated_at)
			VALUES ($1, $2, $3, now())
			ON CONFLICT (id) DO UPDATE SET body = EXCLUDED.body, updated_at = now()
			RETURNING updated_at;
		`
		err = p.pool.QueryRow(ctx, query, draft.ID, draft.AuthorID, draft.Body).Scan(&updatedAt)
	}

	if err != nil {
		return fmt.Errorf("save draft: %w", err)
	}
	draft.UpdatedAt = updatedAt.UnixMilli()
	return nil
}

func (p *PostgresRepository) DeleteDraft(draftID, userID string) error {
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	query := `DELETE FROM public.drafts WHERE id = $1 AND user_id = $2;`
	tag, err := p.pool.Exec(ctx, query, draftID, userID)
	if err != nil {
		return fmt.Errorf("delete draft: %w", err)
	}
	if tag.RowsAffected() == 0 {
		return ErrNotFound
	}
	return nil
}

func (p *PostgresRepository) GetUser(id string) (*domain.User, error) {
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	// Auth users created before the profile trigger was installed still need an app profile.
	_, err := p.pool.Exec(ctx, `
		INSERT INTO public.profiles (id, username, avatar_key, role, status)
		SELECT id, public.generate_username(), 'avatar', 'user', 'active'
		FROM auth.users
		WHERE id = $1
		ON CONFLICT (id) DO NOTHING;
	`, id)
	if err != nil {
		return nil, fmt.Errorf("ensure user profile: %w", err)
	}

	query := `SELECT id, username, avatar_key, created_at FROM public.profiles WHERE id = $1;`
	var (
		u         domain.User
		createdAt time.Time
	)
	err = p.pool.QueryRow(ctx, query, id).Scan(&u.ID, &u.Username, &u.AvatarURL, &createdAt)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return nil, ErrNotFound
		}
		return nil, fmt.Errorf("get user: %w", err)
	}
	u.CreatedAt = createdAt
	return &u, nil
}

func (p *PostgresRepository) SaveUser(user *domain.User) error {
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	query := `
		INSERT INTO public.profiles (id, username, avatar_key, role, status)
		VALUES ($1, $2, 'avatar', 'user', 'active')
		ON CONFLICT (id) DO UPDATE SET username = EXCLUDED.username;
	`
	_, err := p.pool.Exec(ctx, query, user.ID, user.Username)
	return err
}

func (p *PostgresRepository) GetMyPosts(userID string) ([]domain.Post, error) {
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	query := `
		SELECT 
			p.id, p.short_id, p.author_id, p.body, p.status, 
			p.laugh_count, p.share_count, p.save_count, p.created_at, p.updated_at,
			prof.username, prof.avatar_key
		FROM public.posts p
		LEFT JOIN public.profiles prof ON p.author_id = prof.id
		WHERE p.author_id = $1 AND p.status <> 'deleted'
		ORDER BY p.created_at DESC;
	`
	rows, err := p.pool.Query(ctx, query, userID)
	if err != nil {
		return nil, fmt.Errorf("query my posts: %w", err)
	}
	defer rows.Close()

	var posts []domain.Post
	for rows.Next() {
		var (
			post      domain.Post
			createdAt time.Time
			updatedAt time.Time
			username  *string
			avatar    *string
		)
		if err := rows.Scan(
			&post.ID, &post.ShortID, &post.AuthorID, &post.Body, &post.Status,
			&post.Laughs, &post.Shares, &post.Saves, &createdAt, &updatedAt,
			&username, &avatar,
		); err != nil {
			return nil, fmt.Errorf("scan post: %w", err)
		}
		post.CreatedAt = createdAt.UnixMilli()
		post.UpdatedAt = updatedAt.UnixMilli()
		if username != nil {
			post.Author = &domain.User{
				ID:        post.AuthorID,
				Username:  *username,
				AvatarURL: avatarValue(avatar),
			}
		}
		posts = append(posts, post)
	}
	return posts, nil
}

func (p *PostgresRepository) GetMyInteractions(userID string, kind domain.InteractionKind) ([]domain.Post, error) {
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	query := `
		SELECT 
			p.id, p.short_id, p.author_id, p.body, p.status, 
			p.laugh_count, p.share_count, p.save_count, p.created_at, p.updated_at,
			prof.username, prof.avatar_key
		FROM public.post_interactions pi
		JOIN public.posts p ON pi.post_id = p.id
		LEFT JOIN public.profiles prof ON p.author_id = prof.id
		WHERE pi.user_id = $1 AND pi.kind = $2 AND p.status = 'published'
		ORDER BY pi.created_at DESC;
	`
	rows, err := p.pool.Query(ctx, query, userID, string(kind))
	if err != nil {
		return nil, fmt.Errorf("query my interactions: %w", err)
	}
	defer rows.Close()

	var posts []domain.Post
	for rows.Next() {
		var (
			post      domain.Post
			createdAt time.Time
			updatedAt time.Time
			username  *string
			avatar    *string
		)
		if err := rows.Scan(
			&post.ID, &post.ShortID, &post.AuthorID, &post.Body, &post.Status,
			&post.Laughs, &post.Shares, &post.Saves, &createdAt, &updatedAt,
			&username, &avatar,
		); err != nil {
			return nil, fmt.Errorf("scan interaction post: %w", err)
		}
		post.CreatedAt = createdAt.UnixMilli()
		post.UpdatedAt = updatedAt.UnixMilli()
		if username != nil {
			post.Author = &domain.User{
				ID:        post.AuthorID,
				Username:  *username,
				AvatarURL: avatarValue(avatar),
			}
		}
		posts = append(posts, post)
	}
	return posts, nil
}

func (p *PostgresRepository) MarkNotInterested(userID, postID string) error {
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	query := `
		INSERT INTO public.not_interested (user_id, post_id)
		VALUES ($1, $2)
		ON CONFLICT DO NOTHING;
	`
	_, err := p.pool.Exec(ctx, query, userID, postID)
	return err
}

func (p *PostgresRepository) UndoNotInterested(userID, postID string) error {
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	query := `DELETE FROM public.not_interested WHERE user_id = $1 AND post_id = $2;`
	_, err := p.pool.Exec(ctx, query, userID, postID)
	return err
}

func (p *PostgresRepository) ReportPost(report *domain.Report) error {
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	query := `
		INSERT INTO public.reports (post_id, reporter_id, reason, context)
		VALUES ($1, $2, $3, $4)
		RETURNING id, created_at;
	`
	var createdAt time.Time
	err := p.pool.QueryRow(ctx, query, report.PostID, report.ReporterID, string(report.Reason), report.Context).
		Scan(&report.ID, &createdAt)
	if err != nil {
		return fmt.Errorf("insert report: %w", err)
	}
	report.CreatedAt = createdAt.UnixMilli()
	report.Status = "open"
	return nil
}

func (p *PostgresRepository) GetSearchHistory(userID string) ([]string, error) {
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	query := `
		SELECT query FROM public.search_history
		WHERE user_id = $1
		ORDER BY last_used_at DESC
		LIMIT 10;
	`
	rows, err := p.pool.Query(ctx, query, userID)
	if err != nil {
		return nil, fmt.Errorf("query search history: %w", err)
	}
	defer rows.Close()

	var history []string
	for rows.Next() {
		var q string
		if err := rows.Scan(&q); err != nil {
			return nil, fmt.Errorf("scan query: %w", err)
		}
		history = append(history, q)
	}
	return history, nil
}

func (p *PostgresRepository) SaveSearchHistory(userID, query string) error {
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	stmt := `
		INSERT INTO public.search_history (user_id, query, last_used_at)
		VALUES ($1, $2, now())
		ON CONFLICT (user_id, query) DO UPDATE SET last_used_at = now();
	`
	_, err := p.pool.Exec(ctx, stmt, userID, query)
	return err
}

func (p *PostgresRepository) ClearSearchHistory(userID string) error {
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	stmt := `DELETE FROM public.search_history WHERE user_id = $1;`
	_, err := p.pool.Exec(ctx, stmt, userID)
	return err
}

func (p *PostgresRepository) SearchUsers(query string) ([]domain.User, error) {
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	stmt := `
		SELECT id, username, avatar_key, created_at
		FROM public.profiles
		WHERE username ILIKE '%' || $1 || '%'
		LIMIT 20;
	`
	rows, err := p.pool.Query(ctx, stmt, query)
	if err != nil {
		return nil, fmt.Errorf("search users: %w", err)
	}
	defer rows.Close()

	var users []domain.User
	for rows.Next() {
		var (
			u         domain.User
			avatar    *string
			createdAt time.Time
		)
		if err := rows.Scan(&u.ID, &u.Username, &avatar, &createdAt); err != nil {
			return nil, fmt.Errorf("scan user: %w", err)
		}
		u.AvatarURL = avatarValue(avatar)
		u.CreatedAt = createdAt
		users = append(users, u)
	}
	return users, nil
}

func (p *PostgresRepository) UpdateUsername(userID, newUsername string) error {
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	stmt := `UPDATE public.profiles SET username = $1 WHERE id = $2;`
	tag, err := p.pool.Exec(ctx, stmt, newUsername, userID)
	if err != nil {
		return fmt.Errorf("update username: %w", err)
	}
	if tag.RowsAffected() == 0 {
		return ErrNotFound
	}
	return nil
}

func avatarValue(s *string) string {
	if s == nil {
		return "avatar"
	}
	return *s
}
