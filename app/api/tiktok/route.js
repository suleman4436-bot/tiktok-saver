import { fetchTikTok, isTikTokUrl } from "@/lib/tikwm";

export const runtime = "edge";
export const dynamic = "force-dynamic";

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  });
}

async function handle(link) {
  if (!link || !isTikTokUrl(link)) {
    return json({ error: "Yeh TikTok ka link nahi lagta. Sahi link paste karein (tiktok.com wala)." }, 400);
  }
  try {
    const data = await fetchTikTok(link);
    if (!data.video && !data.images.length) {
      return json({ error: "Is post mein video ya photos nahi milin." }, 404);
    }
    return json(data);
  } catch (e) {
    if (e.kind === "not_found") {
      return json({ error: "Video nahi mili. Shayad private hai ya delete ho chuki hai." }, 404);
    }
    return json({ error: "Server abhi jawab nahi de raha. Thori dair baad dobara try karein." }, 502);
  }
}

export async function POST(req) {
  let link = "";
  const ct = req.headers.get("content-type") || "";
  try {
    if (ct.includes("application/json")) link = (await req.json()).url;
    else link = (await req.formData()).get("url");
  } catch {}
  return handle(typeof link === "string" ? link : "");
}

export async function GET(req) {
  return handle(new URL(req.url).searchParams.get("url") || "");
}
