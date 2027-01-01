// Contact messages from the site's contact page (POST /api/_site/contact).
// Table shipsite_contact_messages (id, path, payload, created_at), read by the owner's Studio inbox.
const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 5;
const hits = new Map();

async function rateKey(request) {
  // QA browsers share one address: key them by the visit header when present.
  const who = request.headers.get("x-shipsite-qa-visit") || request.headers.get("CF-Connecting-IP") || "anon";
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`contact:${who}`));
  return [...new Uint8Array(digest)].slice(0, 12).map((b) => b.toString(16).padStart(2, "0")).join("");
}

function limited(key) {
  const now = Date.now();
  const list = (hits.get(key) ?? []).filter((t) => now - t < WINDOW_MS);
  hits.set(key, list);
  if (list.length >= MAX_PER_WINDOW) return true;
  list.push(now);
  return false;
}

const clip = (v, n) => String(v ?? "").trim().slice(0, n);
const json = (body, status) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json; charset=utf-8", "Cache-Control": "no-store" } });

export async function handleContact(request, env) {
  const url = new URL(request.url);
  if (url.pathname !== "/api/_site/contact") return null;
  if (request.method !== "POST") return json({ ok: false, error: "method_not_allowed" }, 405);
  let body;
  try { body = await request.json(); } catch { body = null; }
  const message = clip(body?.message, 4000);
  if (!message) return json({ ok: false, error: "empty_message" }, 400);
  const email = clip(body?.email, 200);
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ ok: false, error: "invalid_email" }, 400);
  const key = await rateKey(request);
  if (limited(key)) return json({ ok: false, error: "rate_limited" }, 429);
  const id = "msg_" + [...crypto.getRandomValues(new Uint8Array(8))].map((b) => b.toString(16).padStart(2, "0")).join("");
  const payload = JSON.stringify({
    name: clip(body?.name, 120),
    email,
    message,
    topic: clip(body?.topic, 40),
  });
  try {
    await env.DB.prepare("INSERT INTO shipsite_contact_messages (id, path, payload, created_at) VALUES (?, ?, ?, ?)")
      .bind(id, clip(body?.path, 200) || url.pathname.replace("/api/_site/contact", "/contact/"), payload, new Date().toISOString())
      .run();
  } catch (error) {
    console.error("contact-store-failed", error?.message);
    return json({ ok: false, error: "send_failed" }, 500);
  }
  return json({ ok: true });
}
