"use client";

// The site's own measurement loader (owner 2026-11-20: nothing is stamped by
// the platform renderer). Renders nothing; on a production build only it
// reads the owner's analyticsTags from lib/site-config.json and appends one
// script element per configured tag to <head>. Each vendor's bootstrap is
// written as ordinary code here, never as script text, so the CSP manifest's
// inline-script hashing keeps working and no script is ever built from a
// string of JS.
//
// Preview builds (NEXT_PUBLIC_BUILD_ENV != production) and local dev load no
// analytics at all, and every guard runs before anything is appended, so a
// tag added later or a duplicate render can never load a vendor twice: each
// script carries a data-analytics-tag marker that is checked first.

import { useEffect } from "react";
import { isPreviewDeployment, siteConfig } from "../lib/site-config";

type AnalyticsTags = {
  ga4?: string;
  clarity?: string;
  gtm?: string;
  cloudflare?: string;
  plausible?: { src?: string; domain?: string };
};

const MARKER = "data-analytics-tag";

function loadScript(id: string, src: string, attrs: Record<string, string> = {}) {
  if (document.head.querySelector(`script[${MARKER}="${id}"]`)) return;
  if (document.head.querySelector(`script[src="${src}"]`)) return;
  const script = document.createElement("script");
  script.src = src;
  script.async = true;
  script.setAttribute(MARKER, id);
  for (const [name, value] of Object.entries(attrs)) script.setAttribute(name, value);
  document.head.appendChild(script);
}

export default function AnalyticsTags() {
  useEffect(() => {
    // Production builds only: a preview or dev compile measures nothing.
    if (isPreviewDeployment()) return;
    const tags = (siteConfig.analyticsTags ?? {}) as AnalyticsTags;

    // GA4: the dataLayer/gtag bootstrap in code, then the loader script.
    if (tags.ga4) {
      const w = window as typeof window & {
        dataLayer?: unknown[];
        gtag?: (...args: unknown[]) => void;
      };
      w.dataLayer = w.dataLayer || [];
      if (!w.gtag) w.gtag = function gtag(...args: unknown[]) { w.dataLayer!.push(args); };
      w.gtag("js", new Date());
      w.gtag("config", tags.ga4);
      loadScript("ga4", `https://www.googletagmanager.com/gtag/js?id=${tags.ga4}`);
    }

    // Microsoft Clarity.
    if (tags.clarity) {
      type ClarityFn = ((...args: unknown[]) => void) & { q?: unknown[] };
      const w = window as typeof window & { clarity?: ClarityFn };
      if (!w.clarity) {
        const clarityQueue: unknown[] = [];
        const clarity = function (...args: unknown[]) {
          clarityQueue.push(args);
        } as ClarityFn;
        clarity.q = clarityQueue;
        w.clarity = clarity;
      }
      loadScript("clarity", `https://www.clarity.ms/tag/${tags.clarity}`);
    }

    // Google Tag Manager.
    if (tags.gtm) {
      const w = window as typeof window & { dataLayer?: unknown[] };
      w.dataLayer = w.dataLayer || [];
      w.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
      loadScript("gtm", `https://www.googletagmanager.com/gtm.js?id=${tags.gtm}`);
    }

    // Cloudflare Web Analytics: the beacon with its token attribute.
    if (tags.cloudflare) {
      loadScript("cloudflare", "https://static.cloudflareinsights.com/beacon.min.js", {
        "data-cf-beacon": JSON.stringify({ token: tags.cloudflare }),
      });
    }

    // Plausible: the src comes from the config, never written here; an https
    // URL only, and an invalid one is skipped without breaking the rest.
    if (tags.plausible?.src) {
      try {
        const url = new URL(tags.plausible.src);
        if (url.protocol === "https:") {
          const attrs: Record<string, string> = {};
          if (tags.plausible.domain) attrs["data-domain"] = tags.plausible.domain;
          loadScript("plausible", tags.plausible.src, attrs);
        }
      } catch {
        // An unparseable src contributes no script.
      }
    }
  }, []);

  return null;
}
