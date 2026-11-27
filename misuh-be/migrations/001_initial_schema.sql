-- 001_initial_schema.sql
-- MISUH! MVP Database Schema for Supabase PostgreSQL
-- Enforces: RLS on all tables, automated pseudonyms, atomic interactions, privacy

-- 1. Extensions
create extension if not exists "uuid-ossp";
create extension if not exists "citext";
create extension if not exists "pg_trgm";

-- 2. Word lists & Username generation
-- Generates: [Noun] [Adjective] [3 digits] (e.g., "Kucing Oranye 482")
create or replace function public.generate_username() returns text
language plpgsql as $$
declare
  nouns text[] := array[
    'Kucing', 'Bebek', 'Ayam', 'Kambing', 'Kelinci', 'Panda', 'Koala', 'Kera', 'Tupai',
    'Merpati', 'Singa', 'Harimau', 'Gajah', 'Zebra', 'Pinguin', 'Rubah', 'Beruang', 'Hamster'
  ];
  adjectives text[] := array[
    'Oranye', 'Terbang', 'Santai', 'Melamun', 'Ngebut', 'Galau', 'Ngantuk', 'Lucu',
    'Kenyang', 'Mager', 'Bingung', 'Kepo', 'Ceria', 'Gembira', 'Senyum', 'Panik'
  ];
  n text;
  a text;
  d int;
begin
  n := nouns[floor(random() * array_length(nouns, 1) + 1)];
  a := adjectives[floor(random() * array_length(adjectives, 1) + 1)];
  d := floor(random() * 900 + 100)::int;
  return lower(n || '_' || a || '_' || d);
end;
$$;

-- 3. Profiles table
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username citext unique not null,
  avatar_key text not null default 'avatar',
  role text not null default 'user' check (role in ('user', 'admin')),
  status text not null default 'active' check (status in ('active', 'suspended', 'deleted')),
  suspended_until timestamptz,
  terms_version text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Public profile view (safe to query from frontend, no private columns)
create or replace view public.public_profiles as
select id, username, avatar_key, created_at
from public.profiles
where status = 'active';

-- Trigger: auto-create profile upon auth.users insert
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, username, avatar_key)
  values (new.id, public.generate_username(), 'avatar')
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 4. Posts table
create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  short_id text unique not null default substr(md5(random()::text), 1, 10),
  author_id uuid not null references public.profiles(id) on delete cascade,
  body varchar(500) not null check (char_length(trim(body)) between 1 and 500),
  status text not null default 'published' check (status in ('published', 'hidden_by_owner', 'auto_hidden', 'removed', 'deleted')),
  laugh_count int not null default 0 check (laugh_count >= 0),
  share_count int not null default 0 check (share_count >= 0),
  save_count int not null default 0 check (save_count >= 0),
  trending_score real not null default 0,
  search_tsv tsvector generated always as (to_tsvector('simple', body)) stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

-- Indexes for performance
create index if not exists posts_feed_idx on public.posts (created_at desc, id desc) where status = 'published';
create index if not exists posts_author_idx on public.posts (author_id, created_at desc) where status <> 'deleted';
create index if not exists posts_trending_idx on public.posts (trending_score desc) where status = 'published';
create index if not exists posts_search_idx on public.posts using gin (search_tsv);
create index if not exists profiles_username_trgm on public.profiles using gin (username gin_trgm_ops);

-- 5. Post interactions table (Laugh, Share, Save)
create table if not exists public.post_interactions (
  post_id uuid not null references public.posts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null check (kind in ('laugh', 'share', 'save')),
  created_at timestamptz not null default now(),
  primary key (post_id, user_id, kind)
);

create index if not exists pi_user_kind_idx on public.post_interactions (user_id, kind, created_at desc);
create index if not exists pi_post_kind_idx on public.post_interactions (post_id, kind, created_at desc);

-- 6. Drafts table
create table if not exists public.drafts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  body text not null,
  updated_at timestamptz not null default now()
);

-- 7. Not interested (feed filtering)
create table if not exists public.not_interested (
  user_id uuid not null references public.profiles(id) on delete cascade,
  post_id uuid not null references public.posts(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, post_id)
);

-- 8. Reports table
create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  reason text not null,
  context text,
  status text not null default 'open' check (status in ('open', 'actioned', 'dismissed')),
  created_at timestamptz not null default now()
);

-- 9. Search history
create table if not exists public.search_history (
  user_id uuid not null references public.profiles(id) on delete cascade,
  query text not null,
  last_used_at timestamptz not null default now(),
  primary key (user_id, query)
);

-- 10. RPC: Atomic toggle for laugh and save
create or replace function public.toggle_interaction(p_post_id uuid, p_kind text)
returns table(laugh_count int, share_count int, save_count int, active boolean)
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  inserted int := 0;
begin
  if uid is null then
    raise exception 'UNAUTHENTICATED';
  end if;
  if p_kind not in ('laugh', 'save') then
    raise exception 'BAD_KIND';
  end if;
  if exists (select 1 from public.profiles where id = uid and status <> 'active') then
    raise exception 'ACCOUNT_SUSPENDED';
  end if;
  if not exists (select 1 from public.posts where id = p_post_id and status = 'published') then
    raise exception 'NOT_FOUND';
  end if;

  insert into public.post_interactions(post_id, user_id, kind)
  values (p_post_id, uid, p_kind)
  on conflict do nothing;

  get diagnostics inserted = row_count;

  if inserted = 0 then
    delete from public.post_interactions
    where post_id = p_post_id and user_id = uid and kind = p_kind;
  end if;

  update public.posts set
    laugh_count = laugh_count + case when p_kind = 'laugh' then (case when inserted = 1 then 1 else -1 end) else 0 end,
    save_count  = save_count  + case when p_kind = 'save'  then (case when inserted = 1 then 1 else -1 end) else 0 end
  where id = p_post_id and status = 'published';

  return query
  select p.laugh_count, p.share_count, p.save_count, (inserted = 1)
  from public.posts p where p.id = p_post_id;
end;
$$;

-- 11. RPC: Record share (insert-only)
create or replace function public.record_share(p_post_id uuid)
returns table(share_count int)
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  inserted int := 0;
begin
  if uid is null then
    raise exception 'UNAUTHENTICATED';
  end if;

  insert into public.post_interactions(post_id, user_id, kind)
  values (p_post_id, uid, 'share')
  on conflict do nothing;

  get diagnostics inserted = row_count;

  if inserted = 1 then
    update public.posts set share_count = share_count + 1
    where id = p_post_id and status = 'published';
  end if;

  return query
  select p.share_count from public.posts p where p.id = p_post_id;
end;
$$;

-- 12. Row Level Security (RLS)
alter table public.profiles enable row level security;
alter table public.posts enable row level security;
alter table public.post_interactions enable row level security;
alter table public.drafts enable row level security;
alter table public.not_interested enable row level security;
alter table public.reports enable row level security;
alter table public.search_history enable row level security;

-- RLS Policies: Profiles
create policy "Anyone can read active public profiles" on public.profiles
  for select using (status = 'active');

create policy "Users can update their own profile" on public.profiles
  for update using (auth.uid() = id);

-- RLS Policies: Posts
create policy "Public can read published posts" on public.posts
  for select using (status = 'published' or auth.uid() = author_id);

create policy "Authenticated users can create posts" on public.posts
  for insert with check (auth.uid() = author_id);

create policy "Authors can update their own posts" on public.posts
  for update using (auth.uid() = author_id);

-- RLS Policies: Post Interactions
create policy "Public can read post interactions" on public.post_interactions
  for select using (true);

-- RLS Policies: Drafts
create policy "Users manage their own drafts" on public.drafts
  for all using (auth.uid() = user_id);

-- RLS Policies: Not Interested
create policy "Users manage their own hidden items" on public.not_interested
  for all using (auth.uid() = user_id);

-- RLS Policies: Reports
create policy "Authenticated users can create reports" on public.reports
  for insert with check (auth.uid() = reporter_id);

-- RLS Policies: Search History
create policy "Users manage their own search history" on public.search_history
  for all using (auth.uid() = user_id);
