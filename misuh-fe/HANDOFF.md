# Handoff to Claude Code

State on 25 Nov 2026: UI prototype done (Phase 1 of `docs/architecture/08-build-playbook-claude-code.md`), running on mock data in `src/lib/store.tsx`. No Supabase yet.

## First prompt to paste into Claude Code

```
Read CLAUDE.md, HANDOFF.md and docs/architecture/08-build-playbook-claude-code.md.
Run pnpm install and pnpm dev, confirm the app starts on http://localhost:3000.
Then summarise in simple Indonesian what exists and what Phase 2 (Database + Auth) will change.
Wait for my OK before writing code.
```

## Known open decisions (ask the owner)
- Search field: Figma has placeholder only, no visible label (antislop R-39). Keep or add a label/icon?
- Dark theme only (Figma). Confirm no light theme.
- Muted text #888 instead of Figma #777 (contrast). Update Figma or keep code.

## Notes
- Icons in `public/icons` are exported from Figma file key sO3z0aBUu9tAPBJsjn9eue, page "UI" (node 14:5).
- `STATIC_EXPORT=1 pnpm build` makes the static preview in `out/` (assets under /static).
- Screens not in Figma are proposals: OTP step, Welcome, Report, delete confirm, Log out, tablet/phone layouts.
