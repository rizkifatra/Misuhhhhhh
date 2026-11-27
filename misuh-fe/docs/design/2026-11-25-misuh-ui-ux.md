# MISUH! UI (local, mock data) - UX spec
Date: 2026-11-25
Product spec: docs/misuh-prd.md (v2.0)
Design source: Figma file `2`, page `UI` (node 14:5), 33 frames
Surfaces: multi-screen-ui
Scope of this build: front-end only, running locally with mock data in memory. No Supabase, no real sign-in, no real email. Every action works against the in-memory mock store and resets on reload.

## Surfaces enumerated
- Guest Home (Figma "Landing"): sign-in panel on the left, public feed read-only.
- Sign-in gate (Figma "Interact features"): blur over the feed, focus moves to the email field when a guest tries to Laugh/Share/Save or open New misuh.
- Email code step (design gap G-2): enter a 6-digit code. Mock accepts any 6 digits.
- Welcome / pseudonym (design gap G-3): shows the generated username, a shuffle button, an 18+ checkbox.
- Home feed, signed in (Figma "Have account", "Show More").
- Post menu (Figma "More", "Yours - More", "Draft - more").
- Post detail right panel (Figma "Misuh detail"), with Laugh / Shared / Saved accordions.
- Composer modal (Figma "New misuh", "New misuh - filled").
- Save-to-draft dialog (Figma "New misuh - close").
- Yours, Laughed, Shared, Saved, Draft lists + their empty states (Figma frames of the same names).
- Legal (Figma "Legal"): Terms and Privacy columns. Content is placeholder text, labelled as such.
- Search dropdown + results Trending/User (Figma "Search - Clicked / Typing / Result Trending / Result User").
- Report dialog (design gap G-1).
- Delete confirmation for own post (design gap G-9).
- Account menu with Log out (design gap G-4, minimal).
- Toasts: Misuh created, Misuh drafted, Link copied, Post has been hidden, Post has been deleted, Draft has been deleted, Report sent.

## User flows
### Flow 1 - Guest tries to interact
1. Enter at Guest Home.
2. Click Laugh on any post.
3. Gate: feed blurs, focus lands in the email field.
4. Type email, press "Continue with email" → Email code step → type 6 digits → Welcome → Home (signed in).
Failure path: invalid email shows "Enter a valid email, like nama@email.com" under the field and keeps focus there. A code shorter than 6 digits shows "Enter the 6-digit code from your email". Esc closes the gate and returns to the feed.

### Flow 2 - Post a misuh
1. Enter at Home. Press "New misuh".
2. Composer opens, focus in the text area. Button disabled while empty.
3. Type, press "New misuh". Modal closes, post appears at top, toast "Misuh created".
Failure path: text over 500 characters shows "Max 500 characters. Shorten it a bit" and the button stays disabled. A phone number or 16-digit number in the text shows "Remove phone numbers or ID numbers before posting" and the text is kept. A simulated network failure (mock toggle) shows "Couldn't post. Your text is still here, try again".

### Flow 3 - Close composer and keep a draft
1. Composer has text. Press × or Esc.
2. Dialog "Save to draft?" with "Save" and "Don't save".
3. Save → go to Draft, toast "Misuh drafted". Don't save → text discarded.
4. Click a draft → composer opens with the text. Publishing removes the draft.
Failure path: empty composer closes without the dialog. Esc on the dialog returns to the composer with text intact.

### Flow 4 - React, save, share
1. Click Laugh / Save: icon fills, count updates.
2. Click Share: native share sheet where supported, otherwise copy link + toast "Link copied". Share count increases once per user.
Failure path: clipboard blocked → toast "Couldn't copy. Select the link and copy it manually" with the URL shown.

### Flow 5 - Manage own posts
1. Yours → ••• → Copy link / Hide / Delete.
2. Hide → toast "Post has been hidden", post stays in Yours with a "Hidden" label and an "Unhide" item in its menu.
3. Delete → confirmation "Delete this misuh? This can't be undone." with "Delete misuh" / "Keep it" → toast "Post has been deleted".
Failure path: Esc on the confirmation keeps the post.

### Flow 6 - Not interested and Report
1. Other's post ••• → Not interested → post leaves the feed, toast "Post has been hidden".
2. ••• → Report → choose a reason → optional note → "Send report" → toast "Report sent. We'll review it".
Failure path: "Send report" disabled until a reason is chosen.

### Flow 7 - Search
1. Focus search → dropdown with recent searches and suggested users.
2. Type → live user suggestions, × clears.
3. Enter → results with Trending / User tabs.
Failure path: no results → "No misuh matches \"<q>\". Try another word." / "No users named \"<q>\"."

## State matrix
| Surface | Empty | Loading | Error | Success | Permission-denied | Offline |
|---|---|---|---|---|---|---|
| Home feed | "No misuh yet. Be the first to let it out." + New misuh button | 4 skeleton cards shaped like PostCard, `aria-busy` | "Couldn't load misuh. Check your connection and try again." + Retry | Post list | N/A - feed is public | Same as Error, with "You're offline" title |
| Guest Home | Same as Home feed | Same as Home feed | Same as Home feed | Feed + sign-in panel | N/A - public | Same as Home feed |
| Sign-in gate | N/A - always shown with a field | Button shows "Sending code…" and is disabled | Field error text under the field | Moves to Email code step | N/A | "You're offline. Connect to sign in." |
| Email code step | N/A - field shown | "Checking…" disabled button | "That code didn't work. Check your email or resend." | Moves to Welcome | N/A | Same offline line |
| Welcome | N/A | Shuffle shows inline "…" | "Couldn't load a new name. Try shuffle again." | Home | N/A | Same offline line |
| Post detail | N/A - only opened from a post | Skeleton in the panel | "This misuh isn't available anymore." | Post + accordions | N/A | Error copy |
| Detail accordions | "No laughs yet" / "No shares yet" / "No saves yet" | 2 skeleton rows | "Couldn't load this list. Retry" | User rows | Guests see counts only, list says "Sign in to see who" | Error copy |
| Composer | Button disabled, placeholder "Type here" | Button "Posting…" disabled | Inline error under the text, text kept | Toast "Misuh created" | Guests never reach it (gate) | "You're offline. Your text is kept." |
| Save-to-draft dialog | N/A | "Saving…" | "Couldn't save the draft. Try again." | Toast "Misuh drafted" | N/A | Error copy |
| Yours | "You haven't posted yet. Your misuh will show up here." + New misuh | Skeletons | Error + Retry | List with Hidden labels | Guest → gate | Error copy |
| Laughed | Figma: "Laughed empty" / "Nothing funny enough to make you laugh. Yet" | Skeletons | Error + Retry | List | Guest → gate | Error copy |
| Shared | Figma: "Shared empty" / "Sharing isn't scaring" | Skeletons | Error + Retry | List | Guest → gate | Error copy |
| Saved | Figma: "Saved empty" / "Your save list is in its minimalist era" | Skeletons | Error + Retry | List | Guest → gate | Error copy |
| Draft | Figma: "Draft empty" / "No words waiting to be told" | Skeletons | Error + Retry | List | Guest → gate | Error copy |
| Legal | N/A - static | N/A - static | N/A - static | Two columns | N/A | N/A - static, bundled |
| Search dropdown | No recent searches: shows suggested users only | "Searching…" row | "Search isn't working right now." | Suggestions | N/A - public | Error copy |
| Search results | Copy in Flow 7 failure path | Skeletons | "Search isn't working right now. Try again." | Tabs with results | N/A | Error copy |
| Report dialog | Send disabled until a reason is picked | "Sending…" | "Couldn't send the report. Try again." | Toast "Report sent. We'll review it" | Guest → gate | Error copy |
| Delete confirmation | N/A | "Deleting…" | "Couldn't delete. Try again." | Toast "Post has been deleted" | N/A - owner only | Error copy |
| Toasts | N/A | N/A | N/A | Visible 3 s, `role="status"` | N/A | N/A |

In this mock build, loading/error/offline states are reachable through a small "Dev states" switcher (only in development) so each can be reviewed.

## Information architecture
- Sidebar (desktop): Home, Yours, Laughed, Shared, Saved, More → Draft, Legal, Less. Primary button "New misuh". Account menu at the bottom (username + Log out).
- Guest: sidebar replaced by the sign-in panel. Legal stays reachable from the consent text.
- Top: logo (text "MISUH!", from Figma vector) left, search over the center column.
- Right column: post detail when a post is selected, otherwise empty (as in Figma).
- Mobile (< 768 px, not in Figma, design gap G-7): top bar (logo + search button), bottom bar with Home, Yours, New misuh, Saved, More. More opens a sheet with Laughed, Shared, Draft, Legal, Log out. Detail opens as a full page. Composer is full-screen.

## Cross-screen state handling
- Mock store (React context) holds posts, interactions, drafts, hidden posts, recent searches, signed-in user. It survives route changes and resets on page reload.
- The selected post (detail panel) is held in the URL (`?post=<id>`) so back/forward works.
- Composer text survives accidental route change through the save-to-draft dialog.

## Route / URL conventions
- `/` Home, `/yours`, `/laughed`, `/shared`, `/saved`, `/drafts`, `/legal`, `/search?q=&tab=trending|user`, `/welcome`, `/m/<shortId>` (single post page, used on mobile and for share links).
- Composer and dialogs are not routes (modal state).

## Voice and tone
Short, plain, a little playful in empty states (as Figma sets it), never jokey in errors. UI copy in English as designed.
- Error: "Couldn't post. Your text is still here, try again."
- Success: "Misuh created"
- Empty state: "Nothing funny enough to make you laugh. Yet"

## Accessibility targets
- WCAG level: AA.
- Keyboard flow: skip link → search → sidebar → feed → detail panel. Every post card: username, body (link to detail), Laugh, Share, Save, More. Arrow keys inside menus and tabs. Dialogs trap focus and close with Esc, focus returns to the trigger.
- Screen reader: Laugh/Save are toggle buttons (`aria-pressed`) named "Laugh, 2" / "Save, 2". Toasts announced via a polite live region. Feed loading uses `aria-busy`. Gate announces "Sign in to laugh, share or save".
- Motion: blur and toast transitions only, disabled under `prefers-reduced-motion`.
- Color independence: active Laugh/Share/Save use a filled icon shape, not only color. Errors carry text.
- Contrast: every text/background pair checked with the contrast script. Figma greys that fail 4.5:1 for real text (e.g., "Delete" menu item, placeholders) are lightened to the nearest passing value and logged.
- Targets: 44×44 px minimum on touch layouts. Desktop icon buttons keep the Figma look with a 32 px visual inside a 44 px hit area where it fits.

## Platform / harness constraints
- Next.js 15 App Router, TypeScript, Tailwind CSS, Radix primitives (Dialog, DropdownMenu, Tabs, Accordion) for accessible behaviour.
- Browsers: latest Chrome, Safari, Firefox; Chrome Android and Safari iOS.
- Breakpoints by content: single column < 768, rail + main 768–1279, three columns ≥ 1280 (Figma).
- Font: Figma file uses a sans; exact family to be read from Figma and loaded locally (no runtime third-party font request).
- Runs locally with `pnpm dev`, no environment variables needed.

## Non-goals
- Real authentication, database, moderation API, email.
- Public profile page behind User search results (shows "Profiles are coming soon" when clicked).
- Admin/moderation dashboard.
- Light theme (Figma is dark only; see open note in the approval question).
- Real Terms and Privacy text (placeholder, labelled).

## Approvals
UX spec approved - round 1 - 2026-11-25
- Gap screens (Report, code step, Welcome, delete confirm, log out, mobile layout): build as proposals in the Figma visual language, flagged for later Figma redraw.
- antislop mode: during (session).
