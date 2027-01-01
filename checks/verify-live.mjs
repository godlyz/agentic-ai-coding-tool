// Functional gate for this site: the home filter table, the compare tool and the contact form,
// in Chromium and WebKit, at desktop and phone width.
import { chromium, webkit } from "playwright";

const URL_ = process.env.SHIPSITE_URL;
const BROWSER = process.env.SHIPSITE_BROWSER === "webkit" ? "webkit" : "chromium";
const PAGES = ["/", "/compare/", "/prices/", "/contact/", "/privacy/", "/terms/", "/cookies/"];

const controls = [];
const consoleErrors = [];
const failedRequests = [];
const overflow = [];
const add = (name, ok, detail = "") => controls.push({ name, ok, detail: String(detail).slice(0, 120) });

function watch(page) {
  page.on("console", (m) => {
    if (m.type() !== "error") return;
    const text = m.text();
    if (/\[Report Only\]|report-only mode/i.test(text)) return;
    consoleErrors.push(`${new URL(page.url()).pathname}: ${text.slice(0, 160)}`);
  });
  page.on("requestfailed", (r) => failedRequests.push(`${new URL(page.url()).pathname}: ${r.url().slice(0, 120)} ${r.failure()?.errorText ?? ""}`));
  page.on("response", (r) => {
    if (r.status() >= 400 && r.url().startsWith(URL_)) failedRequests.push(`${r.url().slice(0, 120)} ${r.status()}`);
  });
}
async function checkOverflow(page, label) {
  const r = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, w: window.innerWidth }));
  if (r.sw > r.w) overflow.push(`${label} ${r.sw}>${r.w}`);
}
async function fits(page, selector, label) {
  const r = await page.evaluate((sel) => {
    const els = [...document.querySelectorAll(sel)];
    return els.map((e) => ({ s: e.tagName, bottom: Math.round(e.getBoundingClientRect().bottom), top: Math.round(e.getBoundingClientRect().top) }))
      .filter((x) => x.top >= 0).slice(0, 12);
  }, selector);
  const bad = r.filter((x) => x.bottom > 900);
  add(`${label} first-screen fit`, bad.length === 0, bad.map((b) => `${b.s}@${b.bottom}`).join(",") || "all within 900");
}

async function homeFlow(page, tag) {
  await page.goto(URL_ + "/", { waitUntil: "networkidle" });
  const rows = () => page.locator("#tool tbody tr").count();
  const all = await rows();
  add(`${tag} home table rows`, all >= 10, `${all} rows`);
  await page.fill("#tt-q", "cursor");
  add(`${tag} home search filters live`, (await rows()) < all && (await rows()) > 0, `${await rows()} for "cursor"`);
  const runOpt = await page.locator("#tt-runs option").evaluateAll((o) => o.map((x) => x.value).filter((v) => v !== "all"));
  const runWord = await page.locator("#tt-runs option").evaluateAll((o, v) => o.find((x) => x.value === v)?.textContent ?? "", runOpt[0]);
  await page.selectOption("#tt-runs", runOpt[0]);
  const cloudRows = await rows();
  await page.selectOption("#tt-free", "yes");
  const freeRows = await rows();
  add(`${tag} home selects narrow`, cloudRows > 0 && freeRows <= cloudRows, `${runOpt[0]} ${cloudRows}, free ${freeRows}`);
  const runsText = await page.locator("#tool tbody tr td:nth-child(2)").allTextContents();
  const rw = new RegExp(runWord.trim(), "i");
  add(`${tag} home runs column matches filter`, runsText.length > 0 && runsText.every((x) => rw.test(x)), runsText.slice(0, 2).join("|"));
  await page.click('[data-action="filter"]');
  await page.waitForSelector('#tool [data-state="success"]', { timeout: 5000 }).catch(() => {});
  add(`${tag} home Show matching tools applies`, (await page.getAttribute("#tool", "data-state")) === "success", `state ${await page.getAttribute("#tool", "data-state")}`);
  const countText = await page.locator("[data-count]").innerText();
  add(`${tag} home count line matches rows`, new RegExp(String(freeRows)).test(countText), countText.replace(/\s+/g, " ").slice(0, 80));
  await page.fill("#tt-q", "zzzz-no-such-tool");
  await page.locator("body").click();
  add(`${tag} home empty state`, (await rows()) === 0 && (await page.locator(".tool-empty").count()) === 1, `${await rows()} rows`);
  await page.click("text=Clear the filters");
  add(`${tag} home clear restores`, (await rows()) === all && (await page.inputValue("#tt-q")) === "", `${await rows()} rows`);
  await page.screenshot({ path: `.cache/home-${tag}.jpg`, type: "jpeg", quality: 60 });
  await fits(page, "#tool input, #tool select, #tool [data-action], #tool [data-tool-output]", tag);
}

async function compareFlow(page, tag) {
  await page.goto(URL_ + "/compare/", { waitUntil: "networkidle" });
  const out = '[data-tool-output][data-result]';
  add(`${tag} compare no result before input`, (await page.locator(out).count()) === 0, "no placeholder");
  const btn = page.locator('[data-action="compare"]');
  add(`${tag} compare button ready`, (await btn.getAttribute("aria-disabled")) !== "true", await btn.innerText());
  const opts = await page.locator("#ct-a option").evaluateAll((o) => o.map((x) => x.value));
  add(`${tag} compare options`, opts.length >= 10 && !opts.includes(""), `${opts.length} tools, no blank`);
  const disabledB = await page.locator(`#ct-b option[value="${opts[0]}"]`).getAttribute("disabled");
  add(`${tag} compare same tool cannot be picked`, disabledB !== null, `First tool option disabled in second select`);
  await page.selectOption("#ct-a", opts[0]);
  await page.selectOption("#ct-b", opts[1]);
  add(`${tag} compare button ready`, (await btn.getAttribute("aria-disabled")) !== "true", await btn.innerText());
  await page.click('[data-action="compare"]');
  await page.waitForSelector(out, { timeout: 5000 });
  const names = await page.locator(".compare-names th").allTextContents();
  const labelA = await page.locator("#ct-a option:checked").innerText();
  const labelB = await page.locator("#ct-b option:checked").innerText();
  add(`${tag} compare shows both tools`, names[0] === labelA && names[1] === labelB, names.join(" / "));
  const lines = await page.locator(".compare-table tbody tr").count();
  add(`${tag} compare rows`, lines >= 4, `${lines} lines`);
  await page.selectOption("#ct-a", opts[2]);
  add(`${tag} compare change clears result`, (await page.locator(out).count()) === 0, "cleared");
  await page.click("[data-shipsite-sample]");
  await page.waitForSelector(out, { timeout: 5000 });
  const sample = await page.locator(".compare-names th").allTextContents();
  add(`${tag} compare sample pair`, /claude/i.test(sample[0] ?? "") && /cursor/i.test(sample[1] ?? ""), sample.join(" / "));
  await fits(page, "#tool select, #tool [data-action], #tool [data-tool-output]", tag);
}

async function contactFlow(page, tag) {
  await page.goto(URL_ + "/contact/", { waitUntil: "networkidle" });
  await page.click('[data-action="send"]');
  add(`${tag} contact empty message refused`, (await page.locator('[data-error-message]').count()) === 1, await page.locator('[data-error-message]').innerText());
  await page.selectOption("#cf-topic", "missing");
  await page.fill("#cf-message", `Verify-live check ${tag} ${new Date().toISOString()}: a price check line.`);
  await page.fill("#cf-email", "not-an-email");
  await page.click('[data-action="send"]');
  await page.waitForFunction(() => document.querySelector("[data-shipsite-status]")?.textContent?.trim().length > 0, null, { timeout: 15000 });
  const line = await page.locator("[data-shipsite-status]").innerText();
  add(`${tag} contact bad email answers`, /valid|email/i.test(line) && (await page.getAttribute("#tool", "data-state")) === "error", line);
  await page.fill("#cf-email", "qa@example.com");
  await page.click('[data-action="send"]');
  await page.waitForFunction(() => document.querySelector('#tool[data-state="success"]'), null, { timeout: 15000 }).catch(() => {});
  const ok = await page.locator("[data-shipsite-status]").innerText();
  add(`${tag} contact stored`, (await page.getAttribute("#tool", "data-state")) === "success" && /sent|thank/i.test(ok), ok);
  await fits(page, "#tool select, #tool textarea, #tool input, #tool [data-action]", tag);
}

async function run(browserType, tag, phone) {
  const browser = await browserType.launch();
  const ctx = await browser.newContext(phone ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { viewport: { width: 1440, height: 900 } });
  if (phone) await ctx.addInitScript(() => { delete Navigator.prototype.gpu; });
  const page = await ctx.newPage();
  watch(page);
  for (const p of PAGES) {
    const res = await page.goto(URL_ + p, { waitUntil: "networkidle" });
    add(`${tag} ${p} answers 200`, res.status() === 200, String(res.status()));
    await checkOverflow(page, `${tag} ${p}`);
    const chrome = await page.evaluate(() => ({ header: !!document.querySelector("header"), footer: !!document.querySelector("footer"), main: document.querySelectorAll("main").length, h1: document.querySelectorAll("h1").length, skip: !!document.querySelector('a.ss-skip[href="#main"]') }));
    add(`${tag} ${p} chrome`, chrome.header && chrome.footer && chrome.main === 1 && chrome.h1 === 1 && chrome.skip, JSON.stringify(chrome));
  }
  const menu = await page.goto(URL_ + "/", { waitUntil: "networkidle" });
  await checkOverflow(page, `${tag} home`);
  await homeFlow(page, tag);
  await compareFlow(page, tag);
  await contactFlow(page, tag);
  // phone menu: a control that opens the nav
  const menuBtn = await page.locator("header details.ss-header-menu > summary:visible").count();
  const navLinks = await page.locator("header nav a:visible").count();
  add(`${tag} header phone nav`, !phone || menuBtn === 1 || navLinks >= 4, `${menuBtn} toggle(s), ${navLinks} visible links`);
  if (phone && menuBtn) {
    await page.click("header details.ss-header-menu > summary");
    await page.waitForTimeout(300);
    const open = (await page.locator("header details.ss-header-menu[open]").count())
      ? "true"
      : "false";
    const links = await page.locator("header a[href]").count();
    add(`${tag} phone menu opens`, open === "true" && links >= 4, `expanded ${open}, ${links} links`);
    await checkOverflow(page, `${tag} menu open`);
  }
  await browser.close();
}

await run(BROWSER === "webkit" ? webkit : chromium, BROWSER, false);
await run(BROWSER === "webkit" ? webkit : chromium, `${BROWSER}-phone`, true);

const ok = controls.every((c) => c.ok) && consoleErrors.length === 0 && failedRequests.length === 0 && overflow.length === 0;
console.log("VERIFY_LIVE " + JSON.stringify({ controls, overflow, consoleErrors, failedRequests }));
process.exit(ok ? 0 : 1);
