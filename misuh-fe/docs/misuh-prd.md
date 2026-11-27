# MISUH!

## Product Requirements Document (PRD)

**Version:** 2.0 (aligned to Figma hi-fi design)
**Status:** Proposed — MVP
**Product Category:** Pseudonymous Expression & Social Content Platform
**Primary Focus:** Pseudonymous emotional expression with no comments and limited interactions
**Initial Market:** Indonesia (proposed; validate before launch)
**Design Source of Truth:** Figma file `2`, page `UI` (node 14:5)

> **Changelog v2.0 (25 Nov 2026).** Aligned to the hi-fi design. Main changes: sign-in is required to post and interact (Email or Google), while guests can browse and search read-only. Posts show a pseudonymous username and avatar. Laugh/Share/Save counts and the lists of users behind them are public. Personal activity and drafts are stored server-side per account. Owners can Hide or Delete their own posts. Added: Not interested, Search (Trending + User), Legal page. The private removal token was removed. Report is kept as P0 but is a **design gap**. Full trace: `00-figma-vs-prd-gap-analysis.md`.

---

# 1. Product Overview

## 1.1 Product Summary

MISUH! is a space where people can say what they feel, vent about everyday experiences and share honest thoughts under a **pseudonym**, without dealing with comments or replies.

Many people keep a second social media account so they can say things they would not post on their main account. MISUH! *is* that second account, built for this purpose. Signing in takes one step (Email or Google). Users then post under a pseudonymous username that is not linked to their real identity in public. Readers can interact through only three lightweight actions: **Laugh**, **Share** and **Save**. There are no comments, replies or direct messages.

## 1.2 Vision

Make it easier for people to express what they feel without the pressure of their real identity, comments or social expectations.

## 1.3 Mission

Provide a low-friction, pseudonymous space for people to let things out, and let others relate to those expressions through simple, limited interactions.

## 1.4 Positioning

**Let it out. Leave it here.**
"Let your thoughts out, without worrying what others think." (Landing copy)

## 1.5 Core Value Proposition

**For people who post:** Express honest thoughts under a pseudonym that is not tied to their real identity, with no comment threads.
**For people who read:** Discover relatable, candid expressions and respond by laughing, sharing or saving.
**For MISUH!:** Make everyday expression easier and cut the social overhead of conventional platforms.

## 1.6 Product Interpretation

MISUH! helps people reveal what they feel, not who they are. **Pseudonymity** means other users see a username and avatar that are not the person's real name, email or photo. MISUH! itself knows the account's sign-in identity (email / Google account) and may process it for security, abuse prevention and legal obligations. Public posts may be shared outside MISUH! and must be treated as public content.

---

# 2. Problem Statement

## 2.1 The Expression Problem

People do not always feel comfortable expressing their real thoughts through their primary social accounts, because:

1. Those accounts are tied to their real identity, work, family or social circle.
2. They worry about being judged, misunderstood or questioned.
3. They do not want comments, arguments or unsolicited advice.
4. Running a separate anonymous account on a mainstream platform still exposes them to replies and follower dynamics.

## 2.2 The Reader Problem

People enjoy honest, funny, familiar expressions, but on conventional platforms these are mixed with identity-driven content, comments and engagement competition. Readers want to enjoy, keep or pass along a post without entering a discussion.

## 2.3 The Opportunity

- Authors post under a pseudonym after a one-step sign-in.
- Anyone can browse and search, including guests.
- Signed-in readers can Laugh, Share or Save.
- Nobody can comment, reply or send a direct message.

---

# 3. Product Goals and Non-Goals

## 3.1 Product Goals

1. Let users publish an expression under a pseudonym with minimal sign-up friction (Email or Google).
2. Reduce the pressure of real identity and direct social responses.
3. Make relatable posts easy to discover (feed + search).
4. Keep interactions limited to Laugh, Share and Save.
5. Let users revisit their posts, Laughed, Shared and Saved lists and drafts on any device.
6. Give authors direct control over their posts (Hide, Delete).
7. Protect the platform from spam, harassment, doxxing, threats and other harmful content.
8. Be transparent about what pseudonymity does and does not protect.

## 3.2 Non-Goals (MVP)

- Followers/following or a social graph.
- Comments, replies, direct messages or mentions.
- Showing real names, emails or real profile photos.
- Therapy, counselling or emergency support.
- Guaranteeing posts can never be linked to their author.
- A personalized recommendation algorithm for the home feed.
- Creator monetization or paid reach.
- Editing posts after publishing.
- Images or video.

---

# 4. Target Users

## 4.1 Primary Persona — Poster / Expressor

**Needs:** Post quickly under a pseudonym. No comments. Save and finish drafts later. Hide or delete their own posts. Understand that posts are public.
**Job to Be Done:** "When I need to get something off my chest, I want to say it under a name nobody links to me, without comments, so I can let it out and move on."

## 4.2 Secondary Persona — Reader

**Needs:** Browse and search posts (also as a guest). Laugh, share or save. Hide posts they don't want to see. Find their past interactions again on any device.
**Job to Be Done:** "When I see something relatable or funny, I want to react, keep it or share it without starting a conversation."

## 4.3 Internal Persona — Moderator / Admin

**Needs:** Review reported and auto-flagged posts. Hide, remove or restore content. Suspend abusive accounts. See moderation history. Handle legal takedown requests.

---

# 5. Product Principles

1. **Pseudonymous by default.** The public sees a username + avatar only, never the real name, email or Google photo.
2. **No direct conversation.** No comments, replies, DMs or mentions.
3. **Limited, intentional interactions.** Laugh, Share, Save only.
4. **Honest about privacy.** Never promise absolute anonymity. Explain that MISUH! holds the sign-in identity and that public posts and interaction lists are visible.
5. **Expression is not permission to harm.** Profanity is allowed. Threats, doxxing, targeted harassment, hate and non-consensual private information are not.
6. **Laugh with, not at someone's harm.** Laugh must not be presented as support for someone in distress.

---

# 6. Product Scope and MVP Assumptions

## 6.1 Platform
Responsive **web app**. The Figma design is desktop (1440 px), dark theme. A mobile web layout is required but not yet designed (design gap G-7).

## 6.2 Content Format
Text-only posts ("misuh"). Server-enforced limit, default **500 characters** (configurable). The design shows no visible counter, so an inline error appears only when the limit is exceeded.

## 6.3 Visibility
Posts are public by default and readable by guests. Owners can **Hide** (remove from public, reversible) or **Delete** (permanent for the user) their posts.

## 6.4 Accounts
- Sign-in methods: **Email** (passwordless magic link / OTP) and **Google**.
- Signing in implies acceptance of the T&C and Privacy Policy (Landing copy).
- On first sign-in, a pseudonymous **username** and **avatar** are assigned (default: system-generated; see open decision 1).
- Personal activity (Yours, Laughed, Shared, Saved, Draft) is stored server-side and synced across devices.

## 6.5 Language and Market
Indonesian-first content and audience. UI copy in the design is English; localization is a launch decision.

---

# 7. Information Architecture (from Figma)

**Global layout:** left sidebar (logo `MISUH!`, navigation, `+ New misuh`), center column (Search + content), optional right panel (post detail).

**Sidebar navigation (signed in)**
- Home
- Yours
- Laughed
- Shared
- Saved
- More → Draft, Legal, Less

**Guest layout:** the sidebar is replaced by the sign-in panel (Welcome, Email, Continue with email, Continue with Google, T&C/Privacy consent). The feed and search stay usable.

| Screen | Route (proposed) | Access |
|---|---|---|
| Home feed | `/` | Guest (read-only) + Signed in |
| Post detail (right panel) / share page | `/m/:postId` | Guest + Signed in |
| Search (dropdown + results Trending/User) | `/search?q=&tab=trending\|user` | Guest + Signed in |
| Yours | `/yours` | Signed in |
| Laughed | `/laughed` | Signed in |
| Shared | `/shared` | Signed in |
| Saved | `/saved` | Signed in |
| Draft | `/drafts` | Signed in |
| Legal (T&C + Privacy) | `/legal` | Public |
| Composer | modal over current page | Signed in |
| Moderation dashboard | `/admin` (separate app) | Staff only |

---

# 8. Core User Journeys

## 8.1 Guest → Sign in
1. Guest opens MISUH! and sees the sign-in panel + public feed.
2. Guest taps Laugh/Share/Save → the feed blurs and focus moves to the Email field (Figma "Interact features").
3. Guest continues with email (magic link / OTP) or Google.
4. First sign-in: a pseudonymous username + avatar are assigned (design gap G-3).
5. The user lands on Home (signed in). The interaction that triggered sign-in is **not** auto-applied (avoids accidental actions).

## 8.2 Create a misuh
1. User selects `+ New misuh` → composer modal (avatar, username, "Type here").
2. User writes text and selects `+ New misuh`. The button is disabled while the text is empty.
3. Server validates (length, rate limit, hard-block screening).
4. On success: the modal closes, the post appears at the top of the feed, and a toast reads **"Misuh created"**.
5. On failure: the text is kept in the composer and an error is shown (design gap G-8).

## 8.3 Close composer → Draft
1. User closes the composer with non-empty text.
2. A modal asks **"Save to draft?"** with the sub-copy "Edit & post later", **Save** and **Don't save**.
3. Save → the draft is stored, the user is taken to Draft, and a toast reads **"Misuh drafted"**. Don't save → the text is discarded.
4. If the composer is empty, closing it skips the modal.
5. Tapping a draft reopens the composer pre-filled. Publishing deletes the draft.

## 8.4 Interact
- **Laugh:** toggle. Filled icon when active. The count updates.
- **Share:** opens the native share sheet or copies the link. Logged as an initiated share. The count increases once per user per post.
- **Save:** toggle. Filled icon when active. The count updates.
- Counts are shown when > 0. When the count is 0, only the icon shows.

## 8.5 Post menu (`•••`)
- **Other people's posts:** Copy link (toast "Link copied") · Not interested (toast "Post has been hidden"; removed from this user's feeds) · **Report** *(design gap G-1)*.
- **Own posts (Yours):** Copy link · Hide (toast "Post has been hidden") · Delete (toast "Post has been deleted"; confirmation recommended, G-9).
- **Drafts:** Delete (toast "Draft has been deleted").

## 8.6 Post detail
Selecting a post opens a right panel with the full text, the action bar, and collapsible sections **Laugh (n)**, **Shared (n)**, **Saved (n)**, each listing the usernames + avatars of users who took that action (paginated).

## 8.7 Search
1. Focusing the search box shows recent searches (clock icon) and user recommendations.
2. Typing shows live user suggestions, with a clear (×) button.
3. Submitting shows results in two tabs: **Trending** (matching posts, ranked by trending score) and **User** (matching usernames).
4. Selecting a user result opens that user's public post list *(design gap G-5)*.

## 8.8 Report (design gap)
Reader selects Report → picks a reason (personal information, harassment, threat, hate, sexual content involving minors, spam, other) → optional context → confirmation. Reports go to the moderation queue. The author never sees who reported.

---

# 9. Functional Requirements

## 9.1 Authentication & Account — P0
- Email passwordless sign-in (magic link or 6-digit OTP, 10-minute expiry, single use) and Google OAuth.
- Sessions use secure, HttpOnly cookies. Log out is available *(G-4)*.
- First sign-in creates the account and assigns a unique pseudonymous username + avatar.
- Usernames must not contain the user's email local-part or Google display name. Validation rejects them.
- Users can delete their account *(G-4)*. Their posts and interactions are removed under the retention rules (§12).
- Suspended accounts can browse but cannot post or interact.

**AC:** A guest can sign in with Email or Google in ≤ 2 steps. Real name, email and Google photo never appear on any public surface or API response.

## 9.2 Home Feed — P0
- Shows published, non-hidden, non-removed posts, newest first, with infinite scroll (cursor pagination).
- Each card shows avatar, username, relative time, text truncated to 2 lines with "…", Laugh/Share/Save with counts, and `•••`.
- Excludes posts the viewer marked Not interested and posts from suspended authors.
- Guests see the same feed in read-only mode. Interaction triggers the sign-in gate.

## 9.3 Composer & Publish — P0
- Modal composer, text only, max 500 characters (server-enforced). No visible counter, error when over the limit.
- The submit button is disabled when the text is empty or whitespace only.
- Publishes on success, with the "Misuh created" toast. The ML screening runs during the publish request (≈ 1 s). If its score is high, the post is saved as auto-hidden: the author sees it in Yours with an "Under review" badge, and nobody else sees it (§10).
- Clear violations (e.g., detected phone number/NIK patterns, known slurs/threat lexicon at high confidence) are hard-blocked before publishing, with an explanation.
- A failed submit never clears the text.
- Rate limit: default 10 posts / hour / account (configurable).

## 9.4 Drafts — P0
- Created through the "Save to draft?" prompt. Listed in Draft, newest first, opened in the composer, deleted from the menu.
- Stored server-side, private to the owner. Max 50 drafts per account.

## 9.5 Laugh / Save — P0
- Toggle per user per post (idempotent). Requires sign-in.
- Public aggregate counts. Per-post lists of users are visible in post detail.
- Rate limited to stop automated engagement.

## 9.6 Share — P0
- Uses the Web Share API where available, otherwise copies the link to the clipboard.
- The share link is `https://<domain>/m/:postId`. It contains no internal or account identifiers.
- Each user counts once per post toward the Share count. The post is added to that user's Shared list.
- Copy link (menu) copies the link and does **not** count as a share.

## 9.7 Personal Lists: Yours, Laughed, Shared, Saved — P0
- Server-side, paginated, newest action first.
- Yours includes the owner's hidden posts, marked "Hidden", with an Unhide action *(G-10)*.
- Removed or deleted posts disappear from every list.
- Empty states (from Figma):
  - Laughed: "Laughed empty — Nothing funny enough to make you laugh. Yet"
  - Shared: "Shared empty — Sharing isn't scaring"
  - Saved: "Saved empty — Your save list is in its minimalist era"
  - Draft: "Draft empty — No words waiting to be told"

## 9.8 Own Post Management — P0
- **Hide:** removes the post from all public surfaces. Reversible by the owner.
- **Delete:** soft delete. Immediately invisible everywhere, hard-purged after 30 days (kept only for legal and moderation holds).
- No editing.

## 9.9 Not Interested — P0
Hides that post for the current user across feed and search. Stored per user. Undo is a P1 enhancement.

## 9.10 Search — P0
- Post search: full-text over public posts. The **Trending** tab ranks matches by trending score (§9.11).
- User search: prefix/fuzzy match on username. The **User** tab lists matches.
- Recent searches: last 10 queries per user, stored server-side for signed-in users and locally for guests. Users can clear them.
- User recommendations in the dropdown: users with recent popular posts.

## 9.11 Trending score — P0 (search only)
`score = (laughs + 2×shares + 1.5×saves) / (age_hours + 2)^1.5`, recomputed every 5–10 minutes. Removed, hidden and screening-flagged posts are excluded. The home feed is **not** ranked by this score.

## 9.12 Post Detail & Interaction Lists — P0
Right panel with the full post text and the Laugh/Shared/Saved accordions listing usernames (paginated, 20 per page). Suspended and deleted accounts appear as "Pengguna MISUH!". (Visibility of these lists is open decision 2.)

## 9.13 Report — P0 (design gap)
As described in §8.8. Rate limit: 20 reports / day / account. Reports on the same post are de-duplicated per user.

## 9.14 Legal — P0
Legal page with Terms & Conditions (including Community Guidelines) and Privacy Policy, versioned by year (Figma shows "2026"). Links appear in the sign-in consent copy.

## 9.15 Moderation Dashboard (internal) — P0
- Admin-only access (`/admin` inside the main app, gated by `profiles.role = 'admin'`). At MVP the founder is the only moderator. A separate Moderator role can be added later.
- Queues: user reports, auto-flagged posts, legal requests. Sorted by severity, then age.
- Actions: approve, hide, remove, restore; suspend or unsuspend an account; record a mandatory reason.
- Every action is logged in an append-only `moderation_actions` table.
- The account email is visible only to Admin role, and only with a logged justification.

---

# 10. Content Policy and Safety

## 10.1 Allowed
Everyday frustrations, personal feelings, humorous observations, profanity that does not target or threaten anyone, and criticism of situations or services without exposing private information.

## 10.2 Disallowed
Doxxing / private identifying information (names + context, phone, address, NIK, workplace); credible threats; targeted harassment; hate against protected groups; sexual content involving minors; non-consensual intimate content; encouraging self-harm or harm to others; impersonation; spam, scams, malware; unlawful content under Indonesian law.

## 10.3 Moderation Approach
- Layer 1 (pre-publish, synchronous): hard-block rules (PII regexes, high-confidence lexicon).
- Layer 2 (during publish, OpenAI Moderation API): ML moderation classifier. Above the high threshold the post is auto-hidden and queued. Above the medium threshold it is queued and stays visible.
- Layer 3: user reports → human review.
- SLA targets (solo-sized): high-risk content is auto-hidden immediately and reviewed the same day (critical) or ≤ 24 h (high). Others ≤ 72 h. Legal takedown requests are handled within regulatory deadlines. Tighten these targets when moderators join.
- Repeat offenders: escalating suspension.

## 10.4 Sensitive / Crisis Content
MISUH! is not a crisis service. Posts that signal self-harm risk are queued with high priority. A safety-process definition (including whether to show a support-resources notice to the author) must be in place before public launch.

---

# 11. Privacy & Pseudonymity Requirements

- Public surfaces and public API responses expose only `username`, `avatar`, post content, timestamps and counts. Email, Google profile data, IP and device data are never public.
- The Google display name and photo are **not** imported as the username or avatar.
- Privacy messaging (sign-in consent + Legal) must state:
  - Posts are public and may be copied or shared.
  - Your username appears on your posts **and** in interaction lists (Laugh/Shared/Saved).
  - MISUH! stores your sign-in email and limited technical data for security and abuse prevention.
  - You can hide or delete your posts and delete your account.
- Data minimization: no post text in analytics events. Staff access is restricted and logged.
- Compliance: UU No. 27/2022 (PDP), private PSE registration (Permenkominfo 5/2020 and its amendments).
- Search engines: individual post pages are `noindex` in the MVP. Direct links stay shareable.

---

# 12. Data Retention (proposed)

| Data | Retention |
|---|---|
| Published posts | Until the owner deletes them or the account is deleted |
| Deleted posts | Soft-deleted, purged after 30 days (unless on legal hold) |
| Drafts | Until deleted. Purged with the account |
| Interactions | Until undone, or until the post or account is deleted |
| Reports & moderation logs | 2 years |
| Security logs (IP, user agent) | 90 days |
| Deleted account | Personal data purged within 30 days. Moderation records are pseudonymized |

---

# 13. Success Metrics

**North Star:** Weekly Meaningful Sessions. A session is meaningful when a signed-in user publishes a post that is not removed, or laughs, shares or saves.

| Area | Metrics |
|---|---|
| Activation | Guest → sign-in conversion. Sign-in → first post / first interaction within 24 h |
| Posting | Composer-open → publish rate. Draft save → later publish rate. Repeat posting days per week |
| Reading | Feed → interaction rate. Laugh/Share/Save rates. Search usage and search → interaction |
| Retention | D1/D7/D30 for signed-in users |
| Safety | Reports per 1,000 posts. Confirmed violation rate. Time to review high-risk reports. Auto-hide precision. Account suspensions |
| Privacy | Privacy incidents (target 0). Account deletion completion |

Do not optimize for volume or virality alone.

---

# 14. Non-Functional Requirements

- **Performance:** Home first contentful paint < 2.5 s on 4G mid-range Android. Feed query p95 < 300 ms. Publish (including the moderation call) p95 < 1.5 s.
- **Availability:** 99.5% monthly for MVP.
- **Security:** OWASP ASVS L1 baseline. Server-side rate limits. Input sanitization (render as plain text, never HTML). CSRF protection (Next.js Server Actions). Row Level Security on every table. Admin account protected by Google sign-in with 2FA.
- **Privacy:** no PII in logs or analytics. Encryption in transit (TLS 1.2+) and at rest.
- **Accessibility:** WCAG 2.1 AA (contrast on the dark theme, keyboard navigation, focus trap in modals, ARIA labels for icon-only actions such as Laugh/Share/Save).
- **Reliability:** never lose composer text on failure. Interactions are idempotent.
- **Responsive:** 360 px – 1440 px+ (mobile designs pending).

---

# 15. MVP Prioritization

| Feature | Priority | In Figma |
|---|---|---|
| Sign in (Email, Google) + consent | P0 | ✅ (step 2 missing) |
| Guest read-only feed + sign-in gate | P0 | ✅ |
| Home feed | P0 | ✅ |
| Composer + publish | P0 | ✅ |
| Save-to-draft prompt + Drafts | P0 | ✅ |
| Laugh / Share / Save + counts | P0 | ✅ |
| Post detail + interaction lists | P0 | ✅ |
| Yours (Copy link / Hide / Delete) | P0 | ✅ |
| Laughed / Shared / Saved lists + empty states | P0 | ✅ |
| Not interested | P0 | ✅ |
| Search (recent, suggestions, Trending, User) | P0 | ✅ |
| Legal (T&C, Privacy) | P0 | ✅ |
| Report | P0 | ❌ design gap |
| Onboarding username/avatar | P0 | ❌ design gap |
| Account menu (logout, delete account) | P0 | ❌ design gap |
| Share landing page `/m/:id` | P0 | ❌ design gap |
| Moderation dashboard | P0 | ❌ (internal) |
| Rate limiting, screening | P0 | n/a |
| Mobile responsive layouts | P0 | ❌ design gap |
| Public user profile page | P1 | ❌ |
| Undo Not interested, manage hidden list | P1 | ❌ |
| Categories / tags, content warnings | P2 | ❌ |
| Native mobile app | P2 | ❌ (hidden promo layer only) |
| Images / video | P3 | ❌ |
| Comments, replies, DMs, followers | Not planned | ❌ |

---

# 16. Key Risks and Mitigation

| ID | Risk | Mitigation |
|---|---|---|
| R-1 | Users link their pseudonym to a real identity (username choice, writing about themselves) | Generated usernames, validation against email/Google name, anonymity tips at onboarding |
| R-2 | Public interaction lists expose readers' behaviour | Pseudonymous usernames only. Consider author-only visibility (open decision 2) |
| R-3 | Doxxing / harassment in posts | Pre-publish PII block, ML classifier, Report, fast takedown |
| R-4 | Spam & bot accounts | Email verification, Google OAuth, rate limits, disposable-email blocklist, CAPTCHA on anomalies |
| R-5 | Trending rewards provocative content | Trending limited to search. Flagged posts excluded. Weights tuned |
| R-6 | Data breach exposes email ↔ pseudonym mapping | Encrypted PII columns, least-privilege access, audit logs |
| R-7 | Serious disclosures get Laugh reactions | Crisis-content process. Laugh copy/tooltip testing |
| R-8 | Regulatory non-compliance (PSE, PDP) | PSE registration, DPO contact, takedown SLA, privacy policy |
| R-9 | Moderation workload | Severity-sorted queues, auto-hide thresholds, macros |

---

# 17. Open Product Decisions

1. **Username:** system-generated or user-chosen? (Recommended: generated, editable.)
2. **Interaction-list visibility:** public (as designed) or author-only?
3. **Share icon behaviour:** native share sheet vs. copy-and-count.
4. **Profanity masking:** is "Janc*k" user-typed or system-masked? (Recommended: no masking.)
5. **Hide semantics:** reversible, and where the owner un-hides.
6. **Composer public-post hint:** add a one-line notice?
7. **Post length:** 500 characters?
8. **UI language:** English (as designed) or Indonesian at launch?
9. **Crisis-content handling:** define before launch.
10. **Public profile page** behind User search results: MVP or P1?

---

# 18. Final Product Direction

MISUH! is not another social network of followers and conversations. It is a focused outlet: sign in once, post under a pseudonym, and let others relate through Laugh, Share or Save, with no comments.

**Post under a pseudonym. Read without judgement. Interact without conversation.**

**No real names. No comments. Just let it out.**
