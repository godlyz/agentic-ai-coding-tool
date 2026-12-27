"use client";
// The site's shared chrome: the header and the footer every page renders.
// The header is a client component so aria-current follows the real pathname
// (usePathname) no matter which page renders it; the config comes in as a
// prop, because a client component never imports lib/site-config. The skip
// link, the brand, the nav (config.nav plus the contact page), the phone
// menu, the footer groups and the owner's footer note all render here, so
// the platform adds nothing to any page.
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { uiStringsFor } from "@/lib/ui-strings";
import { SiteEvents } from "@/components/SiteEvents";
import type { SiteConfig } from "@/lib/site-config";

const CONTACT_PATH = "/contact/";

function stripTrailingSlash(path: string): string {
  return path.length > 1 ? path.replace(/\/+$/, "") : path;
}

export function SiteHeader({ config, currentPath }: { config: SiteConfig; currentPath?: string }) {
  const t = uiStringsFor(config.language);
  const pathname = usePathname();
  const here = stripTrailingSlash(pathname ?? currentPath ?? "/");
  const nav: { label: string; href: string }[] = config.nav.map((item) => ({ label: item.label, href: item.href }));
  const contact = config.routes.find((route) => route.path === CONTACT_PATH);
  if (contact && !nav.some((item) => item.href === CONTACT_PATH)) {
    nav.push({ label: contact.navLabel ?? "Contact", href: contact.path });
  }
  const [menuOpen, setMenuOpen] = useState(false);
  const navRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    const onDown = (event: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(event.target as Node)) setMenuOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onDown);
    };
  }, [menuOpen]);

  return (
    <>
      <SiteEvents />
      <a className="ss-skip" href="#main">
        {t.skip}
      </a>
      <header className="ss-header">
        <div className="wrap ss-header-row">
          <a className="brand" href="/" aria-label={config.brandName}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="brand-logo" src={config.brandLogo ?? ""} alt="" width={28} height={28} />
            <span className="brand-name">{config.brandName}</span>
          </a>
          <nav className="ss-nav" aria-label={t.navAria} ref={navRef}>
            <ul className="ss-nav-list">
              {nav.map((item) => (
                <li key={item.href}>
                  <a href={item.href} aria-current={stripTrailingSlash(item.href) === here ? "page" : undefined}>
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
            <button
              className="ss-menu-btn"
              type="button"
              aria-expanded={menuOpen}
              aria-controls="ss-menu-panel"
              onClick={() => setMenuOpen((open) => !open)}
            >
              {menuOpen ? t.menuClose : t.menu}
            </button>
            {menuOpen ? (
              <div className="ss-menu-panel" id="ss-menu-panel">
                <ul>
                  {nav.map((item) => (
                    <li key={item.href}>
                      <a
                        href={item.href}
                        aria-current={stripTrailingSlash(item.href) === here ? "page" : undefined}
                        onClick={() => setMenuOpen(false)}
                      >
                        {item.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </nav>
        </div>
      </header>
    </>
  );
}

export function SiteFooter({ config }: { config: SiteConfig }) {
  return (
    <footer className="ss-footer">
      <div className="wrap ss-footer-grid">
        <div className="ss-footer-brand">
          <a className="brand" href="/" aria-label={config.brandName}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="brand-logo" src={config.brandLogo ?? ""} alt="" width={24} height={24} />
            <span className="brand-name">{config.brandName}</span>
          </a>
        </div>
        {(config.footerGroups ?? []).map((group) => (
          <nav className="ss-footer-group" key={group.title} aria-label={group.title}>
            <h3>{group.title}</h3>
            <ul>
              {group.links.map((link) => (
                <li key={link.href}>
                  <a href={link.href}>{link.label}</a>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="wrap">
        <p className="ss-footer-note">{config.footerNote}</p>
      </div>
    </footer>
  );
}
