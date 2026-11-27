"use client";

import { useCallback, useEffect, useRef, useState } from "react";

function fmt(n) {
  n = Number(n) || 0;
  if (n >= 1e9) return (n / 1e9).toFixed(1).replace(/\.0$/, "") + "B";
  if (n >= 1e6) return (n / 1e6).toFixed(1).replace(/\.0$/, "") + "M";
  if (n >= 1e3) return (n / 1e3).toFixed(1).replace(/\.0$/, "") + "K";
  return String(n);
}

function extractTikTokLink(text) {
  if (!text) return "";
  const m = String(text).match(/https?:\/\/[^\s"'<>]*tiktok\.com[^\s"'<>]*/i);
  return m ? m[0] : "";
}

function dl(url, name) {
  return `/api/download?url=${encodeURIComponent(url)}&name=${encodeURIComponent(name)}`;
}

export default function Downloader() {
  const [link, setLink] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [data, setData] = useState(null);
  const [installEvt, setInstallEvt] = useState(null);
  const autoRan = useRef(false);

  const fetchInfo = useCallback(async (value) => {
    const url = (value || "").trim();
    setError("");
    setData(null);
    if (!url) {
      setError("Pehle TikTok ka link paste karein.");
      return;
    }
    if (!/tiktok\.com/i.test(url)) {
      setError("Yeh TikTok ka link nahi lagta. Sahi link paste karein (tiktok.com wala).");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/tiktok", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || "Kuch ghalat ho gaya. Dobara try karein.");
      setData(json);
    } catch (e) {
      setError(
        e instanceof TypeError
          ? "Internet connection check karein aur dobara try karein."
          : e.message || "Kuch ghalat ho gaya. Dobara try karein."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  // Share target: ?text= / ?url= / ?title=
  useEffect(() => {
    if (autoRan.current) return;
    const params = new URLSearchParams(window.location.search);
    const shared =
      extractTikTokLink(params.get("url")) ||
      extractTikTokLink(params.get("text")) ||
      extractTikTokLink(params.get("title"));
    if (shared) {
      autoRan.current = true;
      setLink(shared);
      fetchInfo(shared);
      window.history.replaceState(null, "", "/");
    }
  }, [fetchInfo]);

  // PWA: service worker + install prompt
  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
    const onPrompt = (e) => {
      e.preventDefault();
      setInstallEvt(e);
    };
    const onInstalled = () => setInstallEvt(null);
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  async function onPaste() {
    setError("");
    try {
      const t = await navigator.clipboard.readText();
      const found = extractTikTokLink(t) || t.trim();
      setLink(found);
      if (!found) setError("Clipboard khali hai. Pehle TikTok se link copy karein.");
    } catch {
      setError("Clipboard tak rasai nahi mili. Box mein lamba daba kar Paste karein.");
    }
  }

  async function onInstall() {
    if (!installEvt) return;
    installEvt.prompt();
    try {
      await installEvt.userChoice;
    } catch {}
    setInstallEvt(null);
  }

  function onSubmit(e) {
    e.preventDefault();
    fetchInfo(extractTikTokLink(link) || link);
  }

  const user = data?.author?.unique_id || "tiktok";
  const base = `${user}_${data?.id || "video"}`;

  return (
    <>
      {installEvt && (
        <button type="button" className="btn install" onClick={onInstall}>
          📲 App Install
        </button>
      )}

      <form className="card form" onSubmit={onSubmit}>
        <label htmlFor="link" className="label">
          TikTok link yahan dalein
        </label>
        <input
          id="link"
          className="input"
          type="url"
          inputMode="url"
          autoComplete="off"
          placeholder="https://vm.tiktok.com/..."
          value={link}
          onChange={(e) => setLink(e.target.value)}
        />
        <div className="row">
          <button type="button" className="btn ghost" onClick={onPaste} disabled={loading}>
            📋 Paste
          </button>
          <button type="submit" className="btn primary" disabled={loading}>
            {loading ? <span className="spinner" aria-label="Loading" /> : "Download"}
          </button>
        </div>
        {loading && <p className="hint">Video dhoond rahe hain… thora intezar karein</p>}
        {error && (
          <p className="error" role="alert">
            ⚠ {error}
          </p>
        )}
      </form>

      {data && (
        <section className="card result">
          <a
            className="author"
            href={`https://www.tiktok.com/@${encodeURIComponent(user)}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            {data.author.avatar ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img className="avatar" src={data.author.avatar} alt="" referrerPolicy="no-referrer" />
            ) : (
              <span className="avatar" />
            )}
            <span>
              <strong>{data.author.nickname || user}</strong>
              <small>@{user}</small>
            </span>
          </a>

          {data.video && (
            <video
              className="preview"
              src={data.video}
              poster={data.cover || undefined}
              controls
              playsInline
              preload="none"
            />
          )}

          {data.title && <p className="caption">{data.title}</p>}

          <div className="stats">
            <span>👁 {fmt(data.stats.views)}</span>
            <span>❤ {fmt(data.stats.likes)}</span>
            <span>💬 {fmt(data.stats.comments)}</span>
          </div>

          {data.video && (
            <a className="btn primary block" href={dl(data.video, `${base}.mp4`)}>
              ⬇ Video (No Watermark)
            </a>
          )}
          {data.music && (
            <a className="btn cyan block" href={dl(data.music, `${base}.mp3`)}>
              🎵 Sirf Audio (MP3)
            </a>
          )}

          {data.images.length > 0 && (
            <>
              <p className="hint">{data.images.length} photos — har photo par tap karke download karein</p>
              <div className="grid">
                {data.images.map((src, i) => (
                  <a key={src + i} className="tile" href={dl(src, `${base}_${i + 1}.jpg`)}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={src} alt={`Photo ${i + 1}`} loading="lazy" referrerPolicy="no-referrer" />
                    <span>⬇ {i + 1}</span>
                  </a>
                ))}
              </div>
            </>
          )}
        </section>
      )}
    </>
  );
}
