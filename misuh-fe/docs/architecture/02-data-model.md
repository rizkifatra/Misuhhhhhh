# MISUH! — Data Model (Supabase)

Supabase Postgres. Tables live in `public`, with **RLS enabled on every table**. Users come from Supabase-managed `auth.users`, which holds the email and is never readable from the client.
IDs: `uuid` (`gen_random_uuid()`) for internal rows. Posts also get a `short_id` (10-character nanoid) used in share URLs (`/m/:short_id`). All timestamps are `timestamptz`.

---

## 1. ERD

```mermaid
erDiagram
  AUTH_USERS ||--|| PROFILES : "1:1 (trigger)"
  PROFILES ||--o{ POSTS : writes
  PROFILES ||--o{ DRAFTS : owns
  PROFILES ||--o{ POST_INTERACTIONS : does
  POSTS ||--o{ POST_INTERACTIONS : receives
  PROFILES ||--o{ NOT_INTERESTED : hides
  POSTS ||--o{ NOT_INTERESTED : hidden_by
  PROFILES ||--o{ REPORTS : files
  POSTS ||--o{ REPORTS : about
  POSTS ||--o{ MODERATION_FLAGS : flagged
  PROFILES ||--o{ MODERATION_ACTIONS : "performed by admin"
  PROFILES ||--o{ SEARCH_HISTORY : searches

  AUTH_USERS {
    uuid id PK
    text email "Supabase managed, private"
  }
  PROFILES {
    uuid id PK "= auth.users.id"
    citext username UK
    text avatar_key
    text role "user|admin"
    text status "active|suspended|deleted"
    timestamptz suspended_until
    text terms_version
    timestamptz created_at
  }
  POSTS {
    uuid id PK
    text short_id UK
    uuid author_id FK
    text body
    text status "published|hidden_by_owner|auto_hidden|removed|deleted"
    int laugh_count
    int share_count
    int save_count
    real trending_score
    tsvector search_tsv
    timestamptz created_at
    timestamptz deleted_at
  }
  POST_INTERACTIONS {
    uuid post_id PK
    uuid user_id PK
    text kind PK "laugh|share|save"
    timestamptz created_at
  }
  DRAFTS {
    uuid id PK
    uuid user_id FK
    text body
    timestamptz updated_at
  }
  NOT_INTERESTED {
    uuid user_id PK
    uuid post_id PK
    timestamptz created_at
  }
  REPORTS {
    uuid id PK
    uuid post_id FK
    uuid reporter_id FK
    text reason
    text context
    text status "open|actioned|dismissed"
    timestamptz created_at
  }
  MODERATION_FLAGS {
    uuid id PK
    uuid post_id FK
    text source "rules|openai|report_threshold|moderation_unavailable"
    text severity "low|medium|high|critical"
    jsonb scores
    text status "open|resolved"
    timestamptz created_at
  }
  MODERATION_ACTIONS {
    uuid id PK
    uuid admin_id FK
    text target_type "post|user"
    uuid target_id
    text action "approve|hide|remove|restore|suspend|unsuspend"
    text reason
    timestamptz created_at
  }
  SEARCH_HISTORY {
    uuid user_id PK
    text query PK
    timestamptz last_used_at
  }
```

---

## 2. Table notes

- **profiles.username:** `citext`, 3–24 characters, unique. Generated as `<Noun> <Adjective> <3 digits>` from an Indonesian word list (e.g., "Kucing Oranye 482"). The user can change it later (validated).
- **profiles.role:** `admin` is set manually in the Supabase dashboard for your own account.
- **posts.body:** `varchar(500)` with `check (char_length(trim(body)) between 1 and 500)`.
- **posts.search_tsv:** `generated always as (to_tsvector('simple', body)) stored`.
- **post status visibility:**

| status | Public | Owner sees in Yours |
|---|---|---|
| `published` | ✅ | ✅ |
| `hidden_by_owner` | ❌ | ✅ badge "Hidden" |
| `auto_hidden` | ❌ | ✅ badge "Under review" |
| `removed` | ❌ | ✅ badge "Removed" |
| `deleted` | ❌ | ❌ (purged after 30 days) |

- **Public profile view:** `public_profiles` view exposing only `id, username, avatar_key`. All joins for post cards use this view.

---

## 3. Core SQL (starter migration excerpt)

```sql
create extension if not exists citext;
create extension if not exists pg_trgm;
create extension if not exists pg_cron;

-- Profile auto-created on sign-up (no Google name/photo copied)
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, username, avatar_key)
  values (new.id, public.generate_username(), 'a' || (floor(random()*24)+1)::int);
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Atomic toggle for laugh / save
create function public.toggle_interaction(p_post_id uuid, p_kind text)
returns table(laugh_count int, share_count int, save_count int, active boolean)
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); inserted int;
begin
  if uid is null then raise exception 'UNAUTHENTICATED'; end if;
  if p_kind not in ('laugh','save') then raise exception 'BAD_KIND'; end if;
  if exists (select 1 from profiles where id = uid and status <> 'active') then
    raise exception 'ACCOUNT_SUSPENDED'; end if;
  if not exists (select 1 from posts where id = p_post_id and status = 'published') then
    raise exception 'NOT_FOUND'; end if;
  insert into post_interactions(post_id, user_id, kind) values (p_post_id, uid, p_kind)
    on conflict do nothing;
  get diagnostics inserted = row_count;
  if inserted = 0 then
    delete from post_interactions where post_id = p_post_id and user_id = uid and kind = p_kind;
  end if;
  update posts set
    laugh_count = laugh_count + case when p_kind='laugh' then (case when inserted=1 then 1 else -1 end) else 0 end,
    save_count  = save_count  + case when p_kind='save'  then (case when inserted=1 then 1 else -1 end) else 0 end
  where id = p_post_id and status = 'published';
  return query select p.laugh_count, p.share_count, p.save_count, inserted = 1
    from posts p where p.id = p_post_id;
end $$;
```

`record_share(p_post_id)` works the same way, but insert-only (increment only when a row was inserted).

---

## 4. RLS policies (summary)

| Table | SELECT | INSERT | UPDATE | DELETE |
|---|---|---|---|---|
| profiles | everyone, but **only via `public_profiles` view** (base table: own row only) | trigger only | own row: `username`, `avatar_key` only (column grants) | none (account deletion via server action) |
| posts | `status='published'` **or** `author_id = auth.uid()` | `author_id = auth.uid()` (via server action) | owner: status → `hidden_by_owner`/`published`/`deleted` only | none (soft delete) |
| post_interactions | everyone (for counts lists and "who laughed") | via RPC only | — | via RPC only |
| drafts | owner | owner | owner | owner |
| not_interested | owner | owner | — | owner |
| reports | admin | signed-in user, `reporter_id = auth.uid()` | admin | — |
| moderation_* | admin | admin / service role | admin | — |
| search_history | owner | owner | owner | owner |

`is_admin()` helper: `select exists(select 1 from profiles where id = auth.uid() and role='admin')`.

> Tip for testing RLS: in the Supabase SQL editor, run queries "as" a user with `set local role authenticated; set local request.jwt.claims = '{"sub":"<uuid>"}';` and confirm you cannot read other users' drafts or any email.

---

## 5. Indexes

```sql
create index posts_feed_idx     on posts (created_at desc, id desc) where status = 'published';
create index posts_author_idx   on posts (author_id, created_at desc) where status <> 'deleted';
create index posts_trending_idx on posts (trending_score desc) where status = 'published';
create index posts_search_idx   on posts using gin (search_tsv);
create index profiles_username_trgm on profiles using gin (username gin_trgm_ops);
create index pi_user_kind_idx   on post_interactions (user_id, kind, created_at desc);
create index pi_post_kind_idx   on post_interactions (post_id, kind, created_at desc);
create index flags_open_idx     on moderation_flags (severity, created_at) where status = 'open';
```

---

## 6. Scheduled jobs (pg_cron)

| Job | Schedule | SQL |
|---|---|---|
| trending | `*/10 * * * *` | `update posts set trending_score = (laugh_count + 2*share_count + 1.5*save_count) / power(extract(epoch from now()-created_at)/3600 + 2, 1.5) where created_at > now() - interval '7 days' and status='published'` |
| reconcile counters | `0 20 * * *` (03:00 WIB) | Recompute counts from `post_interactions` |
| purge deleted posts | `30 20 * * *` | `delete from posts where status='deleted' and deleted_at < now() - interval '30 days'` |
| trim search history | `0 * * * *` | Keep the latest 10 per user |

**Keep-alive note:** Supabase Free pauses after 7 days without activity. Real traffic prevents this, but during quiet build weeks the cron jobs alone may not count. Open the app or the dashboard at least weekly.

---

## 7. Migrations workflow
- Use the Supabase CLI: `supabase migration new <name>` → edit the SQL → `supabase db push`.
- Generate types after every migration: `supabase gen types typescript --linked > src/lib/database.types.ts`.
- Never edit tables only in the dashboard. Every change goes into a migration file in git, so Claude and you always know the real schema.
