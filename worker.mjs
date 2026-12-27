// CSP script-src (CSP_SCRIPT_SRC wrangler var):
//   unset / anything else -> no script-src of either kind (the default). The
//                            enforced header still carries base-uri,
//                            object-src, frame-src, frame-ancestors and
//                            form-action on every response.
//   "enforce"             -> script-src joins the enforced header, by an
//                            explicit per-site decision.
// The default used to be Content-Security-Policy-Report-Only with no report
// endpoint: it enforced nothing, reported nowhere, and every browser logged a
// console error about it on every page, which the QA tester reported as the
// site's defect (Mashup Creator run_0a7bd2d5-2e9-infra-qa, 2026-11-14).
// Enforcing by default is not safe yet: the sites' ad and analytics tags load
// scripts the allowlist cannot foresee, and a blocked script is a broken tool
// or lost revenue that nothing on the page reports.
// The enforce allowlist comes from dist/__shipsite/csp.json (written by the
// postbuild generate-csp-manifest.mjs): per-route sha256 hashes for inline
// scripts plus the sanctioned external script hosts, with 'wasm-unsafe-eval'
// and blob: for the in-browser tools (WebAssembly decoders, blob-URL workers
// and audio worklets). A missing manifest or an unmapped route fails open: no
// script-src is sent for that response, with a console note so the gap is
// observable.
const cspManifestCache = new WeakMap();

// The site's analytics report through its own Content-Security-Policy. A
// feature that reaches another host (sign-in, payments, a model download)
// adds that host to the header's connect-src or script-src; the measurement
// hosts stay beside it, whatever else the header names. Pitch Changer
// (2026-12-10): the build that turned sign-in on wrote `connect-src 'self'`
// plus Google's sign-in hosts, and every GA4 and Plausible hit was refused
// while the page still carried both tags. withMeasurementHosts runs on the
// final header, so the header can grow anywhere above it. A directive the
// header leaves out allows everything already; with default-src only, the
// directive is spelled out from it. Must stay a superset of what
// shared/measurement-csp.ts reads on the live page.
const MEASUREMENT_SCRIPT_HOSTS = [
  "https://www.googletagmanager.com", "https://*.googletagmanager.com",
  "https://www.google-analytics.com", "https://*.google-analytics.com",
  "https://www.clarity.ms", "https://*.clarity.ms",
  "https://static.cloudflareinsights.com",
  "https://plausible.io",
];
const MEASUREMENT_CONNECT_HOSTS = [
  ...MEASUREMENT_SCRIPT_HOSTS,
  "https://*.analytics.google.com", "https://www.google.com",
  "https://cloudflareinsights.com",
];

/** `policy` with the measurement hosts (plus `extraHosts`: the site's own Plausible and ad hosts from csp.json) in its connect-src and script-src. */
export function withMeasurementHosts(policy, extraHosts = []) {
  const parts = String(policy ?? "").split(";").map((part) => part.trim()).filter(Boolean);
  const named = (name) => parts.findIndex((part) => part.split(/\s+/)[0].toLowerCase() === name);
  const fallback = named("default-src");
  for (const [directive, hosts] of [["connect-src", MEASUREMENT_CONNECT_HOSTS], ["script-src", MEASUREMENT_SCRIPT_HOSTS]]) {
    let at = named(directive);
    if (at < 0) {
      if (fallback < 0) continue;
      parts.push(`${directive} ${parts[fallback].split(/\s+/).slice(1).join(" ")}`.trim());
      at = parts.length - 1;
    }
    const [name, ...sources] = parts[at].split(/\s+/);
    const kept = sources.filter((source) => source.toLowerCase() !== "'none'");
    const have = new Set(kept.map((source) => source.toLowerCase()));
    const added = [...hosts, ...extraHosts.filter((host) => /^https:\/\/[a-z0-9*.-]+$/i.test(String(host)))].filter((host) => !have.has(host.toLowerCase()) && have.add(host.toLowerCase()));
    if (!added.length && kept.length === sources.length) continue;
    parts[at] = [name, ...(kept.length || added.length ? [...kept, ...added] : ["'none'"])].join(" ");
  }
  return parts.join("; ");
}

function loadCspManifest(env, requestUrl) {
  let cached = cspManifestCache.get(env.ASSETS);
  if (!cached) {
    cached = env.ASSETS.fetch(new URL("/__shipsite/csp.json", requestUrl))
      .then(async (response) => {
        if (!response.ok) throw new Error(`status_${response.status}`);
        const manifest = await response.json();
        if (!manifest || typeof manifest !== "object" || typeof manifest.routes !== "object" || manifest.routes === null) {
          throw new Error("malformed_manifest");
        }
        return manifest;
      })
      .catch((error) => {
        console.warn(`csp-manifest-unavailable: withholding script-src (fail-open): ${error?.message ?? error}`);
        return null;
      });
    cspManifestCache.set(env.ASSETS, cached);
  }
  return cached;
}

// Request pathname -> manifest route key. Must stay behavior-identical to
// routeKeyForDistPath in scripts/generate-csp-manifest.mjs.
export function cspRouteKey(pathname) {
  let path = pathname;
  if (path.endsWith("/index.html")) path = path.slice(0, -"/index.html".length);
  else if (path.endsWith(".html")) path = path.slice(0, -".html".length);
  while (path.length > 1 && path.endsWith("/")) path = path.slice(0, -1);
  return path === "" ? "/" : path;
}

// huggingface.co answers a model download whose Referer is a *.workers.dev
// page with a 404 and no CORS header, while the same request with no Referer,
// or with a custom-domain or pages.dev Referer, gets its CDN redirect and
// Access-Control-Allow-Origin (measured 2026-11-17). Under
// strict-origin-when-cross-origin every preview's on-device model failed to
// load and the tool fell back silently (Mashup Creator HTDemucs). A page on
// workers.dev (previews, dev Workers, a site with no domain yet) therefore
// sends no Referer off its own origin; a site on its own domain keeps the
// default policy, so ad networks, partners' referral reports and API keys
// restricted by referrer still see where the visitor came from. Must stay
// behavior-identical to referrerPolicyFor in worker.backend.mjs.
export function referrerPolicyFor(requestUrl) {
  let host = "";
  try { host = new URL(requestUrl).hostname.toLowerCase(); } catch { /* unparsable: strictest */ return "same-origin"; }
  return host === "workers.dev" || host.endsWith(".workers.dev") ? "same-origin" : "strict-origin-when-cross-origin";
}

// Search hygiene the asset layer leaves out (claude-seo audit of Beat Maker,
// 2026-11-18). Must stay behavior-identical to the same functions in
// worker.backend.mjs.
// - A visitor or crawler on plain http is sent to https once, permanently.
//   HSTS only works after a first https visit, and http answered 200, so
//   every page also existed at a second, insecure URL. Local hosts
//   (wrangler dev, the local stack) keep http.
export function httpsRedirectFor(requestUrl) {
  let url;
  try { url = new URL(requestUrl); } catch { return null; }
  if (url.protocol !== "http:") return null;
  const host = url.hostname.toLowerCase();
  if (host === "localhost" || host.endsWith(".localhost") || /^[\d.]+$/.test(host) || host.startsWith("[")) return null;
  url.protocol = "https:";
  return url.toString();
}

// - A page or crawler request is moved with 301. Any other method (a
//   webhook or form POST sent to http) gets 308, because a 301 lets the
//   client resend it as a GET without its body.
export function httpsRedirectStatus(method) {
  return method === "GET" || method === "HEAD" ? 301 : 308;
}

// - The asset layer's trailing-slash redirect (/pricing -> /pricing/) is a
//   307, which says "temporary"; the slash URL is the canonical one for
//   good, so the redirect says so (308 keeps the method like 307 does).
export function permanentRedirectStatus(status) {
  return status === 307 ? 308 : status;
}

// - Next's hashed build output (/_next/static/), and the platform files
//   emit-static-assets.mjs names by their hash (/__shipsite/static/), never
//   change under their name, yet they were served max-age=0, so every page
//   view re-checked every script and stylesheet. Hashed files are cached for
//   a year, on a 304 too, since a revalidation answer replaces the cached
//   headers.
export function cacheControlFor(pathname, status) {
  return (status === 200 || status === 304) && (pathname.startsWith("/_next/static/") || pathname.startsWith("/__shipsite/static/")) ? "public, max-age=31536000, immutable" : null;
}

export function publicHostRedirect(request, env) {
  if (env.SHIPSITE_ENVIRONMENT !== "production" || !["GET", "HEAD"].includes(request.method)) return null;
  const url = new URL(request.url);
  let site;
  try { site = new URL(env.NEXT_PUBLIC_SITE_URL); } catch { return null; }
  if (site.protocol !== "https:" || site.port || site.pathname !== "/" || url.port || url.protocol !== "https:" ||
      !site.hostname.includes(".") || /(?:^|\.)(?:workers\.dev|pages\.dev|localhost)$/.test(site.hostname)) return null;
  const twin = site.hostname.startsWith("www.") ? site.hostname.slice(4) : "www." + site.hostname;
  if (url.hostname !== twin || !/^\/(?:[a-z0-9-]+\/)*[a-z0-9-]*$|^\/(?:robots\.txt|sitemap\.xml)$/i.test(url.pathname) ||
      /\/(?:api|auth|oauth|callback|login|logout|sign-?in|sign-?up|account|billing|checkout|pay|payment|webhook|admin)(?:\/|$)/i.test(url.pathname) ||
      /(?:^|[?&])(?:code|token|state|session_id)=/i.test(url.search)) return null;
  url.hostname = site.hostname;
  return url.href;
}

// Keep only public content-addressed styles at the edge. Never substitute a
// different version for a replay, or cache the HTML of a missing asset.
async function retainedStyle(request, response, env, ctx) {
  const url = new URL(request.url);
  if (env.SHIPSITE_ENVIRONMENT !== "production" || request.method !== "GET" || url.search ||
      request.headers.has("Authorization") || request.headers.has("Range") ||
      !/^\/(?:_next\/static\/(?:chunks|css)|__shipsite\/static)\/(?:recipe\.)?[a-z0-9_-]{8,}\.css$/i.test(url.pathname)) return response;
  try {
    const cache = globalThis.caches?.default;
    if (!cache) return response;
    if (response.status === 404) {
      const old = await cache.match(url.href);
      if (old?.status === 200 && old.headers.get("X-Shipsite-Style") === "1" && /^text\/css\b/i.test(old.headers.get("Content-Type"))) return old;
    }
    if (ctx?.waitUntil && response.status === 200 && /^text\/css\b/i.test(response.headers.get("Content-Type")) &&
        !response.headers.has("Set-Cookie") && !/private|no-store/i.test(response.headers.get("Cache-Control"))) {
      const copy = new Response(response.clone().body, { headers: {
        "Content-Type": "text/css; charset=utf-8", "Cache-Control": "public, max-age=2592000, immutable", "X-Shipsite-Style": "1",
      } });
      ctx.waitUntil(cache.put(url.href, copy).catch(() => {}));
    }
  } catch { /* Cache availability never blocks asset delivery. */ }
  return response;
}

// ---------------------------------------------------------------------------
// The site's own backend: /api/_site/events (anonymous usage events) and
// /api/_site/contact (the contact form). Storage is the site's own D1
// database, binding DB. GET on any /api address gives a visitor a small page
// pointing back to the site, never raw JSON or an error.

const API_HELP_PAGE = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Agentic AI Coding Tool</title>
<style>
  body { margin: 0; background: #f4f7f7; color: #173237; font-family: system-ui, -apple-system, "Segoe UI", sans-serif; }
  main { max-width: 34rem; margin: 0 auto; padding: 4rem 1.5rem 3rem; }
  h1 { font-size: 1.6rem; line-height: 1.25; margin: 0 0 0.75rem; }
  p { line-height: 1.6; margin: 0 0 1rem; }
  a { color: #0e5a63; }
</style>
</head>
<body>
<main>
<h1>Agentic AI Coding Tool</h1>
<p>This address is part of the site&rsquo;s own machinery &mdash; the contact form and anonymous usage counters use it. There is nothing to read here.</p>
<p><a href="/">Go to the home page</a> or <a href="/contact/">contact us</a>.</p>
</main>
</body>
</html>`;

function apiJson(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  });
}

function apiHelpPage(status) {
  return new Response(API_HELP_PAGE, {
    status,
    headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" },
  });
}

const HEX16 = /^[0-9a-f]{16}$/;
const EVENT_NAME = /^[a-z][a-z0-9_]{1,39}$/;
// Names only the Worker itself may record (a granted purchase, a refund);
// the browser never sends them, and a request that tries is refused with
// nothing stored.
const RESERVED_EVENT_NAMES = new Set([
  "checkout_started", "checkout_completed", "purchase", "refund",
  "paid_task", "checkout_expired", "payment_failed",
]);

function randomHexId(prefix) {
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  return prefix + Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function stripTags(value) {
  return String(value ?? "").replace(/<[^>]*>/g, "");
}

// Event props stay a handful of short scalar values (a format, a duration, a
// probe or funnel tag). Anything the visitor typed, an email address, a
// longer text or a nested object is dropped before the row is stored, so no
// identifier and no query string ever lands in the table.
function sanitizeProps(props) {
  const out = {};
  if (!props || typeof props !== "object" || Array.isArray(props)) return out;
  for (const [key, value] of Object.entries(props)) {
    if (Object.keys(out).length >= 16) break;
    if (!/^[A-Za-z][A-Za-z0-9_]{0,39}$/.test(key)) continue;
    if (typeof value === "number" && Number.isFinite(value)) out[key] = Math.round(value * 1000) / 1000;
    else if (typeof value === "boolean") out[key] = value;
    else if (typeof value === "string") {
      const text = stripTags(value).trim().slice(0, 200);
      if (!text || text.includes("@")) continue;
      out[key] = text;
    }
  }
  return out;
}

// Hourly in-memory buckets, keyed on the QA visit header when it is present
// and never on the address alone; the limits are generous enough that no
// real visit meets them.
const rateBuckets = new Map();
function rateLimited(key, limit, now = Date.now()) {
  if (!key) return false;
  const window = Math.floor(now / 3600000) * 3600000;
  const entry = rateBuckets.get(key);
  const count = entry && entry.window === window ? entry.count : 0;
  if (count >= limit) return true;
  rateBuckets.set(key, { window, count: count + 1 });
  if (rateBuckets.size > 5000) for (const [k, v] of rateBuckets) if (v.window !== window) rateBuckets.delete(k);
  return false;
}

function visitorKey(request) {
  const visit = (request.headers.get("x-shipsite-qa-visit") || "").trim();
  if (visit) return `visit:${visit.slice(0, 80)}`;
  const address = (request.headers.get("cf-connecting-ip") || "").trim();
  return address ? `ip:${address.slice(0, 60)}` : "";
}

async function readJson(request) {
  try {
    return await request.json();
  } catch {
    return undefined;
  }
}

// POST /api/_site/events — the page's event kit. Accepts the kit's single
// {name, path, props, sid} or a {events: [...]} batch, also with an empty
// sid in aggregate mode; a refused body is a 4xx, never a 404.
async function eventsPost(request, env) {
  if (!env.DB) return apiJson({ ok: false, error: "storage_unavailable" }, 503);
  const body = await readJson(request);
  const list = Array.isArray(body?.events) ? body.events : [body];
  if (!list.length || list.length > 25 || list.some((event) => !event || typeof event !== "object" || Array.isArray(event))) {
    return apiJson({ ok: false, error: "bad_request" }, 400);
  }
  const visitKey = visitorKey(request);
  if (visitKey && rateLimited(`events:${visitKey}`, 600)) return apiJson({ ok: false, error: "rate_limited" }, 429);
  const probe = request.headers.get("x-shipsite-probe") === "1" || request.headers.has("x-shipsite-qa-visit");
  const occurredAt = new Date().toISOString();
  const statements = [];
  for (const event of list) {
    const name = typeof event.name === "string" ? event.name : "";
    if (!EVENT_NAME.test(name)) return apiJson({ ok: false, error: "bad_name" }, 400);
    if (RESERVED_EVENT_NAMES.has(name)) return apiJson({ ok: false, error: "reserved_name" }, 400);
    const path = typeof event.path === "string" && event.path.startsWith("/") ? event.path.slice(0, 300) : "/";
    const props = sanitizeProps(event.props);
    if (probe && props.probe === undefined) props.probe = 1;
    if (props.site_version_id === undefined && env.SHIPSITE_EVENT_VERSION) {
      props.site_version_id = String(env.SHIPSITE_EVENT_VERSION);
    }
    // Aggregate events carry no sid: an empty one is stored as ''.
    const sid = typeof event.sid === "string" && HEX16.test(event.sid) ? event.sid : "";
    statements.push(
      env.DB
        .prepare("INSERT INTO shipsite_events (id, name, path, props, occurred_at, sid) VALUES (?, ?, ?, ?, ?, ?)")
        .bind(randomHexId("evt_"), name, path, JSON.stringify(props).slice(0, 2000), occurredAt, sid),
    );
  }
  try {
    await env.DB.batch(statements);
  } catch (error) {
    console.warn(`events-store-failed: ${error?.message ?? error}`);
    return apiJson({ ok: false, error: "storage_failed" }, 500);
  }
  return apiJson({ ok: true, stored: statements.length });
}

// POST /api/_site/contact — the contact form. Validates again server-side,
// strips HTML, rate-limits per visitor and keeps the message in D1 so the
// owner can reply.
async function contactPost(request, env) {
  if (!env.DB) return apiJson({ ok: false, error: "storage_unavailable" }, 503);
  const body = await readJson(request);
  if (!body || typeof body !== "object" || Array.isArray(body)) return apiJson({ ok: false, error: "bad_request" }, 400);
  const email = stripTags(body.email).trim().slice(0, 254);
  const message = stripTags(body.message).trim().slice(0, 4000);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return apiJson({ ok: false, error: "invalid_email" }, 400);
  if (message.length < 10 || message.length > 4000) return apiJson({ ok: false, error: "invalid_message" }, 400);
  const visitKey = visitorKey(request);
  if (visitKey && rateLimited(`contact:${visitKey}`, 8)) return apiJson({ ok: false, error: "rate_limited" }, 429);
  const path = typeof body.path === "string" && body.path.startsWith("/") ? body.path.slice(0, 300) : "/contact/";
  const payload = JSON.stringify({
    name: stripTags(body.name).trim().slice(0, 200),
    email,
    kind: stripTags(body.kind).trim().slice(0, 40),
    message,
  });
  try {
    await env.DB
      .prepare("INSERT INTO shipsite_contact_messages (id, path, payload, created_at) VALUES (?, ?, ?, ?)")
      .bind(randomHexId("msg_"), path, payload, new Date().toISOString())
      .run();
  } catch (error) {
    console.warn(`contact-store-failed: ${error?.message ?? error}`);
    return apiJson({ ok: false, error: "storage_failed" }, 500);
  }
  return apiJson({ ok: true });
}

// The API answers with the same security header envelope as every page.
async function serveApi(request, env) {
  const url = new URL(request.url);
  const route = url.pathname.replace(/\/+$/, "") || "/api";
  let response;
  if (request.method.toUpperCase() === "POST") {
    if (route === "/api/_site/events") response = await eventsPost(request, env);
    else if (route === "/api/_site/contact") response = await contactPost(request, env);
    else response = apiHelpPage(404);
  } else {
    response = apiHelpPage(200);
  }
  const headers = new Headers(response.headers);
  const preview = env.SHIPSITE_ENVIRONMENT === "preview";
  headers.set("Content-Security-Policy", `base-uri 'self'; object-src 'none'; frame-src 'self' https://www.youtube-nocookie.com; frame-ancestors ${preview ? "https://shipsite.ai https://www.shipsite.ai" : "'none'"}; form-action 'self' https://accounts.google.com https://connect.stripe.com`);
  headers.set("Strict-Transport-Security", "max-age=31536000; includeSubDomains; preload");
  headers.set("X-Content-Type-Options", "nosniff");
  if (!preview) headers.set("X-Frame-Options", "DENY");
  if (preview) headers.set("X-Robots-Tag", "noindex, nofollow");
  headers.set("Referrer-Policy", referrerPolicyFor(request.url));
  headers.set("Permissions-Policy", "camera=(), microphone=(self), geolocation=()");
  if (env.CF_VERSION_METADATA?.id) headers.set("X-Shipsite-Worker-Version", env.CF_VERSION_METADATA.id);
  return new Response(response.body, { status: response.status, headers });
}

export default {
  async fetch(request, env, ctx) {
    const secureUrl = httpsRedirectFor(request.url);
    if (secureUrl) return new Response(null, { status: httpsRedirectStatus(request.method), headers: { Location: secureUrl, "Cache-Control": "public, max-age=3600" } });
    const canonical = publicHostRedirect(request, env);
    if (canonical) return Response.redirect(canonical, 308);
    // The site's own backend (/api/_site/*) answers here, before the asset
    // layer; every other request stays a page or a file.
    if (new URL(request.url).pathname.startsWith("/api/")) return serveApi(request, env);
    const response = await retainedStyle(request, await env.ASSETS.fetch(request), env, ctx);
    const headers = new Headers(response.headers);
    const cacheControl = cacheControlFor(new URL(request.url).pathname, response.status);
    if (cacheControl) headers.set("Cache-Control", cacheControl);
    // The assets layer answers a miss (404) with no Content-Type header at
    // all. Paired with the nosniff header this worker always sets, firefox
    // reports any such script/style miss as `blocked due to MIME type ("")
    // mismatch` — which reads like a serving bug and buried a propagation
    // 404 behind a MIME mystery (run_2873ca24-9c0-infra, 2026-08-12). A body
    // without a declared type is served as plain text, so the block message
    // names an honest type and the 404 stays diagnosable as a 404.
    if (!headers.has("Content-Type")) headers.set("Content-Type", "text/plain; charset=utf-8");
    const preview = env.SHIPSITE_ENVIRONMENT === "preview";
    headers.set("Content-Security-Policy", `base-uri 'self'; object-src 'none'; frame-src 'self' https://www.youtube-nocookie.com; frame-ancestors ${preview ? "https://shipsite.ai https://www.shipsite.ai" : "'none'"}; form-action 'self' https://accounts.google.com https://connect.stripe.com`);
    headers.set("Strict-Transport-Security", "max-age=31536000; includeSubDomains; preload");
    headers.set("X-Content-Type-Options", "nosniff");
    if (!preview) headers.set("X-Frame-Options", "DENY");
    else headers.delete("X-Frame-Options");
    headers.set("Referrer-Policy", referrerPolicyFor(request.url));
    headers.set("Permissions-Policy", "camera=(), microphone=(self), geolocation=()");
    if (env.CF_VERSION_METADATA?.id) headers.set("X-Shipsite-Worker-Version", env.CF_VERSION_METADATA.id);
    const enforceScriptSrc = String(env.CSP_SCRIPT_SRC ?? "").toLowerCase() === "enforce";
    if (enforceScriptSrc && (headers.get("Content-Type") ?? "").toLowerCase().includes("text/html")) {
      const manifest = await loadCspManifest(env, request.url);
      // Unknown paths serve the exported 404 page, so its hashes are the
      // right ones for every 404 response regardless of the requested path.
      const routeKey = response.status === 404 ? "/404" : cspRouteKey(new URL(request.url).pathname);
      const hashes = manifest?.routes?.[routeKey];
      if (Array.isArray(hashes)) {
        const hosts = Array.isArray(manifest.hosts) ? manifest.hosts : [];
        const scriptSrc = ["script-src 'self' 'wasm-unsafe-eval' blob:", ...hosts, ...hashes.map((hash) => `'${hash}'`)].join(" ");
        headers.set("Content-Security-Policy", `${headers.get("Content-Security-Policy")}; ${scriptSrc}; worker-src 'self' blob:`);
      } else if (manifest) {
        console.warn(`csp-route-unmapped:${routeKey} — withholding script-src (fail-open)`);
      }
    }
    const policy = headers.get("Content-Security-Policy") ?? "";
    if (/(^|;)\s*(connect-src|script-src|default-src)\s/i.test(policy) && (headers.get("Content-Type") ?? "").toLowerCase().includes("text/html")) {
      const manifest = await loadCspManifest(env, request.url);
      headers.set("Content-Security-Policy", withMeasurementHosts(policy, Array.isArray(manifest?.hosts) ? manifest.hosts : []));
    }
    const status = permanentRedirectStatus(response.status);
    return new Response(response.body, { status, statusText: status === response.status ? response.statusText : "Permanent Redirect", headers });
  },
};
