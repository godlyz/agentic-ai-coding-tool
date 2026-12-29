import type { NativeRouteProps } from "./registry";
import { PageTop, SiteFooter } from "@/components/site/SiteChrome";
import { BackToTool, CopySection } from "@/components/site/PageParts";
import ContactForm from "./ContactForm";
import { uiStringsFor } from "../../lib/ui-strings";

/** Contact: the form where the eye lands; what to send sits beside it. */
export default function ContactPage({ route, content, config }: NativeRouteProps) {
  const language = config.language;
  const t = uiStringsFor(language);
  const [first, ...rest] = content.sections;
  return (
    <PageTop config={config} currentPath={route.path}>
      <main id="main" className="site-page site-contact">
        <div className="ss-container">
          <h1 className="site-tool-title">{content.h1}</h1>
          <div className="site-contact-grid">
            <ContactForm t={t} />
            <aside className="site-contact-aside">
              <p className="site-lede">{content.heroText}</p>
              {first ? <CopySection key={first.id} section={first} language={language} /> : null}
            </aside>
          </div>
          <div className="site-sections">
            {rest.map((section) => <CopySection key={section.id} section={section} language={language} />)}
          </div>
          <BackToTool href="#tool" label={t.contactSend} />
        </div>
      </main>
      <SiteFooter config={config} />
    </PageTop>
  );
}
