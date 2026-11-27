# MISUH! — Security, Privacy & Moderation (solo builder edition)

---

## 1. Assets & threats

| Asset | Threat | Control (solo stack) |
|---|---|---|
| Email ↔ pseudonym mapping (most sensitive) | Leak through queries, logs, a DB dump | Email only in `auth.users` (not reachable via the public API). `profiles` has no email. RLS on every table. Service-role key server-only. No PII in logs or analytics. `revealEmail` logged |
| Sessions | Theft, CSRF | `@supabase/ssr` HttpOnly cookies. Server Actions have built-in origin checks in Next.js |
| Login | Enumeration, OTP brute force, email bombing | Supabase Auth rate limits + Turnstile CAPTCHA. A uniform "check your email" response |
| Posts | XSS, spam, doxxing | Plain-text rendering, rate limits, Layer-1 rules, OpenAI Moderation, Report |
| Engagement integrity | Bot laughs/shares | One interaction per user per post (PK), rate limits, Turnstile at sign-up |
| Admin pages | Unauthorized access | `/admin` checks `is_admin()` on the server **and** RLS checks admin on moderation tables. Your account uses Google sign-in with 2FA enabled on that Google account |
| Secrets | Leaked keys | Secrets only in Vercel env vars and `.env.local` (git-ignored). Never paste keys into prompts or commit them. Rotate if leaked |

---

## 2. Pseudonymity checklist (ask Claude Code to verify each before launch)

1. Every query for post cards selects author data from the `public_profiles` view (`username`, `avatar_key` only).
2. The DB trigger that creates profiles never reads `raw_user_meta_data` (Google name and photo).
3. Username validation rejects the email local-part (similarity check), runs of 6+ digits, and blocked words.
4. Share URLs use `short_id` only. OG tags show a post excerpt + a generic image.
5. `console.log` never prints email, OTP code, or post body in production code.
6. PostHog events carry no post text, username or email. Use `posthog.identify(<hash of user id>)` or no identify at all.
7. Sentry: `sendDefaultPii: false`.
8. RLS test: signed in as user A, try to read user B's drafts, not_interested rows and search history → must return 0 rows.

---

## 3. App security baseline
- Zod validation on every Server Action input. Trim, NFC-normalize, and strip zero-width characters from post bodies.
- No `dangerouslySetInnerHTML` anywhere (ESLint rule `react/no-danger`).
- Security headers in `next.config.ts`: CSP (allow `challenges.cloudflare.com` for Turnstile), `X-Content-Type-Options`, `Referrer-Policy`, `frame-ancestors 'none'`.
- `import 'server-only'` at the top of any file that uses `SUPABASE_SERVICE_ROLE_KEY` or `OPENAI_API_KEY`.
- Dependabot enabled on GitHub (free).
- Run the Supabase **Security Advisor** (dashboard → Advisors) before every release. It flags tables without RLS.

---

## 4. Moderation pipeline

```mermaid
flowchart LR
  A[User submits misuh] --> L1{Layer 1<br/>regex rules}
  L1 -- match --> X[CONTENT_BLOCKED<br/>text kept in composer]
  L1 -- pass --> L2{Layer 2<br/>OpenAI Moderation}
  L2 -- high --> AH[insert auto_hidden<br/>+ flag high]
  L2 -- medium --> F[insert published<br/>+ flag medium]
  L2 -- low --> P[insert published]
  L2 -- timeout or error --> PU[insert published<br/>+ flag moderation_unavailable]
  R[User reports] --> RQ[reports]
  RQ -- 3 reporters within 1h --> AH
  AH --> H[You review in admin]
  F --> H
  PU --> H
  RQ --> H
```

### Layer 1 rules (`src/lib/moderation/rules.ts`)
- Indonesian phone numbers: `(\+62|62|0)8[1-9][0-9]{6,11}`
- NIK: 16 consecutive digits
- Email addresses
- Address heuristic: `Jl.`/`Jalan` + number, or `RT`/`RW` + digits
- **Profanity is allowed** (PRD principle). Do not block "janc*k", "anjing", etc.

### Layer 2: OpenAI Moderation (`omni-moderation-latest`)
- Free endpoint (requires an OpenAI API account and key). Rate limits depend on account tier.
- Indonesian slang accuracy is **not guaranteed**. Before beta, test 100–200 real-style Indonesian posts (mix of normal venting, profanity, threats, doxxing) and adjust thresholds.
- Starting thresholds (tune after testing):

| Category | Auto-hide if score ≥ | Flag if ≥ |
|---|---|---|
| `sexual/minors` | 0.20 | 0.05 |
| `violence` / `harassment/threatening` / `hate/threatening` | 0.70 | 0.40 |
| `self-harm/intent`, `self-harm/instructions` | 0.60 | 0.30 |
| `hate`, `harassment` | — (flag only) | 0.70 |
| `sexual` | 0.90 | 0.60 |

- Send only the post text. No user ID, no email. Mention OpenAI as a sub-processor in the Privacy Policy.

### Review SLA (realistic for one person)

| Severity | Examples | Target |
|---|---|---|
| Critical | Sexual content involving minors, credible threat, self-harm intent | Auto-hidden immediately. Review the same day. Email alert to you |
| High | Doxxing, targeted harassment | Auto-hidden. Review ≤ 24 h |
| Medium / reports | Borderline, spam | Review ≤ 72 h |

**Alerts without extra tools:** a Supabase Database Webhook on `moderation_flags` insert where severity is critical → a Next.js route that sends you an email via Resend.

### Account enforcement
1st confirmed violation → warning. 2nd → 24 h suspension. 3rd → 7 days. 4th → permanent. Critical → permanent immediately.

### Self-harm content
Auto-hidden + critical flag. Decide before launch whether to show the author a private notice with support resources (PRD open decision 9).

---

## 5. Compliance (Indonesia), solo-sized

| Requirement | What you do |
|---|---|
| PSE Lingkup Privat registration | Register via OSS / the Komdigi PSE portal before public launch (needs a legal entity or an individual business registration; check the current requirements) |
| UU PDP 27/2022 | Privacy Policy (what you collect: email, username, posts, interactions, technical logs; sub-processors: Supabase, Vercel, Resend, OpenAI, Sentry, PostHog; transfer outside Indonesia: Singapore/US). A contact email for privacy requests. Account deletion in-app. Breach notification within 3×24 h |
| Takedown requests | A `legal@` / `report@` email address + the admin queue. Log what you removed and when |
| Minimum age | T&C: 18+ (or as advised). A checkbox at onboarding |

Get a short legal review of the T&C and Privacy Policy before public launch. Templates are fine for beta.

---

## 6. Incident playbook (solo)
- **Spam wave:** lower the `createPost` limit in config, require accounts older than 24 h to post (feature flag), turn on Turnstile for posting.
- **Leaked key:** rotate it in Supabase/OpenAI/Resend, update Vercel env vars, redeploy.
- **Data breach:** rotate keys, assess scope, notify affected users and the authority within 3×24 h (PDP).
- **OpenAI outage:** posts still publish with a `moderation_unavailable` flag. Review them later.
