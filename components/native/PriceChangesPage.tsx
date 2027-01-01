import type { NativeRouteProps } from "./registry";
import { PageTop, SiteFooter } from "@/components/site/SiteChrome";
import { BackToTool, CopySection, FaqList, RichText, sectionsOf } from "@/components/site/PageParts";
import { uiStringsFor } from "../../lib/ui-strings";

type Cta = { label: string; href: string; primary?: boolean };

/** The price-change log: the article beside a short index, its calls to action, then the FAQ and a way back to the tools. */
export default function PriceChangesPage({ route, content, config }: NativeRouteProps) {
  const language = config.language;
  const t = uiStringsFor(language);
  const sections = sectionsOf(content, language);
  const copy = content.sections;
  const ctas = ((content as { ctas?: Cta[] }).ctas ?? []);
  return (
    <PageTop config={config} currentPath={route.path}>
      <main id="main" className="site-page site-legal">
        <div className="ss-container">
          <h1 className="site-page-title">{content.h1}</h1>
          {content.heroText ? <p className="site-lede"><RichText text={content.heroText} /></p> : null}
          <div className="site-legal-grid">
            <article className="site-legal-body">{sections}</article>
            <nav className="site-legal-index" aria-label={t.onThisPage}>
              <ul>
                {copy.map((s) => <li key={s.id}><a href={`#${s.id}`}>{s.title}</a></li>)}
              </ul>
            </nav>
          </div>
          {content.faq?.length ? (
            <section className="ss-section site-faq-section" aria-labelledby="faq-h">
              <h2 id="faq-h">{t.faqTitle}</h2>
              <FaqList faq={content.faq} />
            </section>
          ) : null}
          {ctas.length ? (
            <div className="site-cta-row">
              {ctas.map((cta) => (
                <a key={cta.href} className={cta.primary ? "ss-primary" : "ss-secondary"} href={cta.href}>{cta.label}</a>
              ))}
            </div>
          ) : null}
          <BackToTool href="/compare/" label={t.compareAction} />
        </div>
      </main>
      <SiteFooter config={config} />
    </PageTop>
  );
}
