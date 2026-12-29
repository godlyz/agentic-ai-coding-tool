import type { NativeRouteProps } from "./registry";
import { PageTop, SiteFooter } from "@/components/site/SiteChrome";
import { BackToTool, CopySection, RichText, sectionsOf } from "@/components/site/PageParts";
import { uiStringsFor } from "../../lib/ui-strings";

/** A legal page: its title and summary first, then the sections beside a short index so a long policy can be scanned. */
export default function LegalPage({ route, content, config, backHref, backKey }: NativeRouteProps & { backHref: string; backKey: "compareAction" | "filterAction" }) {
  const language = config.language;
  const t = uiStringsFor(language);
  const sections = sectionsOf(content, language);
  const copy = content.sections;
  return (
    <PageTop config={config} currentPath={route.path}>
      <main id="main" className="site-page site-legal">
        <div className="ss-container">
          <h1 className="site-page-title">{content.h1}</h1>
          {content.heroText ? <p className="site-lede">{<RichText text={content.heroText} />}</p> : null}
          <div className="site-legal-grid">
            <article className="site-legal-body">{sections}</article>
            <nav className="site-legal-index" aria-label={t.onThisPage}>
              <ul>
                {copy.map((s) => <li key={s.id}><a href={`#${s.id}`}>{s.title}</a></li>)}
              </ul>
            </nav>
          </div>
          <BackToTool href={backHref} label={t[backKey]} />
        </div>
      </main>
      <SiteFooter config={config} />
    </PageTop>
  );
}
