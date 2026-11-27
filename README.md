# TikSave 🎬

TikTok videos **bina watermark** ke download karne wali mobile-first web app (PWA). Android phone par Chrome se install hoti hai — Play Store, login, ads ya payment ki zaroorat nahi.

## Yeh app kya karti hai

- TikTok link paste karein (ya **📋 Paste** button dabayein) → **Download**
- **⬇ Video (No Watermark)** — HD video, file ka naam `username_videoid.mp4`
- **🎵 Sirf Audio (MP3)** — sirf gaana/awaaz
- Photo/slideshow posts mein har photo alag se download hoti hai
- Uploader ka naam, @username, caption aur views/likes/comments (1.2K / 3.4M style)
- TikTok app ke **Share** button se seedha TikSave mein link aa jata hai
- Dark theme, TikTok wale rang, 360px phones par bhi theek

## Kaise kaam karti hai

| Hissa | Kaam |
|---|---|
| `app/api/tiktok/route.js` (edge) | Link check karta hai, [tikwm](https://www.tikwm.com) API se video info lata hai |
| `app/api/download/route.js` (edge) | File ko `Content-Disposition: attachment` ke sath stream karta hai taake phone seedha download kare. Sirf `https` aur sirf TikTok/tikwm CDN domains allowed — baqi sab par **403** |
| `lib/tikwm.js` | Upstream API ka saara code — provider badalna ho to sirf yeh file badlein |
| `public/manifest.json`, `public/sw.js` | PWA + Android share target |

## Local par chalana

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # production build check
npm run icons      # icons dobara banane hon to
```

## Deploy karna (Vercel)

1. Yeh repo GitHub par push karein.
2. [vercel.com/new](https://vercel.com/new) par repo import karein (ya `npx vercel --prod`).
3. Koi environment variable ki zaroorat nahi. Har naye `git push` par Vercel khud deploy kar dega.

## Phone par install karna (Android)

1. Phone mein **Chrome** se apna Vercel link kholein.
2. **📲 App Install** button nazar aaye to dabayein — ya Chrome ka **⋮** menu → **Add to Home screen** / **Install app**.
3. Home screen par TikSave ka icon aa jayega.

### TikTok ke Share button se istemal

1. TikTok app mein video kholein → **Share** → **More / Others**.
2. List mein **TikSave** chunein (pehli baar list ke aakhir mein milega).
3. App khulegi, link khud bhar jayega aur video load ho jayegi — bas **⬇ Video** dabayein.

## Agar tikwm band ho jaye

tikwm free service hai, kabhi slow ya band ho sakti hai. Us surat mein:

1. [RapidAPI](https://rapidapi.com) par koi "TikTok video no watermark" API subscribe karein.
2. Uski key Vercel → Project → Settings → **Environment Variables** mein (masalan `RAPIDAPI_KEY`) dalein.
3. Sirf `lib/tikwm.js` ka `fetchTikTok()` function naye API ke liye badlein — response ko isi shape (`id, title, cover, video, music, images, stats, author`) mein return karein. UI ko kuch nahi karna.
4. Agar naye API ki video kisi aur CDN domain se aati hai to us domain ko `app/api/download/route.js` ki `ALLOWED` list mein add karein.

---

Videos unke uploaders ki milkiyat hain. Sirf personal use ke liye download karein.
