// The legal pages' shared document layout: title and lede where the eye
// lands, then each approved section in the array's own order (prose, item
// cards, or a checked table), and the copy's own FAQ at the end.
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { inlineProse, longDate, shortDate } from "@/components/native/prose";
import { uiStringsFor, formatMessage } from "@/lib/ui-strings";
import type { PageContent, PageSection, PageTable } from "@/lib/content";
import type { SiteConfig } from "@/lib/site-config";

function SectionTable({ table, language }: { table: PageTable; language: string }) {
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
            {table.rows.map((row, rowIndex) => (
              <tr key={row.cells[0] ?? rowIndex}>
                <td className="tool" data-label={table.columns[0]}>
                  {row.cells[0]}
                  {row.observedAt ? (
                    <span className="verified-chip">{formatMessage(t.verifiedChip, { date: shortDate(row.observedAt, language) })}</span>
                  ) : null}
                </td>
                {row.cells.slice(1).map((cell, index) => (
                  <td key={index} data-label={table.columns[index + 1]}>
                    {inlineProse(cell, `c${index}`)}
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

export default function LegalDoc({ content, config }: { content: PageContent; config: SiteConfig }) {
  const language = config.language;
  const t = uiStringsFor(language);
  const sections = content.sections ?? [];
  const faq = content.faq ?? [];
  return (
    <>
      <SiteHeader config={config} />
      <main id="main">
        <article>
        <div className="wrap ss-doc-hero">
          <h1>{content.h1}</h1>
          {content.heroText ? <p className="ss-doc-lede">{inlineProse(content.heroText, "hero")}</p> : null}
          {content.ctas?.length ? (
            <div className="ss-cta-row">
              {content.ctas.map((cta) => (
                <a className={cta.primary ? "ss-primary" : "ss-quiet"} key={cta.href} href={cta.href}>
                  {cta.label}
                </a>
              ))}
            </div>
          ) : null}
        </div>

        {sections.map((section, index) => (
          <section
            className={index % 2 === 1 ? "ss-section ss-alt" : "ss-section"}
            id={section.id}
            key={section.id}
            data-reading
            aria-labelledby={`sec-${section.id}`}
          >
            <div className="wrap ss-doc-cols">
              <h2 id={`sec-${section.id}`}>{section.title}</h2>
              {section.body ? <p className="ss-section-body">{inlineProse(section.body, section.id)}</p> : null}
              {section.items?.length ? (
                <div className="ss-def-list">
                  {section.items.map((item) => (
                    <div className="ss-card" key={item.title}>
                      <h3>{item.title}</h3>
                      <p>{inlineProse(item.body, item.title)}</p>
                    </div>
                  ))}
                </div>
              ) : null}
              {section.table ? <SectionTable table={section.table} language={language} /> : null}
            </div>
          </section>
        ))}

        {faq.length ? (
          <section className="ss-section ss-alt" id="faq">
            <div className="wrap ss-doc-cols">
              <h2>{t.faqTitle}</h2>
              <div className="ss-faq-list">
                {faq.map((item) => (
                  <div className="ss-faq-item" key={item.question}>
                    <p>
                      <strong>{item.question}</strong> {inlineProse(item.answer, item.question.slice(0, 12))}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </section>
        ) : null}
        </article>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
