// The contact page: the form where the eye lands, the kinds of message
// beside it, and what the site cannot help with. The form posts to the
// site's own Worker and the status line says whether the message was stored.
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import ContactForm from "@/components/native/ContactForm";
import { inlineProse } from "@/components/native/prose";
import { uiStringsFor } from "@/lib/ui-strings";
import type { SiteConfig } from "@/lib/site-config";
import type { PageContent } from "@/lib/content";

export default function ContactPage({ content, config }: { content: PageContent; config: SiteConfig }) {
  const t = uiStringsFor(config.language);
  const [kindsSection, ...restSections] = content.sections ?? [];
  return (
    <>
      <SiteHeader config={config} />
      <main id="main">
        <article>
        <div className="wrap ss-doc-hero">
          <h1>{content.h1}</h1>
          {content.heroText ? <p className="ss-doc-lede">{inlineProse(content.heroText, "hero")}</p> : null}
        </div>

        <div className="wrap">
          <div className="ss-contact-grid">
            <ContactForm strings={t} />
            {kindsSection ? (
              <aside className="ss-kinds" id={kindsSection.id} aria-labelledby={`sec-${kindsSection.id}`}>
                <h2 id={`sec-${kindsSection.id}`}>{kindsSection.title}</h2>
                {kindsSection.body ? <p className="ss-section-body">{inlineProse(kindsSection.body, kindsSection.id)}</p> : null}
                {kindsSection.items?.length ? (
                  <div className="ss-def-list">
                    {kindsSection.items.map((item) => (
                      <div className="ss-card" key={item.title}>
                        <h3>{item.title}</h3>
                        <p>{inlineProse(item.body, item.title)}</p>
                      </div>
                    ))}
                  </div>
                ) : null}
              </aside>
            ) : null}
          </div>
        </div>

        {restSections.map((section) => (
          <section className="ss-section" key={section.id} id={section.id}>
            <div className="wrap">
              <h2>{section.title}</h2>
              {section.body ? <p className="ss-section-body">{inlineProse(section.body, section.id)}</p> : null}
            </div>
          </section>
        ))}
        </article>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
