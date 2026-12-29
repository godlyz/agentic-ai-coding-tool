import type { NativeRouteProps } from "./registry";
import { PageTop, SiteFooter } from "@/components/site/SiteChrome";
import { FaqList, BackToTool, CopySection, DataTable, RichText } from "@/components/site/PageParts";
import { uiStringsFor } from "../../lib/ui-strings";
import ToolTable from "./ToolTable";
import { toolRows } from "@/lib/prices";

/** Prices: the plans table first, then what each price hides, then the free tiers. */
export default function PricesPage({ route, content, config }: NativeRouteProps) {
  const language = config.language;
  const t = uiStringsFor(language);
  const copy = content.sections;
  const tableSection = content.sections.find((s) => s.table);
  const rest = copy.filter((s) => s !== tableSection);
  const rows = toolRows.map((r) => ({ ...r, freeText: r.free ? t.yes : t.no }));
  return (
    <PageTop config={config} currentPath={route.path}>
      <main id="main" className="site-page site-prices">
        <div className="ss-container">
          <h1 className="site-page-title">{content.h1}</h1>
          <p className="site-lede"><RichText text={content.heroText} /></p>
          {tableSection ? (
            <section id="price-table" className="ss-section site-prices-first" aria-labelledby="price-table-h">
              <h2 id="price-table-h">{tableSection.title}</h2>
              {tableSection.body ? <p><RichTextSafe text={tableSection.body} /></p> : null}
              {tableSection.table ? <DataTable table={tableSection.table} /> : null}
            </section>
          ) : null}
          <section id="tool" className="ss-section site-prices-list" aria-labelledby="price-list-h">
            <h2 id="price-list-h">{t.priceListTitle}</h2>
            <ToolTable rows={rows} t={t} language={language} />
          </section>
          <div className="site-sections">
            {rest.map((section) => <CopySection key={section.id} section={section} language={language} />)}
          </div>
          {content.faq?.length ? (
            <section className="ss-section site-faq-section" aria-labelledby="faq-h">
              <h2 id="faq-h">{t.faqTitle}</h2>
              <FaqList faq={content.faq} />
            </section>
          ) : null}
          <BackToTool href="#tool" label={t.filterAction} />
        </div>
      </main>
      <SiteFooter config={config} />
    </PageTop>
  );
}

function RichTextSafe({ text }: { text: string }) {
  return <span dangerouslySetInnerHTML={{ __html: mdInline(text) }} />;
}
function mdInline(text: string) {
  const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  return esc(text).replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');
}
