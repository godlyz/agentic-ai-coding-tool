import type { ReactNode } from "react";
import type { PageContent, PageSection, PageTable } from "../../lib/content";
import { Section, Closing } from "@/components/Layout";
import { uiStringsFor, formatMessage } from "../../lib/ui-strings";
import { READ_LABEL } from "../../lib/prices";

/** Copy text with [label](href) links kept live. */
export function RichText({ text }: { text: string }) {
  const parts = String(text ?? "").split(/(\[[^\]]+\]\([^)]+\))/g);
  return (
    <>
      {parts.map((part, i) => {
        const m = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
        return m ? <a key={i} href={m[2]}>{m[1]}</a> : <span key={i}>{part}</span>;
      })}
    </>
  );
}

export function DataTable({ table, caption }: { table: PageTable; caption?: ReactNode }) {
  const columns = (table.columns ?? []).map((c: unknown) => (typeof c === "string" ? c : ((c as { label?: string; title?: string })?.label ?? (c as { title?: string })?.title ?? "")));
  return (
    <div className="ss-scroll" data-table>
      <table>
        {caption ? <caption>{caption}</caption> : null}
        <thead>
          <tr>{columns.map((c, i) => <th key={i} scope="col">{c}</th>)}</tr>
        </thead>
        <tbody>
          {(table.rows ?? []).map((row: unknown, i: number) => {
            const cells = Array.isArray(row) ? row : ((row as { cells?: unknown[] })?.cells ?? Object.values((row as Record<string, unknown>) ?? {}));
            return (
              <tr key={i}>{cells.map((cell, j) => <td key={j}>{typeof cell === "string" ? <RichText text={cell} /> : String(cell ?? "")}</td>)}</tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/** A content section in the kit's Section, with its table, points or steps in the order the copy gives. */
export function CopySection({ section, language }: { section: PageSection; language: string }) {
  const t = uiStringsFor(language);
  const table = section.table as PageTable | undefined;
  const checked = (section as { lastCheckedAt?: string } | (PageTable & { lastCheckedAt?: string })).lastCheckedAt ?? table?.lastCheckedAt;
  return (
    <Section id={section.id} title={section.title} lead={section.body ? undefined : undefined}>
      {section.body ? <p><RichText text={section.body} /></p> : null}
      {section.items?.length ? (
        <ul className="site-points">
          {section.items.map((item) => (
            <li key={item.title}>
              <strong>{item.title}.</strong> <RichText text={item.body} />
            </li>
          ))}
        </ul>
      ) : null}
      {section.steps?.length ? (
        <ol className="site-points">
          {section.steps.map((step) => (
            <li key={step.title}>
              <strong>{step.title}.</strong> <RichText text={step.body} />
            </li>
          ))}
        </ol>
      ) : null}
      {table ? <DataTable table={table} /> : null}
      {checked ? <p className="site-checked"><time dateTime={checked}>{formatMessage(t.checkedOn, { date: READ_LABEL })}</time></p> : null}
    </Section>
  );
}

/** The last section: one action in the tool's own verb, back to the page's tool. */
export function BackToTool({ href, label }: { href: string; label: string }) {
  return (
    <Closing title={label} className="site-closing"
      action={<a className="ss-primary site-closing-link" href={href}>{label}</a>} />
  );
}

export function FaqList({ faq }: { faq: { question: string; answer: string }[] }) {
  return (
    <div className="ss-faq site-faq">
      {faq.map((item) => (
        <details key={item.question}>
          <summary>{item.question}</summary>
          <p><RichText text={item.answer} /></p>
        </details>
      ))}
    </div>
  );
}

/** The page's copy sections in the array order the content gives. */
export function sectionsOf(content: PageContent, language: string) {
  return content.sections.map((section) => <CopySection key={section.id} section={section} language={language} />);
}

export function ToolPageBody({ content, language, toolVerb, sampleHref }: { content: PageContent; language: string; toolVerb: string; sampleHref?: string }) {
  const t = uiStringsFor(language);
  return (
    <>
      <div className="site-content">{content.sections.map((section) => <CopySection key={section.id} section={section} language={language} />)}</div>
      {content.faq?.length ? (
        <Section id="faq" title={t.faqTitle}>
          <FaqList faq={content.faq} />
        </Section>
      ) : null}
      <BackToTool href="#tool" label={toolVerb} />
    </>
  );
}

export const h = "h";
