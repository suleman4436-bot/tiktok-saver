export const runtime = "edge";
export const dynamic = "force-dynamic";

const ALLOWED = [
  "tikwm.com",
  "tiktokcdn.com",
  "tiktokcdn-us.com",
  "tiktokv.com",
  "tiktok.com",
  "byteoversea.com",
  "ibyteimg.com",
  "muscdn.com",
];

function isAllowed(u) {
  if (u.protocol !== "https:") return false;
  if (u.username || u.password) return false;
  const h = u.hostname.toLowerCase().replace(/\.$/, "");
  return ALLOWED.some((d) => h === d || h.endsWith("." + d));
}

function cleanName(name, fallbackExt) {
  let n = String(name || "tiksave")
    .normalize("NFKD")
    .replace(/[^\w.\-]+/g, "_")
    .replace(/_+/g, "_")
    .replace(/^[._]+/, "")
    .slice(0, 100);
  if (!n) n = "tiksave";
  if (!/\.(mp4|mp3|jpe?g|png|webp)$/i.test(n)) n += "." + fallbackExt;
  return n;
}

function extFor(type) {
  if (!type) return "mp4";
  if (type.includes("audio")) return "mp3";
  if (type.includes("png")) return "png";
  if (type.includes("webp")) return "webp";
  if (type.includes("image")) return "jpg";
  return "mp4";
}

function text(msg, status) {
  return new Response(msg, { status, headers: { "Content-Type": "text/plain; charset=utf-8" } });
}

export async function GET(req) {
  const params = new URL(req.url).searchParams;
  const raw = params.get("url");
  if (!raw) return text("url missing", 400);

  let target;
  try {
    target = new URL(raw);
  } catch {
    return text("invalid url", 400);
  }
  if (!isAllowed(target)) return text("Forbidden domain", 403);

  let upstream;
  try {
    upstream = await fetch(target.toString(), {
      headers: {
        "User-Agent": "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/126 Mobile Safari/537.36",
        Referer: "https://www.tiktok.com/",
      },
      redirect: "follow",
    });
  } catch {
    return text("Upstream fetch failed", 502);
  }
  // Redirects must also stay inside the allowlist.
  try {
    if (upstream.url && !isAllowed(new URL(upstream.url))) return text("Forbidden redirect", 403);
  } catch {}
  if (!upstream.ok || !upstream.body) return text("Upstream error " + upstream.status, 502);

  const type = upstream.headers.get("content-type") || "application/octet-stream";
  const filename = cleanName(params.get("name"), extFor(type));
  const headers = new Headers({
    "Content-Type": type,
    "Content-Disposition": `attachment; filename="${filename}"; filename*=UTF-8''${encodeURIComponent(filename)}`,
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
  });
  const len = upstream.headers.get("content-length");
  if (len) headers.set("Content-Length", len);
  return new Response(upstream.body, { status: 200, headers });
}
