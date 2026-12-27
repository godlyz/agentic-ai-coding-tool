// The words the site's own code writes, in every language the site serves.
//
// Page copy lives in content/*.json. Everything else a visitor reads comes
// from here: a tool's labels, buttons, placeholders, progress and result
// states, error messages and their fixes, aria-labels, the header's and the
// footer's own words. A component never writes a sentence inline.
//
// How a page uses it: the page (a server component) knows its language
// (the resolved locale's code, or siteConfig.language) and passes
// `uiStringsFor(language)` to its "use client" tool as a prop; the tool
// renders `t.someKey`. This module imports nothing, so a client component
// that does import it ships only these strings, never lib/site-config.json.
// A new language is then a data change: add its entry below and its pages
// under /{code}/, and no component changes.

/** Every string the site's code uses, in the primary language. */
const primary = {
  // Chrome
  skip: "Skip to content",
  menu: "Menu",
  menuClose: "Close menu",

  // Comparer (data-capability="comparer-dataset-query")
  searchLabel: "Search the verified tools",
  searchPlaceholder: "Try “Devin”, “open source”, “MCP”…",
  surfaceLabel: "Where it runs",
  surfaceAll: "All surfaces",
  surfaceDesktop: "Desktop app",
  surfaceBrowser: "Browser",
  surfaceCli: "CLI / terminal",
  surfaceSelfHosted: "Self-hosted",
  showAll: "Show all {count} tools",
  showFewer: "Show fewer",
  countArrival: "{count} tools, all rows re-checked monthly",
  countOne: "1 tool matches",
  countMany: "{count} tools match",
  clearFilters: "Clear filters",
  noMatch: "No tool matches — try a shorter search.",
  verifiedChip: "Verified {date}",
  sourceLabel: "source",
  tableCaption: "Agentic AI coding tools — facts as verified on {date}",

  // Contact form (data-capability="contact-form-send")
  nameLabel: "Your name",
  nameOptional: "optional",
  emailLabel: "Your email",
  kindLabel: "What is this about",
  kindCorrection: "A stale or wrong fact",
  kindTool: "A tool to verify",
  kindSponsorship: "Sponsorship",
  kindPrivacy: "A privacy request",
  messageLabel: "Your message",
  submit: "Send message",
  sending: "Sending…",
  stored: "Your message is stored. A reply goes to the email you gave.",
  failed: "The message could not be stored right now — please try again in a moment.",
  invalidEmail: "Add a valid email address so the owner can reply.",
  invalidMessage: "Write between 10 and 4000 characters.",

  // Chrome and shared blocks
  navAria: "Site navigation",
  faqTitle: "Common questions",
  tableCheckedOn: "Checked {date}",
} satisfies Record<string, string>;

export type UiStringKey = keyof typeof primary;
export type UiStrings = Record<UiStringKey, string>;

/** Each secondary language, keyed by its locale code ("es", "pt"). Written
 * for that market, not translated word for word: its examples, units and
 * genres are the ones its visitors know. A key left out shows the primary
 * text, which QA reports on that locale's pages. */
const translations: Record<string, Partial<UiStrings>> = {
};

/** The strings of one language, the primary text filling any key it lacks. */
export function uiStringsFor(language: string): UiStrings {
  const code = (language || "").trim().toLowerCase();
  const own = translations[code] ?? translations[code.split("-")[0]] ?? {};
  return { ...primary, ...own } as UiStrings;
}

/** Fill "{name}" slots: formatMessage(t.toolErrorTooLarge, { limit: "50 MB" }). */
export function formatMessage(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (slot, name: string) => (name in values ? String(values[name]) : slot));
}

/** A number as this language writes it (1,234.5 or 1.234,5). */
export function formatNumber(value: number, language: string, options?: Intl.NumberFormatOptions): string {
  return new Intl.NumberFormat(language || "en", options).format(value);
}

/** A price in its own currency, as this language writes it (R$ 29,90, 9,99 €). */
export function formatPrice(amount: number, currency: string, language: string): string {
  return new Intl.NumberFormat(language || "en", { style: "currency", currency }).format(amount);
}
