// The home page: the comparer first, then the questions the comparison
// answers, in the order the approved copy gives. Sections map over
// content.sections in the array's own order — the owner can reorder them
// from the Studio without touching this file.
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import ComparerTool, { type ComparerRow } from "@/components/native/ComparerTool";
import { inlineProse, longDate, shortDate } from "@/components/native/prose";
import { uiStringsFor, formatMessage } from "@/lib/ui-strings";
import type { PageContent, PageSection, PageTable } from "@/lib/content";
import type { SiteConfig } from "@/lib/site-config";

export type PageProps = { route?: unknown; content: PageContent; config: SiteConfig };

/** Surface tags for the "where it runs" filter, derived from the approved
 *  row text itself — a row is filterable by exactly the words it already
 *  says about where it runs. */
function deriveTags(cells: string[]): string[] {
  const text = cells.join(" ");
  const tags = new Set<string>();
  if (/desktop|\bmacos\b|\bwindows\b|\blinux\b/i.test(text)) tags.add("desktop");
  if (/browser|web ui|\bpwa\b/i.test(text)) tags.add("browser");
  if (/\bcli\b|terminal/i.test(text)) tags.add("cli");
  if (/self[- ]?host|your own machine|local[- ]?first/i.test(text)) tags.add("selfhosted");
  return [...tags];
}

function toolTable(sections: PageSection[]): PageTable | undefined {
  return sections.find((section) => section.table)?.table;
}

function Cards({ items }: { items: { title: string; body: string }[] }) {
  return (
    <div className="ss-cards">
      {items.map((item) => (
        <div className="ss-card" key={item.title}>
          <h3>{item.title}</h3>
          <p>{inlineProse(item.body, item.title)}</p>
        </div>
      ))}
    </div>
  );
}

function StaticTable({ table, language }: { table: PageTable; language: string }) {
  const t = uiStringsFor(language);
  const [noteBefore, noteAfter] = t.tableCheckedOn.split("{date}");
  return (
    <>
      <div className="ss-tablewrap table-wrap">
        <table className="ss-table">
          {table.caption ? <caption>{table.caption}</caption> : null}
          <thead>
            <tr>
              {table.columns.map((column) => (
                <th key={column} scope="col">
                  {column}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {table.rows.map((row) => (
              <tr key={row.cells[0]}>
                <td className="tool" data-label={table.columns[0]}>
                  <span className="toolhead">
                    <strong>{row.cells[0]}</strong>
                    {row.observedAt ? (
                      <span className="verified-chip">{formatMessage(t.verifiedChip, { date: shortDate(row.observedAt, language) })}</span>
                    ) : null}
                  </span>
                </td>
                {row.cells.slice(1).map((cell, index) => (
                  <td key={index} data-label={table.columns[index + 1]}>
                    {inlineProse(cell, `c${index}`)}
                    {row.sourceUrl && index === row.cells.length - 2 ? (
                      <>
                        {" · "}
                        <a className="src" href={row.sourceUrl} target="_blank" rel="noopener noreferrer">
                          {t.sourceLabel}
                        </a>
                      </>
                    ) : null}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {table.lastCheckedAt ? (
        <p className="ss-table-note">
          {noteBefore}
          <time dateTime={table.lastCheckedAt}>{longDate(table.lastCheckedAt, language)}</time>
          {noteAfter}
        </p>
      ) : null}
    </>
  );
}

function Faq({ items }: { items: { question: string; answer: string }[] }) {
  return (
    <div className="ss-faq-list">
      {items.map((item) => (
        <div className="ss-faq-item" key={item.question}>
          <p>
            <strong>{item.question}</strong> {inlineProse(item.answer, item.question.slice(0, 12))}
          </p>
        </div>
      ))}
    </div>
  );
}

export default function HomePage({ content, config }: PageProps) {
  const language = config.language;
  const t = uiStringsFor(language);
  const table = toolTable(content.sections ?? []);
  const rows: ComparerRow[] = (table?.rows ?? []).map((row) => ({
    cells: row.cells,
    sourceUrl: row.sourceUrl,
    observedAt: row.observedAt,
    tags: deriveTags(row.cells),
  }));
  const primaryCta = content.ctas?.find((cta) => cta.primary) ?? content.ctas?.[0];
  const secondaryCtas = (content.ctas ?? []).filter((cta) => cta !== primaryCta);
  const faq = content.faq ?? [];

  let faqDone = false;
  return (
    <>
      <SiteHeader config={config} />
      <main id="main">
        <section className="ss-hero ss-lines">
          <div className="wrap">
            <h1>{content.h1}</h1>
          {table ? (
            <ComparerTool
              columns={table.columns}
              rows={rows}
              lastCheckedAt={table.lastCheckedAt ?? ""}
              language={language}
              strings={t}
              cta={primaryCta ? { label: primaryCta.label, href: "#comparer" } : { label: t.clearFilters, href: "#comparer" }}
            />
          ) : null}
          {content.heroText ? <p className="ss-hero-intro">{inlineProse(content.heroText, "hero")}</p> : null}
          </div>
        </section>

        {(content.sections ?? []).map((section, index) => {
          const isFaqBlock = section.id === "faq" && faq.length > 0;
          if (isFaqBlock) faqDone = true;
          return (
            <section
              key={section.id}
              id={section.id === "comparer" ? "comparer-covers" : section.id}
              className={`ss-section ss-lines${index % 2 === 1 ? " ss-alt" : ""}`}
            >
              <div className="wrap">
                <h2>{section.title}</h2>
                {section.body ? <p className="ss-section-body">{inlineProse(section.body, section.id)}</p> : null}
                {section.items?.length ? <Cards items={section.items} /> : null}
                {section.table ? <StaticTable table={section.table} language={language} /> : null}
                {/* The page's own ctas render once, with the closing section. */}
                {!isFaqBlock && index === (content.sections ?? []).length - (isFaqBlock ? 2 : 1) && secondaryCtas.length ? (
                  <div className="ss-cta-row">
                    {secondaryCtas.map((cta) => (
                      <a className="ss-quiet" key={cta.href} href={cta.href}>
                        {cta.label}
                      </a>
                    ))}
                  </div>
                ) : null}
                {isFaqBlock ? <Faq items={faq} /> : null}
              </div>
            </section>
          );
        })}

        {/* If the copy carries faq entries but no faq section, they close the page. */}
        {faq.length > 0 && !faqDone ? (
          <section className="ss-section ss-alt ss-lines" id="faq">
            <div className="wrap">
              <h2>{t.faqTitle}</h2>
              <Faq items={faq} />
            </div>
          </section>
        ) : null}
      </main>
      <SiteFooter config={config} />
    </>
  );
}
