# MISUH! — MVP Documentation Pack (solo builder edition)

Built by one product designer with Claude Code. Infrastructure budget $0–25/month.

| # | File | Contents |
|---|---|---|
| 0 | `00-figma-vs-prd-gap-analysis.md` | 33 Figma frames, PRD v1 vs Figma differences, design gaps, open questions |
| 1 | `misuh-prd.md` | **PRD v2.0**, aligned to Figma |
| 2 | `CLAUDE.md` | Put this in the repo root. Rules and context for Claude Code |
| 3 | `architecture/01-system-architecture.md` | Next.js + Supabase architecture, key flows, ADRs |
| 4 | `architecture/02-data-model.md` | ERD, SQL functions, RLS policies, indexes, pg_cron jobs |
| 5 | `architecture/03-api-spec.md` | Server Actions & data functions contract |
| 6 | `architecture/04-security-privacy-moderation.md` | Threats, pseudonymity checklist, moderation pipeline, compliance |
| 7 | `architecture/05-frontend-architecture.md` | Routes ↔ Figma frames, components, tokens, repo layout |
| 8 | `architecture/06-infrastructure-devops.md` | Services, costs, setup checklist, env vars, deploy, weekly ops |
| 9 | `architecture/07-mvp-delivery-plan.md` | Solo phases (≈ 12–14 weeks), DoD, launch checklist |
| 10 | `architecture/08-build-playbook-claude-code.md` | How to work with Claude Code + copy-paste prompts per phase |

**Stack:** Next.js 15 · Tailwind + shadcn/ui · Supabase (Postgres, Auth, RLS, pg_cron, Singapore region) · Vercel · Resend · OpenAI Moderation · Cloudflare Turnstile · Sentry · PostHog.

**Start here:** draw design gaps G-1…G-6 → answer PRD §17 open decisions 1–6 → follow `08-build-playbook-claude-code.md` from Phase 1.
