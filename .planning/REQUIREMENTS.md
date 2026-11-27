# Requirements: TikSave

**Defined:** 2026-11-27
**Core Value:** Paste/share a TikTok link and get the no-watermark video saved in one tap.

## v1 Requirements

### UI
- [ ] **UI-01**: Link input + Paste (clipboard) + Download buttons, loading state, Roman Urdu errors
- [ ] **UI-02**: Result card (avatar, name, @username link, video preview w/ poster, caption, compact stats)
- [ ] **UI-03**: "⬇ Video (No Watermark)" and "🎵 Sirf Audio (MP3)" buttons; filename `username_videoid.mp4`
- [ ] **UI-04**: Photo-post grid, each image downloads individually
- [ ] **UI-05**: Dark theme #0f0f14, #fe2c55 / #25f4ee accents, good at 360px
- [ ] **UI-06**: Footer disclaimer

### API
- [ ] **API-01**: `/api/tiktok` edge route, tiktok.com validation, tikwm call, normalized response
- [ ] **API-02**: `/api/download` edge route, attachment streaming, https + domain allowlist (403), sanitized name

### PWA
- [ ] **PWA-01**: manifest.json (standalone, theme #0f0f14, 192/512 PNG icons)
- [ ] **PWA-02**: sw.js + "📲 App Install" button on beforeinstallprompt
- [ ] **PWA-03**: Share target fills link from ?text= / ?url=

### Ship
- [ ] **SHIP-01**: `npm run build` passes; local API tests (real link, download, bad link, blocked domain 403)
- [ ] **SHIP-02**: Public GitHub repo `tiktok-saver`, README in Roman Urdu
- [ ] **SHIP-03**: Vercel production deploy linked to GitHub, live checks pass

## Out of Scope

| Feature | Reason |
|---------|--------|
| Login / DB | Personal tool |
| Ads / payments | User choice |

## Traceability

| Requirement | Phase | Status |
|-------------|-------|--------|
| UI-01..06, API-01..02, PWA-01..03 | Phase 1 | Pending |
| SHIP-01..03 | Phase 2 | Pending |

**Coverage:** 14 total, 14 mapped, 0 unmapped ✓
