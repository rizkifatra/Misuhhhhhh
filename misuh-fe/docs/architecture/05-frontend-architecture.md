# MISUH! — Frontend Architecture (Web)

Next.js 15 (App Router) · TypeScript · Tailwind CSS · shadcn/ui · Supabase (`@supabase/ssr`) · Zod · Sonner (toasts) · lucide-react (icons)

> Solo builder edition: there is no separate API or monorepo. Server Components read data, Server Actions change data (see `03-api-spec.md`). Keep dependencies minimal so Claude Code stays accurate.

---

## 1. Layout grid (from Figma, 1440 px)

- Page margin 40 px. **3 columns × 440 px**, gutter 20 px (total 1360).
  - Column 1: sidebar (logo, nav, `+ New misuh`) or the guest sign-in panel.
  - Column 2: search bar (top, 28 px tall) + main list.
  - Column 3: post detail panel (only when a post is selected), otherwise empty.
- Top bar height 52 px (logo left, search centered over column 2).
- Dark theme only.

**Responsive (no designs yet, G-7). Proposed:**

| Breakpoint | Layout |
|---|---|
| ≥ 1280 | 3 columns as designed |
| 768–1279 | Icon-only sidebar rail + main column. Detail opens as a right drawer |
| < 768 | Top bar (logo + search icon), bottom tab bar (Home, Yours, + New, Saved, More), detail as a full page `/m/:id`, composer as a full-screen sheet |

---

## 2. Routes ↔ Figma frames

| Route | Figma frames | Rendering | Auth |
|---|---|---|---|
| `/` | Landing, Interact features, Have account, Show More, More, Copy link, Not interested, Misuh created | SSR first page + CSR infinite scroll | Guest/User |
| `/?post=:id` (desktop) · `/m/:id` (share link, mobile) | Misuh detail | SSR (OG tags, `noindex`) | Guest/User |
| `/search?q=&tab=` | Search – Clicked / Typing / Result Trending / Result User | CSR | Guest/User |
| `/yours` | Yours, Yours – More / copy link / hide / delete | CSR | User |
| `/laughed` | Laughed, Laughed – Empty | CSR | User |
| `/shared` | Shared, Shared – Empty | CSR | User |
| `/saved` | Saved, Saved – Empty | CSR | User |
| `/drafts` | Draft, Draft – more, Draft – Empty, Misuh drafted | CSR | User |
| `/legal` | Legal | SSG (rebuilt on publish) | Public |
| `/welcome` | *(G-3 onboarding, to design)* | CSR | New user |
| `/auth/verify` | *(G-2 email step 2, to design)* | CSR | Guest |
| Composer | New misuh, New misuh – filled, New misuh – close | Modal (parallel route `@modal`) | User |

Protected routes are guarded in `middleware.ts` (redirect guests to `/`, with the sign-in panel focused).

---

## 3. Component tree

```
app/
  layout.tsx                ← <AppShell>
  (main)/
    page.tsx                ← Home
    yours/ laughed/ shared/ saved/ drafts/ legal/ search/
    @detail/(.)m/[id]/      ← intercepted route → right panel on desktop
    @modal/compose/         ← composer modal
  m/[id]/page.tsx           ← standalone share page

components/
  shell/   AppShell, TopBar(Logo, SearchBox), Sidebar(NavItem, MoreToggle, NewMisuhButton),
           GuestAuthPanel(EmailField, ContinueWithEmail, ContinueWithGoogle, ConsentText)
  post/    PostCard(Avatar, Username, RelativeTime, PostBody[clamp=2], ActionBar, PostMenu)
           ActionBar(LaughButton, ShareButton, SaveButton)   ← icon outline/filled + count (hidden when 0)
           PostMenu(variant: "other" | "own" | "draft")     ← Copy link · Not interested · Report | Copy link · Hide · Delete | Delete
           PostDetailPanel(PostCard[expanded], InteractionAccordion × 3)
  compose/ ComposerModal, SaveDraftDialog
  search/  SearchDropdown(RecentItem, UserSuggestion), SearchTabs(Trending, User), UserRow
  report/  ReportDialog                                     ← G-1
  feedback/ Toast(icon + text), EmptyState(icon, title, subtitle), BlurOverlay, Skeletons
  list/    InfinitePostList(queryKey, fetcher, emptyState)
```

**Toast copy (from Figma):** "Misuh created", "Misuh drafted", "Link copied", "Post has been hidden", "Post has been deleted", "Draft has been deleted". Position: bottom center of column 2. Auto-dismiss after 3 s. `role="status"`.

**Empty states (from Figma):**

| List | Title | Subtitle |
|---|---|---|
| Laughed | Laughed empty | Nothing funny enough to make you laugh. Yet |
| Shared | Shared empty | Sharing isn't scaring |
| Saved | Saved empty | Your save list is in its minimalist era |
| Draft | Draft empty | No words waiting to be told |

---

## 4. State & data fetching

| State | Where |
|---|---|
| Server data (first page of feed, lists, detail) | Server Components call data functions (`src/data/*`) |
| Next pages (infinite scroll) | Client component `InfinitePostList` calls a Server Action `loadMore(cursor)` when the sentinel is visible (IntersectionObserver) |
| Laugh / Save counts and active state | `useOptimistic` in `ActionBar` + Server Action |
| Session / me | Server Component `getMe()` in the root layout → passed down as props / a small React context |
| UI state (sidebar More/Less, modal open) | Local `useState`. Toasts with Sonner |
| Composer text (unsaved) | Component state, mirrored to `sessionStorage` every 1 s as a crash guard (never lose text). Cleared on publish, Save to draft or Don't save |
| Guest recent searches | `localStorage` (max 10), try/catch wrapped |

**Optimistic updates:** Laugh, Save, Not interested and Hide update the UI immediately and roll back with an error toast on failure. Share records after the share sheet resolves. Delete removes the item optimistically.

**Guest gate:** `useRequireAuth(action)` wraps interaction handlers. For guests it sets `authGateActive` → the `BlurOverlay` covers columns 2–3 and focus moves to the EmailField (Figma "Interact features"). Escape or a click outside closes it.

**Share:**
```ts
async function share(post) {
  const url = `${location.origin}/m/${post.shortId}`;
  const native = typeof navigator.share === 'function';
  if (native) { try { await navigator.share({ url, text: excerpt(post.body) }); } catch { return; } }
  else { await navigator.clipboard.writeText(url); toast('Link copied'); }
  await recordShare(post.id, native ? 'native' : 'clipboard'); // Server Action
}
```

---

## 5. Design tokens (to extract in Figma Dev Mode; values below are approximations from the screenshots)

The Figma file has no published variables. Define these in `tailwind.config.ts` and replace them with the exact values during build:

| Token | Approx. | Use |
|---|---|---|
| `bg.base` | `#111111` | Page background |
| `bg.surface` | `#161616` | Cards, search field, panels |
| `bg.elevated` | `#1E1E1E` | Menus, modals, active nav item |
| `border.subtle` | `#1F1F1F` | Card dividers |
| `text.primary` | `#FFFFFF` | Usernames, body, active nav |
| `text.secondary` | `#8A8A8A` | Time, inactive nav, empty-state subtitles |
| `text.disabled` | `#5A5A5A` | Placeholder, Delete (menu) |
| `accent.inverse` | `#FFFFFF` bg / `#111111` text | Primary buttons (New misuh, Continue with email, Save, toast) |
| Radius | 4 px (buttons, cards) | |
| Type | Sans, 13–14 px body, 12 px meta, semibold usernames | |
| Icons | 16–18 px line icons. Filled variant = active (Laugh, Share, Save, nav) | |

Check contrast for `text.secondary` and `text.disabled` on `bg.base` against WCAG AA (4.5:1). `#5A5A5A` on `#111111` fails, so it should be used only for decorative or disabled text.

---

## 6. Accessibility
- Icon buttons: `aria-label="Laugh, 2"` with `aria-pressed` for toggles.
- Modals (composer, save-to-draft, report): focus trap, `Esc` closes. Close on a filled composer triggers SaveDraftDialog.
- Menus: `role="menu"`, arrow-key navigation.
- Post cards: an `<article>` with a heading (the username). Truncated text has a "Read more" link to the detail view.
- Respect `prefers-reduced-motion` for the blur and toast animations.

---

## 7. Performance budget
- JS ≤ 150 KB gzipped on first load for `/`. Fonts self-hosted with `font-display: swap`.
- Feed page size 20, prefetch the next page at 70% scroll. Virtualize after 200 items.
- Images: SVG avatar presets only (no user uploads).

---

## 8. Repository layout (single Next.js app)

```
misuh/
  CLAUDE.md                 ← instructions for Claude Code (template in docs)
  docs/                     ← this documentation pack (PRD, architecture)
  supabase/
    migrations/             ← all SQL (tables, RLS, functions, cron)
    seed.sql                ← avatars, username word lists, demo posts
  content/legal/            ← terms.mdx, privacy.mdx
  public/avatars/           ← a1.svg … a24.svg
  src/
    app/
      (main)/               ← Home, yours, laughed, shared, saved, drafts, legal, search
      (main)/@detail/       ← intercepted /m/[id] → right panel
      (main)/@modal/compose ← composer modal
      m/[shortId]/          ← standalone share page
      admin/                ← moderation pages (admin only)
      auth/callback/route.ts
      welcome/
    actions/                ← Server Actions (posts, interactions, drafts, search, account, admin)
    data/                   ← server-only read functions
    components/             ← shell/, post/, compose/, search/, report/, feedback/, ui/ (shadcn)
    lib/
      supabase/{server,client,admin}.ts
      moderation/{rules,openai}.ts
      validation.ts         ← Zod schemas
      database.types.ts     ← generated by Supabase CLI
  tests/e2e/                ← Playwright
```
Tooling: pnpm, ESLint + Prettier, Vitest (rules + validation), Playwright (E2E journeys).
