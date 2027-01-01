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
              <p className="site-lede">{renderCopy(content.heroText)}</p>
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


function renderCopy(value: string) {
  const text = String(value ?? "");
  const chunks = text.split(/(\*\*[^*]+\*\*|\[[^\]]+\]\([^)\s]+\))/g);
  return chunks.map((chunk, index) => {
    const bold = /^\*\*([^*]+)\*\*$/.exec(chunk);
    if (bold) return <strong key={index}>{bold[1]}</strong>;
    const link = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(chunk);
    if (!link) return chunk;
    const label = link[1];
    const href = link[2];
    if (href.startsWith("https://")) {
      return <a key={index} href={href} data-prose-link="" rel="nofollow noopener" target="_blank">{label}</a>;
    }
    return <a key={index} href={href} data-prose-link="">{label}</a>;
  });
}
