// Anonymous measurement events from the kit (POST /api/_site/events): one
// {name, path, props, sid} per call, kept in shipsite_events. Only the Worker's
// own code writes the paid funnel's names, so a browser's claim is refused.
const SERVER_ONLY = new Set(["purchase", "refund", "paid_task", "checkout_started", "checkout_completed"]);
const NAME_RE = /^[a-z][a-z0-9_]{1,39}$/;
const json = (body, status) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json; charset=utf-8", "Cache-Control": "no-store" } });
const hex = (n) => [...crypto.getRandomValues(new Uint8Array(n))].map((b) => b.toString(16).padStart(2, "0")).join("");

const WINDOW_MS = 60 * 1000;
const MAX_PER_WINDOW = 240;
const hits = new Map();
function limited(key) {
  const now = Date.now();
  const list = (hits.get(key) ?? []).filter((t) => now - t < WINDOW_MS);
  hits.set(key, list);
  if (list.length >= MAX_PER_WINDOW) return true;
  list.push(now);
  return false;
}

export async function handleEvents(request, env) {
  const url = new URL(request.url);
  if (url.pathname !== "/api/_site/events") return null;
  if (request.method !== "POST") return json({ ok: false, error: "method_not_allowed" }, 405);
  let body;
  try { body = await request.json(); } catch { body = null; }
  const name = String(body?.name ?? "");
  if (!NAME_RE.test(name)) return json({ ok: false, error: "invalid_name" }, 400);
  if (SERVER_ONLY.has(name)) return json({ ok: false, error: "server_only_event" }, 400);
  const path = /^\/[a-zA-Z0-9/_.-]{0,200}$/.test(String(body?.path ?? "")) ? String(body.path) : url.pathname;
  const rawProps = body?.props && typeof body.props === "object" && !Array.isArray(body.props) ? body.props : {};
  // A few short scalar values only: no text a visitor typed, no address, nothing that names them.
  const props = {};
  let kept = 0;
  for (const [key, value] of Object.entries(rawProps)) {
    if (kept >= 24 || !/^[a-z][a-z0-9_]{0,39}$/.test(key)) continue;
    if (typeof value === "number" || typeof value === "boolean") { props[key] = value; kept++; }
    else if (typeof value === "string" && value.length <= 100 && !/@|\b(?:https?:\/\/|\/api\/)/i.test(value)) { props[key] = value; kept++; }
  }
  if (!props.probe && request.headers.has("x-shipsite-probe")) props.probe = 1;
  if (env.SHIPSITE_EVENT_VERSION) props.site_version_id = String(env.SHIPSITE_EVENT_VERSION).slice(0, 80);
  // The visit id is kept only in session mode (consented); an aggregate count never keeps one.
  const sid = env.SHIPSITE_ANALYTICS_MODE === "session" && /^[0-9a-f]{16}$/.test(String(body?.sid ?? "")) ? String(body.sid) : "";
  if (limited(request.headers.get("x-shipsite-qa-visit") || request.headers.get("CF-Connecting-IP") || "anon")) return json({ ok: false, error: "rate_limited" }, 429);
  try {
    await env.DB.prepare("INSERT INTO shipsite_events (id, name, path, props, occurred_at, sid) VALUES (?, ?, ?, ?, ?, ?)")
      .bind("evt_" + hex(8), name, path, JSON.stringify(props), new Date().toISOString(), sid).run();
  } catch (error) {
    console.error("event-store-failed", error?.message);
    return json({ ok: false, error: "store_failed" }, 500);
  }
  return json({ ok: true });
}
