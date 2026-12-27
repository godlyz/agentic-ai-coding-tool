import type { ReactNode } from "react";

/** Render the approved copy's inline markdown (**bold**, [label](href)) as
 *  elements. Outbound https links open in a new tab; internal ones stay in
 *  this tab. Everything else renders as the text it is. */
export function inlineProse(text: string, keyPrefix = "x"): ReactNode[] {
  const nodes: ReactNode[] = [];
  const pattern = /\*\*([^*]+)\*\*|\[([^\]]+)\]\(([^)\s]+)\)/g;
  let last = 0;
  let index = 0;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(text)) !== null) {
    if (match.index > last) nodes.push(text.slice(last, match.index));
    if (match[1] !== undefined) {
      nodes.push(<strong key={`${keyPrefix}-b${index++}`}>{match[1]}</strong>);
    } else {
      const href = match[3];
      const outbound = /^https:\/\//i.test(href);
      nodes.push(
        <a key={`${keyPrefix}-a${index++}`} href={href} {...(outbound ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
          {match[2]}
        </a>,
      );
    }
    last = match.index + match[0].length;
  }
  if (last < text.length) nodes.push(text.slice(last));
  return nodes;
}

/** A date as the site writes it ("27 December 2026") and its short form for
 *  the verified chips ("27 Dec 2026"). */
export function longDate(iso: string, language = "en"): string {
  const parsed = new Date(`${iso}T00:00:00Z`);
  return Number.isNaN(parsed.getTime())
    ? iso
    : new Intl.DateTimeFormat(language || "en", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(parsed);
}

export function shortDate(iso: string, language = "en"): string {
  const parsed = new Date(`${iso}T00:00:00Z`);
  return Number.isNaN(parsed.getTime())
    ? iso
    : new Intl.DateTimeFormat(language || "en", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(parsed);
}
