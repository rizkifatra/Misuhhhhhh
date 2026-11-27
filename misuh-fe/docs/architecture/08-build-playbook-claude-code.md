# MISUH! — Build Playbook with Claude Code

A step-by-step guide for building MISUH! as a designer with basic coding skills. Follow the phases in order. Each step is one prompt (or a small conversation) in Claude Code.

---

## 1. One-time setup on your laptop

1. Install **Node.js LTS**, **pnpm** (`npm i -g pnpm`), **Git**, and the **Supabase CLI** (`brew install supabase/tap/supabase` on macOS).
2. Install **Claude Code** and sign in.
3. Create an empty folder `misuh`, open a terminal there, and run `git init`.
4. Copy this documentation pack into `misuh/docs/` (PRD, gap analysis, architecture files).
5. Copy `CLAUDE.md` (template in this pack) into the root `misuh/CLAUDE.md`. Claude Code reads it automatically every session.
6. Create `.env.local` yourself and paste the keys there. **Do not paste secret keys into the chat.**

---

## 2. How to work with Claude Code (rules that save you days)

| Rule | Why |
|---|---|
| **One slice per session**: one screen or one feature at a time | Small changes are easy to check and undo |
| **Start every task with "read the relevant docs first"** and name the file (e.g., `docs/architecture/03-api-spec.md §4`) | Claude follows the plan instead of inventing one |
| **Ask for a plan before code**: "Explain your plan in simple Indonesian, then wait for my OK" | You catch wrong directions early, even without reading code |
| **Commit after every working step**: "commit with a clear message" | `git` is your undo button. If something breaks: "revert to the last commit" |
| **Paste the exact error** (terminal or browser console) and say what you clicked | Claude debugs much faster with the real error text |
| **Show the Figma frame**: share the screenshot or the Figma link of the frame you are building | Claude can match the design. The Figma MCP can be connected to Claude Code as well |
| **Never accept "I disabled RLS to make it work"** | RLS is what keeps emails and drafts private |
| **Ask for a self-review at the end of each phase** (prompt in §5) | A cheap second pair of eyes |
| **When stuck for more than 30 min**: start a fresh session, describe the problem from scratch | Long sessions drift |

---

## 3. Phase-by-phase prompts

Copy the prompts below and adjust them as needed. Each assumes `CLAUDE.md` and `docs/` are in the repo.

### Phase 1: Skeleton
```
Read CLAUDE.md, docs/architecture/05-frontend-architecture.md and docs/misuh-prd.md §7.
Set up the project: Next.js 15 App Router + TypeScript + Tailwind + shadcn/ui + pnpm,
ESLint, Prettier, Vitest. Follow the repository layout in 05 §8.
Add the design tokens from 05 §5 to Tailwind. Dark theme only.
Explain your plan first in simple Indonesian and wait for my OK.
```
```
Build the AppShell from the Figma frame "Have account": top bar (logo MISUH!, search box
centered over column 2), left sidebar (Home, Yours, Laughed, Shared, Saved, More → Draft,
Legal, Less; button "+ New misuh"), 3-column grid 440/20/440/20/440 at 1440px.
Use mock data for 10 PostCards (avatar, username, "1h", body clamped to 2 lines,
Laugh/Share/Save icons with counts hidden when 0, ••• menu). No database yet.
```
```
Deploy to Vercel: tell me step by step what to click. Then commit.
```

### Phase 2: Database + Auth
```
Read docs/architecture/02-data-model.md fully. Create Supabase migrations for:
extensions, profiles (+ generate_username with an Indonesian word list, + trigger),
posts, post_interactions, drafts, not_interested, reports, moderation_flags,
moderation_actions, search_history, the public_profiles view, RLS policies from §4,
indexes from §5. Do NOT run anything against production. Show me the SQL file list first.
```
```
Push the migrations to my misuh-dev project and generate TypeScript types.
Then write a SQL test script that proves: user A cannot read user B's drafts, and nobody
can read auth.users emails through the API. Tell me how to run it in the SQL editor.
```
```
Implement sign-in following docs/architecture/03-api-spec.md §2 and 01 §4.1:
- Guest layout = the Figma "Landing" frame (left panel: Welcome, email field,
  Continue with email, Continue with Google, consent text with links to /legal)
- Email OTP with a 6-digit code + Turnstile; a second step screen to enter the code
- Google via Supabase OAuth + /auth/callback route
- middleware.ts refreshes the session and protects /yours /laughed /shared /saved /drafts /admin
- Guest clicking Laugh/Share/Save → blur overlay + focus the email field (Figma "Interact features")
- /welcome page for new users: shows the generated username, a "shuffle" button using
  suggestUsernames, an 18+ checkbox, and a one-line anonymity tip
- Logout in an account menu
```

### Phase 3: Core loop
```
Read 01 §4.2 and 04 §4. Implement createPost as a Server Action with Zod validation,
the rate limit, Layer 1 regex rules (src/lib/moderation/rules.ts with unit tests),
and OpenAI moderation (src/lib/moderation/openai.ts, server-only, 3s timeout, thresholds
from 04 §4). Then build the composer modal from the Figma "New misuh" frames:
button disabled when empty, text kept on error, toast "Misuh created".
```
```
Replace the mock feed with real data: rpc feed with cursor pagination and infinite scroll,
excluding not_interested posts. Then Laugh and Save with useOptimistic + the
toggle_interaction RPC, and Share per 05 §4 (navigator.share or clipboard + recordShare).
```
```
Build the post detail right panel (Figma "Misuh detail"): full text, action bar,
accordions Laugh/Shared/Saved with paginated usernames. Add /m/[shortId] as a standalone
page with OG meta tags and noindex.
```

### Phase 4: My stuff
```
Build Yours, Laughed, Shared, Saved, Draft pages from the Figma frames, including the
empty states (exact copy in 05 §3) and these menus/toasts:
- other's post: Copy link ("Link copied"), Not interested ("Post has been hidden"), Report
- own post: Copy link, Hide ("Post has been hidden"), Delete with a confirm dialog
  ("Post has been deleted"); hidden posts show a "Hidden" badge + Unhide
- draft: Delete ("Draft has been deleted"); clicking a draft opens the composer pre-filled
- closing a non-empty composer shows "Save to draft?" with Save / Don't save
```

### Phase 5: Search
```
Implement search per 03 §7 and the Figma Search frames: dropdown with recent searches +
user suggestions, live suggestions while typing, clear button, results page with
Trending/User tabs. Add the pg_cron trending job from 02 §6.
```

### Phase 6: Safety + Admin
```
Build the Report dialog (reasons from 03 §4), the /admin area (admin role only):
queue of flags and reports sorted by severity, post detail with actions
approve/hide/remove/restore + a mandatory reason, suspend/unsuspend user. Add the critical-flag
email alert via Supabase Database Webhook → route → Resend. Add account deletion
(type HAPUS to confirm) and the /legal page from MDX files.
```

### Phase 7: Polish
```
Make the layout responsive per 05 §1 (mobile: single column, bottom tab bar, composer
full-screen, detail as /m/[shortId]). Then do an accessibility pass per 05 §6.
```
```
Add Sentry and PostHog per 04 §2 (no PII, no post text). Then write Playwright E2E tests
for the journeys in docs/architecture/08-build-playbook-claude-code.md §6.
```

---

## 4. Checking the work without reading code

| Check | How |
|---|---|
| Does it match Figma? | Open the Vercel preview and the Figma frame side by side. Screenshot both and ask Claude "list the visual differences and fix them" |
| Does it work? | Use 2 browsers (normal + incognito) as 2 different users |
| Is data private? | Run the SQL test script from Phase 2 after every migration |
| Is anything leaking? | In the browser DevTools → Network, click a feed request and search the response for "@" (no emails should appear) |
| Did it break something else? | `pnpm test` and `pnpm e2e` before merging |

---

## 5. Review prompts (use at the end of each phase)

```
Act as a senior security reviewer. Review all changes since <commit/branch> for:
RLS gaps, secrets exposure, service-role key usage outside server-only files,
email or Google profile data reaching the client, missing Zod validation,
missing rate limits. Explain any problem in simple Indonesian and propose fixes.
```
```
Compare what we built in this phase with docs/misuh-prd.md and the Figma frames list in
docs/00-figma-vs-prd-gap-analysis.md §1. List anything missing or different.
```

---

## 6. P0 E2E journeys (Playwright)
1. Guest sees the feed → clicks Laugh → blur + email focus.
2. Sign in (test OTP via Supabase local Inbucket or a test user) → `/welcome` → Home.
3. Compose → publish → "Misuh created" → post at the top of the feed and in Yours.
4. Compose → close → Save to draft → Draft list → reopen → publish → draft gone.
5. Laugh/Save toggle → counts change → appear in Laughed/Saved → toggle off removes them.
6. Share (clipboard) → "Link copied" → share count +1 once → appears in Shared.
7. Not interested → post gone from this user's feed only.
8. Hide own post → gone for others, "Hidden" in Yours → Unhide. Delete → gone.
9. Search → Trending and User tabs return results.
10. A post with a phone number is blocked and the text is kept.
11. Report → appears in `/admin` → remove → the author sees "Removed".
12. Delete account → signed out, posts gone.
