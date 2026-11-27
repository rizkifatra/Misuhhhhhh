# MISUH! — System Architecture (MVP, solo builder edition)

**Version:** 2.0 · **Based on:** PRD v2.0 · **Date:** 25 Nov 2026

**Context:** one product designer builds MISUH! with AI (Claude Code) and has basic coding skills. The infrastructure budget is $0–25/month.

> v1.0 of this document assumed a 5-person team on GCP. This version keeps every PRD feature but changes **how** they are built: fewer moving parts, managed services, and one codebase.

---

## 1. Architecture goals

| Driver | Implication |
|---|---|
| Solo, AI-assisted, basic coding | **One** Next.js app + **one** managed backend (Supabase). No servers to manage, no Docker in production, no Terraform. Use popular, well-documented tools that Claude knows well |
| $0–25/month | Free tiers: Vercel Hobby, Supabase Free, Resend Free, Cloudflare Turnstile, OpenAI Moderation (free endpoint), Sentry/PostHog free |
| Pseudonymity is the core promise | Email lives only in Supabase `auth.users`. The public profile lives in `public.profiles`. Row Level Security (RLS) blocks any public read of email |
| UGC safety | The moderation pipeline is simplified (sync check in the publish action) but still present from day 1 |
| AI should not break things silently | Strong typing (TypeScript + generated DB types), RLS as a safety net, small vertical slices, an E2E test for each journey |

**Sizing assumption (fits the free tier):** up to ~5k users, ~1k posts/day during beta. Supabase Free: 500 MB DB, 50k MAU. 500 MB holds roughly 1M short posts with interactions.

---

## 2. System context

```mermaid
flowchart LR
  guest([Guest reader]) -->|browse, search| APP
  user([Signed-in user]) -->|post, laugh, share, save, report| APP
  you([You as admin / moderator]) -->|review queue| APP
  APP[[MISUH! Next.js app<br/>on Vercel]]
  APP --> SB[(Supabase<br/>Postgres · Auth · RLS · pg_cron)]
  SB -->|Google sign-in| google[Google OAuth]
  SB -->|OTP via SMTP| resend[Resend]
  APP -->|classify text| oai[OpenAI Moderation API<br/>free]
  APP -->|captcha| ts[Cloudflare Turnstile]
  APP --> obs[Sentry · PostHog]
```

---

## 3. Building blocks

```mermaid
flowchart TB
  subgraph Vercel
    subgraph Next["Next.js 15 app (single repo)"]
      pages[Public pages<br/>Home, Search, Yours, Laughed,<br/>Shared, Saved, Draft, Legal, /m/:id]
      adminpages[admin route group<br/>only for admin role]
      actions[Server Actions and Route Handlers<br/>business logic + validation]
      mw[middleware.ts<br/>session refresh + route guard]
    end
  end
  subgraph Supabase["Supabase (Singapore region)"]
    auth[Auth<br/>Email OTP + Google]
    db[(Postgres<br/>public schema + RLS)]
    rpc[SQL functions / RPC<br/>toggle_interaction, feed, search]
    cron[pg_cron<br/>trending, purge, reconcile]
  end
  pages --> actions
  adminpages --> actions
  actions -->|supabase-js with user session| db
  actions -->|service role key, server only| db
  actions --> rpc
  mw --> auth
  cron --> db
  actions --> oai[(OpenAI Moderation)]
```

| Piece | What it does | Why this choice |
|---|---|---|
| **Next.js 15 (App Router, TypeScript)** | All UI from Figma + server-side logic (Server Actions, Route Handlers) + admin pages | One codebase. Claude knows it very well. Deploys to Vercel with a git push |
| **Tailwind CSS + shadcn/ui** | Styling + accessible primitives (Dialog, DropdownMenu, Tabs, Accordion, Toast/Sonner) | Matches the Figma components 1:1 (menu, modal, tabs, accordion, toast). Accessibility comes built in |
| **Supabase Auth** | Email OTP (6-digit code) + Google OAuth, session cookies via `@supabase/ssr` | Email + Google sign-in with no auth code to write yourself. The email stays in `auth.users` |
| **Supabase Postgres + RLS** | All data. Policies enforce "only the owner can edit/delete" and "nobody can read emails" | Security lives in the database, so a bug in AI-generated UI code cannot leak data |
| **SQL functions (RPC)** | Atomic actions: toggle laugh/save + counter, record share, feed with exclusions, search | One DB call per action, consistent counters |
| **pg_cron** | Scheduled jobs inside Postgres | No separate worker server needed |
| **OpenAI Moderation API** | Classifies post text (harassment, hate, violence/threat, self-harm, sexual/minors) | Free endpoint. Called from the publish action |
| **Resend** | Delivers the OTP emails (as Supabase custom SMTP) | Supabase's built-in email is heavily rate-limited and not meant for production. Resend Free = 3,000/month, 100/day |
| **Cloudflare Turnstile** | Bot check on sign-in (supported natively by Supabase Auth) | Free, privacy-friendly |
| **Vercel** | Hosting, a preview deploy for every branch | Zero config for Next.js |

**What was removed vs v1.0 and why:** the separate NestJS API became Server Actions. Redis/BullMQ became Postgres functions + pg_cron. The separate worker became pg_cron + sync moderation. The separate admin app became an `/admin` route group protected by role. Custom auth became Supabase Auth. Terraform/GCP became the Vercel + Supabase dashboards. The custom identity schema became `auth.users` (Supabase-managed) vs `public.profiles`.

---

## 4. Key flows

### 4.1 Sign in with email (OTP)

```mermaid
sequenceDiagram
  participant B as Browser
  participant N as Next.js
  participant S as Supabase Auth
  participant R as Resend
  B->>N: email + Turnstile token
  N->>S: signInWithOtp(email, captchaToken)
  S->>R: send 6-digit code (custom SMTP)
  R-->>B: email with code
  B->>N: enter code
  N->>S: verifyOtp(email, code)
  S-->>N: session (cookie via supabase ssr)
  N->>N: DB trigger already created profile with generated username
  N-->>B: redirect to home (or welcome if new)
```

Google: `signInWithOAuth({ provider: 'google' })`. A DB trigger on the `auth.users` insert creates `public.profiles` with a **generated** username and a preset avatar. The Google name and photo are never copied.

### 4.2 Publish a misuh (Server Action `createPost`)
1. Get the user from the session. Reject if missing or suspended.
2. Validate with Zod: 1–500 characters after trim.
3. Rate limit: the user's post count in the last hour must be < 10 (`posts_last_hour()` SQL function).
4. **Layer 1 rules** (regex in TypeScript): phone numbers, NIK, emails, addresses → return error `CONTENT_BLOCKED`, and the composer keeps the text.
5. **Layer 2:** call OpenAI Moderation (`omni-moderation-latest`, timeout 3 s).
   - High score on `sexual/minors`, `violence`, `self-harm/intent` or `hate/threatening` → insert with `status='auto_hidden'` and create a `moderation_flags` row.
   - Medium → insert `published` + flag.
   - API error/timeout → insert `published` + flag `source='moderation_unavailable'` (review later).
6. Insert the post. Delete the draft if `draftId` is given. `revalidatePath('/')`. Return the post → toast "Misuh created".

### 4.3 Laugh / Save
Client → Server Action → `rpc('toggle_interaction', { p_post_id, p_kind })`. The function inserts or deletes in `post_interactions` and updates `posts.<kind>_count` in one transaction, then returns the new counts. The UI updates optimistically.

### 4.4 Share
`navigator.share()` or the clipboard, then `rpc('record_share', { p_post_id })` (insert-once). Copy link from the `•••` menu does not record a share.

### 4.5 Trending
`pg_cron` runs every 10 minutes: `update posts set trending_score = ...` for posts younger than 7 days. Search on the Trending tab orders by it.

---

## 5. Security model in one table

| Layer | Protects against |
|---|---|
| RLS policies on every table | AI-generated code querying something it shouldn't. Users editing other users' data |
| `auth.users` is never exposed by the API (Supabase default) + `profiles` holds no email | Email ↔ pseudonym leak |
| `SUPABASE_SERVICE_ROLE_KEY` used only in server files (`import 'server-only'`) | The bypass key reaching the browser |
| Zod validation in every Server Action | Bad input |
| Rate limit checks in SQL / actions | Spam |
| Turnstile on sign-in | Bot sign-ups |
| Plain-text rendering, no `dangerouslySetInnerHTML` | XSS |

Details: `04-security-privacy-moderation.md`.

---

## 6. Decisions (ADR summary)

| ADR | Decision | Rationale |
|---|---|---|
| 001 | Next.js + Supabase, single repo | Least to learn and run for a solo builder. Widely used, so AI help is accurate |
| 002 | Business logic in Server Actions, atomic DB work in SQL functions | Keeps logic close to the UI, while RLS + functions guarantee consistency |
| 003 | Postgres full-text + `pg_trgm` for search | No extra service |
| 004 | Sync moderation call in the publish action | No queue/worker. OpenAI Moderation is fast and free |
| 005 | Admin inside the same app (`/admin`, role check via `profiles.role`) | One deploy. You are the only moderator at first |
| 006 | Supabase region Singapore (`ap-southeast-1`) | Nearest region to Indonesia. Disclose the cross-border transfer in the Privacy Policy |
| 007 | Free tiers during build/beta, then upgrade only what launch needs | Matches the budget. See `06-infrastructure-devops.md` for the upgrade triggers |

---

## 7. When to outgrow this setup
More than ~50k MAU, DB > 400 MB, or more moderation than one person can review → move to Supabase Pro, consider a queue for moderation (Supabase Queues / Edge Functions), and recruit moderators. The data model and the API contract stay the same.
