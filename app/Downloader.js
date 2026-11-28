"use client";

import { useCallback, useEffect, useRef, useState } from "react";

function fmt(n) {
  n = Number(n) || 0;
  if (n >= 1e9) return (n / 1e9).toFixed(1).replace(/\.0$/, "") + "B";
  if (n >= 1e6) return (n / 1e6).toFixed(1).replace(/\.0$/, "") + "M";
  if (n >= 1e3) return (n / 1e3).toFixed(1).replace(/\.0$/, "") + "K";
  return String(n);
}

// Accepts tiktok.com, www./m./vm./vt.tiktok.com (any subdomain), rejects look-alikes.
function isTikTokLink(value) {
  try {
    const u = new URL(String(value).trim());
    const h = u.hostname.toLowerCase();
    return /^https?:$/.test(u.protocol) && (h === "tiktok.com" || h.endsWith(".tiktok.com"));
  } catch {
    return false;
  }
}

function extractTikTokLink(text) {
  if (!text) return "";
  const matches = String(text).match(/https?:\/\/[^\s"'<>]+/gi) || [];
  const hit = matches.map((m) => m.replace(/[)\].,!?]+$/, "")).find(isTikTokLink);
  return hit || "";
}

// Same video? Ignores tracking params (?_r=, ?_t=, …), hash, case of host and trailing slash.
// Also matches when the new link contains the loaded video's id.
function normLink(value) {
  try {
    const u = new URL(String(value).trim());
    return (u.hostname.toLowerCase().replace(/^(www|m)\./, "") + u.pathname.replace(/\/+$/, "")).toLowerCase();
  } catch {
    return String(value || "").trim().toLowerCase();
  }
}

function sameTikTok(a, b, id) {
  if (!a || !b) return false;
  if (normLink(a) === normLink(b)) return true;
  return !!id && /^\d+$/.test(id) && new RegExp("/" + id + "(?:\\D|$)").test(String(a));
}

// Resolves once the page has focus (or after `ms`, whichever comes first).
function waitForFocus(ms) {
  if (document.hasFocus()) return Promise.resolve();
  return new Promise((resolve) => {
    const done = () => {
      clearTimeout(t);
      window.removeEventListener("focus", done);
      resolve();
    };
    const t = setTimeout(done, ms);
    window.addEventListener("focus", done);
  });
}

function dl(url, name) {
  return `/api/download?url=${encodeURIComponent(url)}&name=${encodeURIComponent(name)}`;
}

export default function Downloader() {
  const [link, setLink] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [hint, setHint] = useState("");
  const [data, setData] = useState(null);
  const [pulsePaste, setPulsePaste] = useState(false);
  const [installEvt, setInstallEvt] = useState(null);

  const abortRef = useRef(null); // in-flight /api/tiktok request
  const reqIdRef = useRef(0); // only the latest request may update state
  const freshIdRef = useRef(0); // only the latest fresh-start may apply its clipboard result
  const lastFreshRef = useRef(0); // debounce timestamp
  // What is on screen right now: the fetched link and its status.
  const shownRef = useRef({ link: "", id: "", status: "idle" }); // idle | loading | loaded | error

  const cancelRequest = useCallback(() => {
    reqIdRef.current++;
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
  }, []);

  const fetchInfo = useCallback(
    async (value) => {
      const url = (value || "").trim();
      cancelRequest();
      shownRef.current = { link: "", id: "", status: "idle" };
      setError("");
      setHint("");
      setData(null);
      setLoading(false);
      if (!url) {
        setError("Pehle TikTok ka link paste karein.");
        return;
      }
      if (!isTikTokLink(url)) {
        setError("Yeh TikTok ka link nahi lagta. Sahi link paste karein (tiktok.com wala).");
        return;
      }
      const myId = reqIdRef.current;
      const ctrl = new AbortController();
      abortRef.current = ctrl;
      setPulsePaste(false);
      setLoading(true);
      shownRef.current = { link: url, id: "", status: "loading" };
      try {
        const res = await fetch("/api/tiktok", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ url }),
          signal: ctrl.signal,
          cache: "no-store",
        });
        const json = await res.json().catch(() => ({}));
        if (myId !== reqIdRef.current) return;
        if (!res.ok) throw new Error(json.error || "Kuch ghalat ho gaya. Dobara try karein.");
        setData(json);
        shownRef.current = { link: url, id: String(json.id || ""), status: "loaded" };
      } catch (e) {
        if (myId !== reqIdRef.current || e?.name === "AbortError") return;
        shownRef.current = { link: url, id: "", status: "error" };
        setError(
          e instanceof TypeError
            ? "Internet connection check karein aur dobara try karein."
            : e.message || "Kuch ghalat ho gaya. Dobara try karein."
        );
      } finally {
        if (myId === reqIdRef.current) {
          setLoading(false);
          abortRef.current = null;
        }
      }
    },
    [cancelRequest]
  );

  // Fill the box with a link and fetch it right away (never auto-downloads the file).
  const loadLink = useCallback(
    (found) => {
      setLink(found);
      setPulsePaste(false);
      fetchInfo(found);
    },
    [fetchInfo]
  );

  const wipe = useCallback(() => {
    cancelRequest();
    shownRef.current = { link: "", id: "", status: "idle" };
    setLink("");
    setData(null);
    setError("");
    setHint("");
    setLoading(false);
    setPulsePaste(false);
  }, [cancelRequest]);

  // Runs on first load (initial = true) and whenever the app comes back to the foreground.
  //  - First load / share target: always a fresh start.
  //  - Resume: only a fresh start if the clipboard holds a DIFFERENT TikTok link than the
  //    one on screen. Same link (already loaded or loading), no link, or blocked → keep as is.
  const freshStart = useCallback(
    async (initial) => {
      const now = Date.now();
      if (now - lastFreshRef.current < 1000) return; // visibilitychange + focus fire together
      lastFreshRef.current = now;
      const myFresh = ++freshIdRef.current;

      if (initial) {
        wipe();
        // Share target (?text= / ?url= / ?title=) wins over the clipboard.
        const params = new URLSearchParams(window.location.search);
        const shared =
          extractTikTokLink(params.get("url")) ||
          extractTikTokLink(params.get("text")) ||
          extractTikTokLink(params.get("title"));
        if (window.location.search) window.history.replaceState(null, "", window.location.pathname);
        if (shared) {
          loadLink(shared);
          return;
        }
      }

      // readText() only works while the document has focus, and on resume
      // `visibilitychange` usually fires a moment before `focus` — so wait for it.
      const readClipboard = async () => {
        try {
          if (navigator.clipboard && navigator.clipboard.readText) return await navigator.clipboard.readText();
        } catch {}
        return null;
      };
      await waitForFocus(1500);
      if (myFresh !== freshIdRef.current) return;
      let text = await readClipboard();
      if (text === null && !document.hasFocus()) {
        await waitForFocus(1500); // focus arrived late: one retry
        if (myFresh !== freshIdRef.current) return;
        text = await readClipboard();
      }
      if (myFresh !== freshIdRef.current) return; // a newer fresh start took over
      const found = extractTikTokLink(text);

      if (initial) {
        if (found) loadLink(found);
        else setPulsePaste(true); // blocked/empty is silent: just highlight Paste
        return;
      }

      // Resume
      if (!found) return; // nothing new to show — keep the screen as it is
      const shown = shownRef.current;
      const busyOrDone = shown.status === "loaded" || shown.status === "loading";
      if (busyOrDone && sameTikTok(found, shown.link, shown.id)) return; // same video — leave the card alone
      wipe();
      loadLink(found);
    },
    [wipe, loadLink]
  );

  useEffect(() => {
    freshStart(true);
    const onVisible = () => {
      if (document.visibilityState === "visible") freshStart(false);
    };
    const onFocus = () => freshStart(false);
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", onFocus);
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", onFocus);
      cancelRequest();
    };
  }, [freshStart, cancelRequest]);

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
    setHint("");
    let text = "";
    try {
      text = await navigator.clipboard.readText();
    } catch {
      setPulsePaste(false);
      setHint("Box mein lamba daba kar Paste karein — link aate hi video khud load ho jayegi.");
      document.getElementById("link")?.focus();
      return;
    }
    const found = extractTikTokLink(text);
    if (found) {
      loadLink(found);
    } else {
      setHint("Clipboard mein TikTok link nahi mila. TikTok mein Share → Copy link karke wapas aayein.");
    }
  }

  // Long-press paste directly into the box also fetches automatically.
  function onInputPaste(e) {
    const found = extractTikTokLink(e.clipboardData?.getData("text"));
    if (found) {
      e.preventDefault();
      loadLink(found);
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
          onPaste={onInputPaste}
        />
        <div className="row">
          <button type="button" className={`btn ghost${pulsePaste ? " pulse" : ""}`} onClick={onPaste}>
            📋 Paste
          </button>
          <button type="submit" className="btn primary" disabled={loading}>
            {loading ? <span className="spinner" aria-label="Loading" /> : "Download"}
          </button>
        </div>
        {loading && <p className="hint">Video dhoond rahe hain… thora intezar karein</p>}
        {pulsePaste && !hint && !error && (
          <p className="hint">TikTok se link copy karke 📋 Paste dabayein</p>
        )}
        {hint && <p className="hint">{hint}</p>}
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
