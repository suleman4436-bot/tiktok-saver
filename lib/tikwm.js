// All upstream (tikwm) logic lives here so it can be swapped for another
// provider (e.g. a RapidAPI TikTok API) without touching the UI.

const TIKWM_BASE = "https://www.tikwm.com";

function abs(u) {
  if (!u || typeof u !== "string") return null;
  if (u.startsWith("//")) return "https:" + u;
  if (u.startsWith("/")) return TIKWM_BASE + u;
  return u;
}

export function isTikTokUrl(input) {
  if (!input || typeof input !== "string") return false;
  try {
    const u = new URL(input.trim());
    if (u.protocol !== "https:" && u.protocol !== "http:") return false;
    const h = u.hostname.toLowerCase();
    return h === "tiktok.com" || h.endsWith(".tiktok.com");
  } catch {
    return false;
  }
}

export async function fetchTikTok(link) {
  const body = new URLSearchParams({ url: link.trim(), hd: "1" });
  const res = await fetch(TIKWM_BASE + "/api/", {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
      "User-Agent": "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/126 Mobile Safari/537.36",
      Accept: "application/json",
    },
    body,
    cache: "no-store",
  });
  if (!res.ok) {
    const err = new Error("upstream_http_" + res.status);
    err.kind = "upstream";
    throw err;
  }
  const json = await res.json().catch(() => null);
  if (!json || json.code !== 0 || !json.data) {
    const err = new Error((json && json.msg) || "upstream_error");
    err.kind = "not_found";
    throw err;
  }
  return normalize(json.data);
}

function normalize(d) {
  const author = d.author || {};
  const images = Array.isArray(d.images) ? d.images.map(abs).filter(Boolean) : [];
  return {
    id: String(d.id || ""),
    title: d.title || "",
    cover: abs(d.origin_cover || d.cover),
    duration: Number(d.duration) || 0,
    video: images.length ? null : abs(d.hdplay || d.play),
    music: abs(d.music || (d.music_info && d.music_info.play)),
    images,
    stats: {
      views: Number(d.play_count) || 0,
      likes: Number(d.digg_count) || 0,
      comments: Number(d.comment_count) || 0,
    },
    author: {
      nickname: author.nickname || "",
      unique_id: author.unique_id || "",
      avatar: abs(author.avatar),
    },
  };
}
