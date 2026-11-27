# CLAUDE.md — MISUH!

You are helping a **product designer with basic coding skills** build MISUH! alone.
Explain plans and problems in **simple Indonesian**. Keep code and code comments in English.

## Product in one paragraph
MISUH! is a pseudonymous venting app. Users sign in (Email OTP or Google), get a generated
pseudonymous username + avatar, and post short text "misuh" (max 500 characters). No comments, replies or DMs.
Readers can only Laugh, Share or Save. Guests can browse and search but cannot interact.
Full spec: `docs/misuh-prd.md`. Design source of truth: Figma (frame list in `docs/00-figma-vs-prd-gap-analysis.md`).

## Stack (do not add other frameworks without asking)
- Next.js 15 App Router, TypeScript (strict), Tailwind CSS, shadcn/ui, lucide-react, Sonner
- Supabase: Postgres + Auth + RLS + pg_cron, via `@supabase/ssr`
- Zod for validation, Vitest for unit tests, Playwright for E2E
- OpenAI Moderation API (`omni-moderation-latest`) for content screening
- Hosting: Vercel. Package manager: pnpm

## Where things live
- Architecture docs: `docs/architecture/01…08` — read the relevant one before starting a task
- SQL: `supabase/migrations/*` only (never change the schema only in the dashboard)
- Server Actions: `src/actions/*` · Read functions: `src/data/*` · Supabase clients: `src/lib/supabase/`
- Generated DB types: `src/lib/database.types.ts` (regenerate after each migration)

## Non-negotiable rules
1. **Privacy:** never expose email, Google name or Google photo to the client. Author data comes only from the `public_profiles` view (`username`, `avatar_key`). The profile trigger must not read `raw_user_meta_data`.
2. **RLS on every table.** Never disable RLS or widen a policy to "make it work". If a query fails because of RLS, explain why and propose a correct policy.
3. **Secrets:** `SUPABASE_SERVICE_ROLE_KEY`, `OPENAI_API_KEY` and `RESEND_API_KEY` are used only in files that start with `import 'server-only'`. Never prefix secrets with `NEXT_PUBLIC_`. Never print or commit secrets.
4. **Validate** every Server Action input with Zod. Return `ActionResult` (`docs/architecture/03-api-spec.md`).
5. **Render user text as plain text.** No `dangerouslySetInnerHTML`, no markdown rendering of posts.
6. **Profanity is allowed.** Never add a profanity filter. Only block or flag what `04-security-privacy-moderation.md` describes.
7. **Never lose user text:** on any composer error, keep the text.
8. Don't run destructive commands (`supabase db reset` on a linked project, `git push --force`, deleting files outside the task) without asking.

## Working style
- Before coding, give a short plan (bullets, simple Indonesian) and wait for approval on anything bigger than a small fix.
- Work in small slices: one screen or feature at a time. After it works, run `pnpm lint && pnpm typecheck && pnpm test`, then commit with a clear message.
- Match Figma exactly: spacing, copy, toasts, empty states. UI copy is English as designed. Exact strings are in `docs/architecture/05-frontend-architecture.md` §3.
- When the user reports a bug, ask for (or read) the exact error and steps, then reproduce before changing code.
- When unsure about product behaviour, check `docs/misuh-prd.md` §17 (open decisions) and ask. Don't guess.

## Commands
- `pnpm dev` — run locally
- `pnpm lint` / `pnpm typecheck` / `pnpm test` / `pnpm e2e`
- `supabase migration new <name>` → edit SQL → `supabase db push` (dev project first)
- `supabase gen types typescript --linked > src/lib/database.types.ts`
