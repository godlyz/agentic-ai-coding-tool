// The price table the pages render is complete and agrees with itself.
import { toolRows } from "../lib/prices.ts";

const rows = toolRows;
const out = [];
const m = (name, ok, value, unit, detail) => out.push({ name, ok, value, unit, detail });

m("tool rows present", rows.length >= 12, rows.length, "rows", ">= 12 published tools");
m("every row has name, runs, pricing, free", rows.every((r) => r.name && r.runs && r.pricing && typeof r.free === "boolean"), rows.filter((r) => !(r.name && r.runs && r.pricing)).length, "incomplete", "0 incomplete");
m("tool keys unique", new Set(rows.map((r) => r.key)).size === rows.length, new Set(rows.map((r) => r.key)).size, "keys", `${rows.length} rows`);
const runs = ["terminal", "editor", "cloud", "desktop"];
m("runs value is one the filter knows", rows.every((r) => runs.includes(r.runs.toLowerCase())), [...new Set(rows.map((r) => r.runs.toLowerCase()))].join(","), "", runs.join(","));
const free = rows.filter((r) => r.free).length;
m("free tiers exist", free >= 3, free, "free rows", ">= 3");
m("free flags agree with the pricing text", rows.every((r) => r.free === /free|\$0/i.test(r.pricing)), rows.filter((r) => r.free !== /free|\$0/i.test(r.pricing)).length, "differences", "0 unexplained");
m("every pricing states a price or a free tier", rows.every((r) => /\$|free/i.test(r.pricing)), rows.filter((r) => !/\$|free/i.test(r.pricing)).length, "rows without", "0");
m("every row links its vendor pricing page", rows.every((r) => /^https:\/\/[a-z0-9.-]+\//.test(r.source ?? "")), rows.filter((r) => !/^https:\/\//.test(r.source ?? "")).length, "rows without", "0");

for (const o of out) console.log("MEASURE " + JSON.stringify(o));
process.exit(out.every((o) => o.ok) ? 0 : 1);
