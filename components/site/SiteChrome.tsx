"use client";

import { usePathname } from "next/navigation";
import type { SiteConfig } from "../../lib/site-config";
import { uiStringsFor } from "../../lib/ui-strings";
import { Brand, Footer, Header } from "@/components/Layout";

type Link = { label?: string; href?: string; title?: string; url?: string };

function linksOf(group: unknown): Link[] {
  return Array.isArray(group) ? (group as Link[]) : [];
}
const hrefOf = (l: Link) => l.href ?? l.url ?? "/";
const labelOf = (l: Link, fallback: string) => l.label ?? l.title ?? fallback;

function navLinks(links: Link[], current: string) {
  return links.map((link) => {
    const href = hrefOf(link);
    const active = href === "/" ? current === "/" : current === href || current === href.replace(/\/$/, "");
    return (
      <a key={href + labelOf(link, "")} href={href} aria-current={active ? "page" : undefined}>
        {labelOf(link, "")}
      </a>
    );
  });
}

export type SiteChromeProps = { config: SiteConfig; path?: string; currentPath?: string };

/** The site's header: brand left, the page links grouped close, the phone drawer on the right. */
export function SiteHeader({ config, currentPath, path }: SiteChromeProps) {
  const t = uiStringsFor(config.language);
  const fromHook = typeof usePathname === "function" ? usePathname() : undefined;
  const current = currentPath ?? path ?? fromHook ?? "/";
  return (
    <Header
      className="site-header"
      menuLabel={t.menuLabel}
      brand={<Brand name={config.brandName} logo={config.brandLogo} />}
      links={navLinks(linksOf(config.nav), current)}
    />
  );
}

function FooterGroup({ group, fallbackLabel }: { group: unknown; fallbackLabel: string }) {
  const g = group as { label?: string; title?: string; links?: unknown };
  const links = linksOf(g?.links);
  if (!links.length) return null;
  return (
    <div className="ss-footer-group">
      <h2>{g?.label ?? g?.title ?? fallbackLabel}</h2>
      <ul>
        {links.map((link) => (
          <li key={hrefOf(link) + labelOf(link, "")}>
            <a href={hrefOf(link)}>{labelOf(link, "")}</a>
          </li>
        ))}
      </ul>
    </div>
  );
}

export type SiteFooterProps = { config: SiteConfig };

/** The site's footer: every page in its group, then the small print. */
export function SiteFooter({ config }: SiteFooterProps) {
  const t = uiStringsFor(config.language);
  const groups = Array.isArray(config.footerGroups) ? config.footerGroups : [];
  return (
    <Footer
      className="site-footer"
      smallprint={
        <>
          <span>© {new Date().getFullYear()} {config.brandName}.</span>
          {config.footerNote ? <span>{config.footerNote}</span> : null}
        </>
      }
    >
      {groups.map((group, i) => (
        <FooterGroup key={i} group={group} fallbackLabel={`${t.footerNavLabel} ${i + 1}`} />
      ))}
    </Footer>
  );
}

/** The skip link and header every page opens with. */
export function PageTop({ config, path, children }: SiteChromeProps & { children?: React.ReactNode }) {
  const t = uiStringsFor(config.language);
  return (
    <>
      <a className="ss-skip" href="#main">{t.skipToMain}</a>
      <SiteHeader config={config} currentPath={path} />
      {children}
    </>
  );
}
