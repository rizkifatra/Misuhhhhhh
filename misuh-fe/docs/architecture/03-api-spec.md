# MISUH! — Application Contract (Server Actions & Data Functions)

In the solo stack there is no separate REST API. The UI calls:
- **Server Actions** (`src/actions/*.ts`, `'use server'`) for everything that changes data.
- **Data functions** (`src/data/*.ts`, `import 'server-only'`) used by Server Components to read data.
- **Supabase RPC** (SQL functions) for atomic DB work.
- One **Route Handler** for the Google OAuth callback (`/auth/callback`).

Every action validates its input with Zod, gets the user from `supabase.auth.getUser()`, and returns a typed result:

```ts
type ActionResult<T> = { ok: true; data: T } | { ok: false; error: { code: ErrorCode; message: string } };
type ErrorCode = 'VALIDATION_FAILED' | 'UNAUTHENTICATED' | 'ACCOUNT_SUSPENDED' | 'FORBIDDEN'
  | 'NOT_FOUND' | 'USERNAME_TAKEN' | 'CONTENT_BLOCKED' | 'RATE_LIMITED';
```

Error messages are user-facing and short. Example: `RATE_LIMITED` → "Terlalu banyak misuh. Coba lagi nanti."

**Access legend:** 🌐 guest OK · 👤 signed-in · ✋ owner · 🛡 admin

---

## 1. Shared types

```ts
type PublicPost = {
  id: string;            // uuid (internal, used by actions)
  shortId: string;       // used in share URLs /m/:shortId
  body: string;
  createdAt: string;
  author: { username: string; avatarKey: string };   // never email, never real name
  counts: { laugh: number; share: number; save: number };
  viewer: { laughed: boolean; shared: boolean; saved: boolean; isOwner: boolean } | null; // null for guests
};
type OwnPost = PublicPost & { status: 'published' | 'hidden_by_owner' | 'auto_hidden' | 'removed' };
type PublicUser = { username: string; avatarKey: string };
type Page<T> = { items: T[]; nextCursor: string | null };   // cursor = base64(createdAt|id), page size 20
```

---

## 2. Auth & Account

| Function | Access | Behaviour |
|---|---|---|
| `startEmailSignIn({ email, captchaToken })` | 🌐 | `supabase.auth.signInWithOtp({ email, options: { captchaToken, shouldCreateUser: true } })`. Always returns ok (no account enumeration) |
| `verifyEmailCode({ email, code })` | 🌐 | `verifyOtp({ email, token: code, type: 'email' })` → session cookie → `{ isNew }` |
| `signInWithGoogle()` | 🌐 | `signInWithOAuth({ provider: 'google', options: { redirectTo: <origin>/auth/callback } })` |
| `GET /auth/callback` (route) | 🌐 | `exchangeCodeForSession(code)` → redirect `/` or `/welcome` |
| `signOut()` | 👤 | `supabase.auth.signOut()` |
| `getMe()` (data) | 👤 | `{ username, avatarKey, role, status }`. **No email** |
| `updateProfile({ username?, avatarKey? })` | 👤 | Validates: 3–24 characters, allowed chars, not offensive, unique, not similar to the email local-part (checked server-side with the service role) |
| `suggestUsernames()` | 👤 | 5 options from `generate_username()` |
| `deleteAccount({ confirm: 'HAPUS' })` | 👤 | Marks the profile `deleted`, soft-deletes posts, then `auth.admin.deleteUser(id)` (service role). Interactions cascade |

## 3. Feed & Posts

| Function | Access | Behaviour |
|---|---|---|
| `getFeed({ cursor })` (data) | 🌐 | `rpc('feed', { p_cursor })`: published posts, newest first, minus the viewer's not-interested posts and suspended authors |
| `getPost(shortId)` (data) | 🌐 | Detail panel + `/m/:shortId` |
| `getInteractionUsers({ postId, kind, cursor })` (data) | 🌐* | `PublicUser[]` for the Laugh / Shared / Saved accordions. *If the feature flag `interaction_list_visibility = 'author_only'`, only the author gets the list |
| `createPost({ body, draftId? })` | 👤 | See flow 01-architecture §4.2. Returns `PublicPost` |
| `hidePost(postId)` / `unhidePost(postId)` | ✋ | status ↔ `hidden_by_owner` |
| `deletePost(postId)` | ✋ | status `deleted`, `deleted_at = now()` |

## 4. Interactions

| Function | Access | Behaviour |
|---|---|---|
| `toggleLaugh(postId)` | 👤 | `rpc('toggle_interaction', { p_post_id, p_kind: 'laugh' })` → `{ counts, active }` |
| `toggleSave(postId)` | 👤 | same with `'save'` |
| `recordShare(postId, channel)` | 👤 | `rpc('record_share')`, insert-once |
| `markNotInterested(postId)` / `undoNotInterested(postId)` | 👤 | insert / delete in `not_interested` |
| `reportPost({ postId, reason, context? })` | 👤 | reason ∈ `pii, harassment, threat, hate, minor_sexual, spam, self_harm, other`. Context ≤ 500. Duplicates ignored. Three distinct reporters within 1 h → post becomes `auto_hidden` + a flag |

## 5. Personal lists (data, 👤)

| Function | Returns |
|---|---|
| `getMyPosts({ cursor })` | `Page<OwnPost>` (Yours, including hidden/under-review/removed with badges) |
| `getMyLaughed / getMyShared / getMySaved({ cursor })` | `Page<PublicPost>` ordered by action time. Posts that are no longer visible are skipped |

## 6. Drafts (👤 / ✋)

| Function | Behaviour |
|---|---|
| `getDrafts()` | `[{ id, body, updatedAt }]` newest first |
| `saveDraft({ id?, body })` | Create or update (max 50) → toast "Misuh drafted" |
| `deleteDraft(id)` | → toast "Draft has been deleted" |

## 7. Search (🌐)

| Function | Behaviour |
|---|---|
| `searchSuggest(q)` | `{ recent: string[], users: PublicUser[] }`. Empty `q` → recent searches + recommended users (authors of top trending posts) |
| `searchPosts({ q, cursor })` | Trending tab: `search_tsv @@ websearch_to_tsquery('simple', q)` order by `trending_score desc, created_at desc`. Excludes not-interested posts |
| `searchUsers({ q, cursor })` | User tab: `username % q` or `ilike q%`, ordered by similarity |
| `saveSearch(q)` / `clearSearchHistory()` | Signed-in: DB. Guests: `localStorage` |

`q` is 1–64 characters.

## 8. Legal (🌐)
Static MDX files in `content/legal/terms.mdx` and `privacy.mdx`, rendered at `/legal`. The version string (`2026`) is stored in `profiles.terms_version` at sign-up.

## 9. Admin (🛡, pages under `/admin`, checked with `is_admin()`)

| Function | Behaviour |
|---|---|
| `getQueue({ type: 'flags' \| 'reports' })` | Open items sorted by severity, then age |
| `moderatePost({ postId, action, reason })` | approve / hide / remove / restore + a `moderation_actions` row |
| `moderateUser({ userId, action, days?, reason })` | suspend / unsuspend |
| `revealEmail({ userId, justification })` | Service role reads `auth.users.email`. Always logged. Use only for legal requests |

## 10. Rate limits

| Action | Limit | Where enforced |
|---|---|---|
| Email OTP | Supabase Auth built-in limits + Turnstile | Supabase dashboard → Auth → Rate Limits |
| `createPost` | 10 / hour, 50 / day per user | SQL count in the action |
| Interactions | 120 / min per user | Simple per-user counter table, or accept as-is during beta |
| `reportPost` | 20 / day per user | SQL count |
| `saveDraft` | 60 / hour, max 50 drafts | SQL count |
| Guest reads | Vercel's built-in DDoS protection. Add Cloudflare in front later if needed | — |
