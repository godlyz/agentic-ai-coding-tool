import type { NativeRouteProps } from "./registry";
import { PageTop, SiteFooter } from "@/components/site/SiteChrome";
import { FaqList, BackToTool, RichText, sectionsOf } from "@/components/site/PageParts";
import CompareTool from "./CompareTool";
import { toolRows } from "../../lib/prices";
import { uiStringsFor } from "../../lib/ui-strings";

export default function ComparePage({ route, content, config }: NativeRouteProps) {
  const language = config.language;
  const t = uiStringsFor(language);
  const rows = toolRows.map((r) => ({ key: r.key, name: r.name, where: r.runs, pricing: r.pricing, free: r.freeNote ?? (r.free ? t.yes : t.no) }));
  const sections = sectionsOf(content, language);
  return (
    <PageTop config={config} currentPath={route.path}>
      <main id="main" className="site-page site-compare">
        <div className="ss-container">
          <div className="site-hero">
          <h1 className="site-tool-title">{content.h1}</h1>
          <CompareTool rows={rows} t={t} toolHref={route.path} />
          <p className="site-lede"><RichText text={content.heroText} /></p>
          </div>
          <div className="site-sections">
            {sections}
          </div>
          <p className="site-related-note">
            Prices moved in 2026: read <a href="/price-changes/">what changed for GitHub Copilot, Cursor and Windsurf</a>, each change dated when it was verified. New to the term? Start with <a href="/agentic-coding/">what agentic coding means</a> — one definition and one task worked end to end.
          </p>
          {content.faq?.length ? (
            <section className="ss-section site-faq-section" aria-labelledby="faq-h">
              <h2 id="faq-h">{t.faqTitle}</h2>
              <FaqList faq={content.faq} />
            </section>
          ) : null}
          <BackToTool href="#tool" label={t.compareAction} />
        </div>
      </main>
      <SiteFooter config={config} />
    </PageTop>
  );
}
