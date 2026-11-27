# MISUH! UI prototype (local, mock data)

Front-end only. Built from the Figma file "2" (page UI). No database or real sign-in yet: all data is in memory and resets on reload.

## Run it on your Mac

1. Install Node.js 20 or newer (https://nodejs.org) if `node -v` doesn't print a version.
2. In Terminal, inside this folder:

```bash
corepack enable        # makes pnpm available (once)
pnpm install
pnpm dev
```

3. Open http://localhost:3000

## Try these flows

- As a guest: press Laugh on any post. The feed blurs and the email field gets focus.
- Sign in: any email, then any 6 digits. Or "Continue with Google" (simulated).
- Post, close the composer with text to see "Save to draft?", open Draft, continue the draft.
- ••• menu: Copy link, Not interested, Report on other people's posts. Copy link, Hide, Delete on yours.
- Search: focus the field for recent searches, type "kos", press Enter, switch Trending / User.
- "Prototype" button (bottom right): switch lists to Loading, Empty, Error, Offline, or make the next post fail.
- Resize the window: 3 columns from 1280 px, icon rail on tablet, bottom bar on phone.

## Where things are

- `src/app/*` pages, `src/components/*` UI, `src/lib/store.tsx` mock state, `public/icons/*` SVGs exported from Figma.
- `docs/` PRD, architecture, UX spec. `CLAUDE.md` rules for Claude Code.

Screens not in Figma (built as proposals in the same style): email code step, Welcome/pseudonym, Report dialog, delete confirmation, account menu with Log out, phone and tablet layouts.
