// The words the site's own code writes, in every language the site serves.
// Page copy lives in content/*.json. Everything else a visitor reads comes
// from here: a tool's labels, buttons, placeholders, progress and result
// states, error messages and their fixes, aria-labels, the header's and the
// footer's own words. A client component receives uiStringsFor(language) as a prop.

/** Every string the site's code uses, in the primary language. */
const primary = {
  skipToMain: "Skip to the main content",
  menuLabel: "Menu",
  closeLabel: "Close",
  // Header and footer
  navLabel: "Main pages",
  footerNavLabel: "Site pages",
  // Table tool
  toolLabel: "Filter the tool table",
  toolQ: "Tool name",
  toolQPlaceholder: "Type a tool name",
  toolRuns: "Where it runs",
  toolFree: "Free tier",
  anyRuns: "Anywhere",
  terminal: "Terminal",
  editor: "Editor",
  cloud: "Cloud",
  desktop: "Desktop",
  anyFree: "Any",
  freeOnly: "Free tier only",
  paidOnly: "Paid only",
  filterAction: "Show matching tools",
  countAll: "All {n} tools",
  countSome: "{n} of {total} tools match",
  countNone: "No tool matches these filters.",
  clearFilters: "Clear the filters",
  colTool: "Tool",
  colRuns: "Where it runs",
  colPricing: "Pricing",
  colFree: "Free tier",
  yes: "Yes",
  no: "No",
  resultLabel: "Matching tools",
  working: "Filtering the table…",
  // Compare two
  compareLabel: "Compare two tools",
  compareA: "First tool",
  compareB: "Second tool",
  pickTool: "Choose a tool",
  compareAction: "Compare these two tools",
  compareHint: "Pick two tools to see them side by side.",
  sameTool: "Pick two different tools to compare them.",
  compareNow: "Compare these tools now",
  compareResultLabel: "Side by side",
  readOn: "Read on",
  tryPair: "Try this pair",
  // Contact form
  contactLabel: "Contact form",
  contactTopic: "What is this about",
  topicPrice: "A price or limit that looks wrong",
  topicMissing: "A tool that is missing",
  topicPrivacy: "A privacy request",
  topicOther: "Something else",
  readStamp: "Read {date}",
  vendorLink: "vendor pricing",
  contactMessage: "Your message",
  contactMessagePlaceholder: "Name the tool, the plan and the figure you saw",
  contactEmail: "Email for the reply",
  contactEmailOptional: "Optional: only if you want an answer.",
  contactSend: "Send the message",
  contactSending: "Sending…",
  contactEmpty: "Write a few words so it can be acted on.",
  contactSent: "Message sent. Thank you.",
  contactFailed: "Your message could not be sent. Try again.",
  contactOffline: "The form needs a connection. Check it and try again.",
  contactEmailInvalid: "Enter a valid email address, or leave the field empty.",
  contactReady: "The message goes to the site's owner.",
  // Section furniture
  onThisPage: "On this page",
  faqTitle: "Questions people ask",
  priceListTitle: "Every tool by price and free tier",
  backToTool: "Back to the tool",
  checkedOn: "Last read {date}.",
} satisfies Record<string, string>;

export type UiStringKey = keyof typeof primary;
export type UiStrings = Record<UiStringKey, string>;

const translations: Record<string, Partial<UiStrings>> = {};

/** The strings of one language, the primary text filling any key it lacks. */
export function uiStringsFor(language: string): UiStrings {
  const code = (language || "").trim().toLowerCase();
  const own = translations[code] ?? translations[code.split("-")[0]] ?? {};
  return { ...primary, ...own } as UiStrings;
}

/** Fill "{name}" slots. */
export function formatMessage(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (slot, name: string) => (name in values ? String(values[name]) : slot));
}

export function formatNumber(value: number, language: string, options?: Intl.NumberFormatOptions): string {
  return new Intl.NumberFormat(language || "en", options).format(value);
}

export function formatPrice(amount: number, currency: string, language: string): string {
  return new Intl.NumberFormat(language || "en", { style: "currency", currency }).format(amount);
}
