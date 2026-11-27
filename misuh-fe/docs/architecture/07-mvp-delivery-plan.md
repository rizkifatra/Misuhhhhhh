# MISUH! — MVP Delivery Plan (solo designer + Claude Code)

## 1. Who does what

| Role | Who | Notes |
|---|---|---|
| Product, design, QA, moderator, ops | **You** | Design gaps first. You review every screen against Figma |
| Code author | **Claude Code** | Works from `CLAUDE.md` + these docs, one small slice at a time |
| Reviewer of risky parts | You + Claude Code "review mode" + an optional friend/freelancer engineer for 1–2 hours | Have someone check RLS policies and auth once before public launch (about $50–150 for a freelancer review, optional but recommended) |
| Legal | Templates for beta. A short paid review before public launch | |

## 2. Scope cuts to stay realistic (MVP-solo)

| Keep (P0) | Defer to after launch |
|---|---|
| Everything in Figma + Report + onboarding + logout/delete account + `/m/:id` | Public profile page (User search result → show a toast "Coming soon" or no click) |
| Desktop layout as designed + a **simple** mobile layout (single column, bottom bar) | A polished mobile design |
| OpenAI Moderation + regex + Report + admin queue | Custom classifier, appeals flow |
| English UI copy as designed | Indonesian localization (do it as a fast follow, the copy is short) |
| Basic PostHog funnel | Advanced analytics |

## 3. Phases

Time estimates assume ~25–30 focused hours/week, basic coding, with Claude Code doing the writing. Add buffer: the first two phases are where most learning happens.

| Phase | Weeks | Outcome | Done when |
|---|---|---|---|
| **0. Prepare** | 1 | Design gaps G-1…G-6 drawn in Figma. Open decisions answered. Accounts created (GitHub, Supabase ×2, Vercel, Resend, OpenAI, Turnstile). Domain bought | You can explain every screen and every decision without guessing |
| **1. Skeleton** | 1–2 | Next.js + Tailwind + shadcn installed, design tokens, AppShell (sidebar, top bar, 3 columns), static PostCard with mock data, deployed to Vercel | The preview URL looks like the Figma "Have account" frame with fake data |
| **2. Database + Auth** | 2 | Migrations (tables, RLS, trigger, username generator), Email OTP + Google sign-in, guest panel, blur gate, onboarding `/welcome`, logout | You can sign in on the preview, see a generated username, and a guest cannot interact |
| **3. Core loop** | 2 | Composer modal, createPost with moderation, feed with infinite scroll, Laugh/Save/Share, counts, post detail panel + interaction lists, `/m/:shortId` | Two test accounts can post and react to each other's posts. Counts are correct |
| **4. My stuff** | 1.5 | Yours (Copy link/Hide/Unhide/Delete), Laughed, Shared, Saved, Drafts + save-to-draft prompt, Not interested, all toasts and empty states | Every Figma frame in these sections is matched |
| **5. Search** | 1 | Suggest dropdown, recent searches, Trending/User tabs, trending cron | Figma Search frames matched |
| **6. Safety + Admin** | 1.5 | Report modal, flags, `/admin` queue, actions, suspension, critical alert email, account deletion, Legal page (MDX) | You can remove a post and suspend a test account from `/admin` |
| **7. Polish + beta** | 1–2 | Mobile layout, a11y pass, error states, Sentry/PostHog, E2E tests, security checklist, invite 20–50 beta users | Checklist in §5 is green |
| **8. Public launch** | 1 | Supabase Pro, legal review, PSE registration started/done, announcement | — |
| **Total** | **≈ 12–14 weeks** | | |

## 4. Definition of Done (per slice)
1. Matches the Figma frame (compare side by side on the Vercel preview).
2. Works signed-out and signed-in where relevant.
3. `pnpm lint && pnpm typecheck && pnpm test` pass.
4. No secrets in code, no `NEXT_PUBLIC_` on secrets.
5. New tables have RLS + policies. The Supabase Security Advisor shows no new warnings.
6. Committed with a clear message. The branch is merged only after a preview check.

## 5. Beta / launch checklist
- [ ] P0 E2E journeys pass (list in `08-build-playbook-claude-code.md` §6)
- [ ] Pseudonymity checklist (04-security §2) verified
- [ ] RLS test: user A cannot read user B's drafts / not_interested / search history
- [ ] Moderation tested with 100–200 Indonesian sample posts, thresholds tuned
- [ ] Critical-flag email alert received in a test
- [ ] T&C + Privacy Policy published (with sub-processors listed)
- [ ] Account deletion works end-to-end
- [ ] Supabase backup available (Pro plan, or a manual dump)
- [ ] Sentry receives a test error. PostHog receives the funnel events
- [ ] Mobile check on a real Android phone (Chrome) + iPhone (Safari)
- [ ] OG preview for `/m/:shortId` checked on WhatsApp
- [ ] Optional: an external engineer reviews RLS + auth for 1–2 hours
