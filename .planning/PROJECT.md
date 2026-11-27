# TikSave

## What This Is

TikSave is a mobile-first PWA that downloads TikTok videos without the watermark (plus MP3 audio and photo-slideshow images). The owner installs it on an Android phone from Chrome and uses it via TikTok's Share button. No Play Store, payments, ads or login. UI text is Roman Urdu.

## Core Value

Paste (or share) a TikTok link and get the no-watermark video saved to the phone in one tap.

## Requirements

### Validated

(None yet — ship to validate)

### Active

- [ ] Home page with link input, Paste (clipboard) and Download buttons, loading state, Roman Urdu errors
- [ ] `/api/tiktok` (edge): validates tiktok.com link, calls tikwm, returns normalized info (id, title, cover, duration, video, music, images, stats, author)
- [ ] `/api/download` (edge): streams file as attachment; https-only + domain allowlist (403 otherwise); sanitized filename
- [ ] Result card: avatar/name/@username (linked), video preview with poster, caption, compact stats, Video + MP3 buttons, photo grid for slideshows; filename `username_videoid.mp4`
- [ ] PWA: manifest, 192/512 icons, service worker, install button on `beforeinstallprompt`
- [ ] Android share target fills the link from `?text=` / `?url=`
- [ ] Dark TikTok theme, touch-friendly, good at 360px
- [ ] Footer disclaimer (personal use only)

### Out of Scope

- Database, accounts, login — not needed for personal tool
- Ads, payments, Play Store — explicit user choice
- Tailwind / TypeScript — user asked plain JS + plain CSS

## Context

- Upstream: free tikwm API `POST https://www.tikwm.com/api/` form `url`, `hd=1`; `code 0` = success. Relative URLs get `https://www.tikwm.com` prefix.
- Hosted on Vercel, auto-deploy from GitHub repo `tiktok-saver` (public).

## Constraints

- **Tech stack**: Next.js 15 App Router, plain JS, plain CSS — user requirement
- **Runtime**: API routes on edge runtime — user requirement
- **Security**: download proxy must not be an open proxy — allowlist only
- **Dependency**: tikwm is free and may go down/rate-limit — keep upstream call isolated so it can be swapped (e.g. RapidAPI)

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Skip research phase | Full spec provided by user | — Pending |
| Single-phase roadmap | Small app, one coherent deliverable | — Pending |

## Evolution

This document evolves at phase transitions and milestone boundaries.

---
*Last updated: 2026-11-27 after initialization*
