# MISUH! — Infrastructure & DevOps (solo, $0–25/month)

Everything is managed through dashboards + git. No servers, no Docker in production, no Terraform.

---

## 1. Services & cost

| Service | Use | Free tier (checked Nov 2026; always confirm on the pricing page) | When you must pay |
|---|---|---|---|
| **Vercel** | Host the Next.js app, preview deploys | Hobby: free, but **non-commercial personal use only** | When MISUH! becomes commercial (ads, revenue, or a company product) → Pro **$20/month** |
| **Supabase** | Postgres, Auth, RLS, pg_cron | Free: 500 MB DB, 50k MAU, 2 projects. **Pauses after 7 days of inactivity. No automatic backups** | Public launch → Pro **$25/month** (no pausing, daily backups, 8 GB) |
| **Resend** | OTP emails via SMTP | 3,000 emails/month, **100/day** | More than 100 sign-ins/day → Pro $20/month |
| **OpenAI Moderation** | Text moderation | Free endpoint (an API account + key are required) | — |
| **Cloudflare Turnstile** | CAPTCHA | Free | — |
| **Sentry** | Error tracking | Free developer plan | — |
| **PostHog** | Product analytics | Free monthly event quota | — |
| **Domain** (e.g., misuh.id) | | ~Rp 200–700k/year depending on TLD | yearly |
| **GitHub** | Code, Dependabot | Free private repos | — |

**Budget path:**

| Phase | Monthly cost | Notes |
|---|---|---|
| Build + private beta (≤ 100 users) | **$0** (+ domain) | All free tiers. Use a weekly reminder to open the app so Supabase doesn't pause |
| Public launch, non-commercial | **~$25** | Supabase Pro. This is the most important upgrade (backups + no pause). Stays within budget |
| Launch as commercial / company product | **~$45** | + Vercel Pro. Over the $25 budget. Plan for it before monetizing |
| Over 100 OTP emails/day | +$20 | Resend Pro, or switch the email provider |

> **Data safety on the free tier:** Supabase Free has no automatic backups. During beta, run a weekly manual export with `supabase db dump -f backup-YYYYMMDD.sql` and store it somewhere private (not in the git repo).

---

## 2. Environments

| Env | Where | Database |
|---|---|---|
| Local | Your laptop, `pnpm dev` | Supabase local via CLI (`supabase start`, needs Docker Desktop) **or** a second free Supabase project "misuh-dev" (easier if Docker is hard) |
| Preview | Vercel preview URL per git branch | misuh-dev project |
| Production | misuh.id | misuh-prod project |

The two free Supabase projects (dev + prod) use the full free allowance of 2 active projects.

---

## 3. Setup checklist (one time)

1. **GitHub:** create a private repo `misuh`. Turn on Dependabot alerts.
2. **Supabase (prod + dev):** create the projects in region **Southeast Asia (Singapore)**. Save the URL, the anon key and the service-role key.
   - Auth → Providers: enable **Email** (OTP, code length 6, expiry 10 min) and **Google** (create an OAuth client in Google Cloud Console; redirect URL from Supabase).
   - Auth → SMTP: connect **Resend** (verify your domain in Resend first).
   - Auth → Attack Protection: enable **CAPTCHA (Turnstile)** with the secret key.
   - Auth → Email templates: change the OTP email to Indonesian, showing the 6-digit `{{ .Token }}`.
   - Database → Extensions: `pg_cron`, `pg_trgm`, `citext`.
3. **Vercel:** import the GitHub repo, set the env vars (below), add the domain.
4. **Cloudflare Turnstile:** create a widget for misuh.id + localhost.
5. **OpenAI:** create an API key restricted to the Moderation endpoint if possible.
6. **Sentry + PostHog:** create projects and copy the keys.

### Environment variables

| Name | Where used | Secret? |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | client + server | no |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | client + server | no (protected by RLS) |
| `SUPABASE_SERVICE_ROLE_KEY` | server only (admin actions, account deletion) | **yes** |
| `OPENAI_API_KEY` | server only (moderation) | **yes** |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | client | no |
| `RESEND_API_KEY` | server only (critical-flag alert email) | **yes** |
| `NEXT_PUBLIC_SENTRY_DSN`, `NEXT_PUBLIC_POSTHOG_KEY` | client | no |
| `NEXT_PUBLIC_SITE_URL` | share links, OAuth redirect | no |

Never prefix a secret with `NEXT_PUBLIC_`. Doing so ships it to the browser.

---

## 4. Deploy flow

```mermaid
flowchart LR
  C[Claude Code makes change<br/>on a feature branch] --> T[pnpm lint, typecheck,<br/>test locally]
  T --> P[git push]
  P --> GA[GitHub Actions<br/>lint + typecheck + unit tests]
  P --> V[Vercel preview URL]
  V --> R[You click through<br/>the preview vs Figma]
  R --> M[Merge to main]
  M --> MIG[supabase db push<br/>to prod, if migrations]
  MIG --> PROD[Vercel deploys production]
```

- Database migrations go to prod **before** merging code that depends on them, and must not break the current code (add columns; don't rename or delete them in the same release).
- Rollback: Vercel → Deployments → "Promote" the previous deployment (one click).
- A minimal GitHub Actions workflow (`.github/workflows/ci.yml`) runs `pnpm install`, `pnpm lint`, `pnpm typecheck` and `pnpm test`. Playwright E2E runs locally before each release (it is too slow for the free CI minutes on every push).

---

## 5. Monitoring (minimal)

| What | How |
|---|---|
| Errors | Sentry email alerts |
| Uptime | A free uptime monitor (e.g., UptimeRobot / Better Stack free) on `/api/health` |
| DB size, MAU | Supabase dashboard → Usage (check weekly, alert yourself at 400 MB) |
| Email quota | Resend dashboard |
| Moderation queue | `/admin`, plus a critical-flag email (see 04-security §4) |
| Product metrics | PostHog dashboard: sign-up funnel, posts/day, interactions/day, D7 retention |

---

## 6. Weekly ops routine (≈ 30 min)
- [ ] Review the `/admin` queue (daily during beta if possible)
- [ ] Check Sentry for new errors
- [ ] Check Supabase usage (DB size, MAU) and the Security Advisor
- [ ] `supabase db dump` backup (while on the Free plan)
- [ ] Merge Dependabot PRs after a preview check
