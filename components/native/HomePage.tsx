import type { NativeRouteProps } from "./registry";
import { PageTop, SiteFooter } from "@/components/site/SiteChrome";
import { FaqList, BackToTool, RichText, sectionsOf } from "@/components/site/PageParts";
import ToolTable from "./ToolTable";
import { toolRows } from "../../lib/prices";
import { uiStringsFor } from "../../lib/ui-strings";

export default function HomePage({ route, content, config }: NativeRouteProps) {
  const language = config.language;
  const t = uiStringsFor(language);
  const rows = toolRows.map((r) => ({ ...r, freeText: r.free ? t.yes : t.no }));
  const sections = sectionsOf(content, language);
  return (
    <PageTop config={config} currentPath={route.path}>
      <main id="main" className="site-page site-home">
        <div className="ss-container">
          <div className="site-hero">
          <h1 className="site-tool-title">{content.h1}</h1>
          <ToolTable rows={rows} t={t} language={language} />
          <p className="site-lede"><RichText text={content.heroText} /></p>
          </div>
          <div className="site-sections">
            {sections}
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
