"use client";

import { useState } from "react";
import type { NativeRouteProps } from "./registry";
import { PageTop, SiteFooter } from "@/components/site/SiteChrome";
import { FaqList, RichText } from "@/components/site/PageParts";
import { toolRows, READ_DATE, READ_LABEL } from "../../lib/prices";

const SAMPLE_COST_KEYS = ["claude-code", "cursor", "github-copilot", "gemini-cli", "qwen-code"] as const;

function CopyPromptButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <button type="button" className="ac-copy-btn" onClick={handleCopy}>
      {copied ? "Copied prompt" : "Copy prompt"}
    </button>
  );
}

function renderDiffLine(line: string, index: number) {
  let cls = "ac-diff-ctx";
  if (line.startsWith("+") && !line.startsWith("+++")) cls = "ac-diff-add";
  else if (line.startsWith("-") && !line.startsWith("---")) cls = "ac-diff-del";
  else if (line.startsWith("@@")) cls = "ac-diff-hunk";
  return (
    <span key={index} className={cls}>
      {line || " "}
    </span>
  );
}

type Highlight = { label: string; detail: string };
type DiagramStep = { step: string; title: string; detail: string };
type ComparisonRow = { dimension: string; autocomplete: string; agentic: string };
type TracePass = { pass: string; action: string; observation: string };
type VerificationItem = { step: string; check: string };
type BillingModel = { model: string; summary: string; watchFor: string };
type DecisionRow = { workflow: string; firstFilter: string; nextStep: string };
type FaqEntry = { question: string; answer: string };

type GuideSection = {
  id: string;
  heading: string;
  paragraphs?: string[];
  highlights?: Highlight[];
  diagramSteps?: DiagramStep[];
  diagramCaption?: string;
  comparison?: {
    caption: string;
    headers: string[];
    rows: ComparisonRow[];
  };
  example?: {
    taskSummary: string;
    inputCode: string;
    failingTest: string;
    prompt: string;
    trace: TracePass[];
    diff: string;
    verification: VerificationItem[];
    takeaway: string;
  };
  billingModels?: BillingModel[];
  decisionMatrix?: DecisionRow[];
};

type AgenticCodingContent = {
  title: string;
  description: string;
  h1: string;
  heroText?: string;
  sections?: GuideSection[];
  faq?: FaqEntry[];
};

export default function AgenticCodingPage({ config, route, content }: NativeRouteProps) {
  const page = content as unknown as AgenticCodingContent;
  const sections = page.sections ?? [];
  const freeCount = toolRows.filter((r) => r.free).length;
  const terminalCount = toolRows.filter((r) => r.runs === "Terminal").length;
  const editorCount = toolRows.filter((r) => r.runs === "Editor").length;
  const otherCount = toolRows.length - terminalCount - editorCount;
  const sampleCostRows = SAMPLE_COST_KEYS.map((k) => toolRows.find((r) => r.key === k)).filter(
    (r): r is (typeof toolRows)[number] => Boolean(r),
  );

  const secMeaning = sections.find((s) => s.id === "what-agentic-coding-means");
  const secLoop = sections.find((s) => s.id === "how-an-agent-runs");
  const secCompare = sections.find((s) => s.id === "agentic-coding-vs-autocomplete");
  const secExample = sections.find((s) => s.id === "worked-example");
  const secCosts = sections.find((s) => s.id === "what-it-costs");
  const secPick = sections.find((s) => s.id === "pick-your-first-agent");

  return (
    <PageTop config={config} currentPath={route.path}>
      <main id="main" className="site-page ac-guide">
        <div className="ss-container">
          <header className="ac-hero">
            <nav className="ac-breadcrumb" aria-label="Breadcrumb">
              <a href="/">Home</a>
              <span aria-hidden="true">/</span>
              <span aria-current="page">Agentic coding guide</span>
            </nav>
            <h1>{page.h1}</h1>
            {page.heroText ? (
              <p className="site-lede ac-lede">
                <RichText text={page.heroText} />
              </p>
            ) : null}
            <div className="ac-hero-meta">
              <p className="site-checked">
                Last read <time dateTime={READ_DATE}>{READ_LABEL}</time>.
              </p>
              <div className="ac-jump-links">
                <a className="ac-jump-primary" href="#worked-example">
                  Jump to worked example
                </a>
                <a className="ac-jump-secondary" href="/">
                  Open 15-tool table
                </a>
                <a className="ac-jump-secondary" href="/compare/">
                  Compare two tools
                </a>
              </div>
            </div>
          </header>

          <div className="ss-with-index ac-layout">
            <article className="ss-main ac-article" data-reading="">
              {/* 1. What agentic coding means */}
              {secMeaning ? (
                <section id={secMeaning.id} className="ss-section ac-section">
                  <h2>{secMeaning.heading}</h2>
                  {secMeaning.paragraphs?.map((p, i) => (
                    <p key={i}>
                      <RichText text={p} />
                    </p>
                  ))}
                  {secMeaning.highlights?.length ? (
                    <dl className="ac-pillars">
                      {secMeaning.highlights.map((item) => (
                        <div key={item.label} className="ac-pillar">
                          <dt>{item.label}</dt>
                          <dd>{item.detail}</dd>
                        </div>
                      ))}
                    </dl>
                  ) : null}
                </section>
              ) : null}

              {/* 2. How an agent runs: plan, edit, run, check */}
              {secLoop ? (
                <section id={secLoop.id} className="ss-section ac-section">
                  <h2>{secLoop.heading}</h2>
                  {secLoop.paragraphs?.map((p, i) => (
                    <p key={i}>
                      <RichText text={p} />
                    </p>
                  ))}
                  {secLoop.diagramSteps?.length ? (
                    <figure className="ac-figure">
                      <ol
                        className="ac-loop-grid"
                        aria-label="Agentic coding loop from repository plan through edit and shell execution to check"
                      >
                        {secLoop.diagramSteps.map((item, idx) => (
                          <li key={item.step} className="ac-loop-step">
                            <div className="ac-loop-head">
                              <span className="ac-step-num" aria-hidden="true">
                                {item.step}
                              </span>
                              <strong>{item.title}</strong>
                              {idx < secLoop.diagramSteps!.length - 1 ? (
                                <span className="ac-step-arrow" aria-hidden="true">
                                  -&gt;
                                </span>
                              ) : (
                                <span className="ac-step-loop" aria-hidden="true">
                                  loop / done
                                </span>
                              )}
                            </div>
                            <p>{item.detail}</p>
                          </li>
                        ))}
                      </ol>
                      {secLoop.diagramCaption ? (
                        <figcaption className="ac-caption">{secLoop.diagramCaption}</figcaption>
                      ) : null}
                    </figure>
                  ) : null}
                </section>
              ) : null}

              {/* 3. Agentic coding vs autocomplete suggestions */}
              {secCompare ? (
                <section id={secCompare.id} className="ss-section ac-section">
                  <h2>{secCompare.heading}</h2>
                  {secCompare.paragraphs?.map((p, i) => (
                    <p key={i}>
                      <RichText text={p} />
                    </p>
                  ))}
                  <figure className="ac-figure ac-flow-strip">
                      <div className="ac-flow-lane">
                        <span className="ac-flow-tag">Inline autocomplete</span>
                        <div className="ac-flow-nodes">
                          <span>You type</span>
                          <span className="ac-flow-sep" aria-hidden="true">-&gt;</span>
                          <span>Ghost suggestion</span>
                          <span className="ac-flow-sep" aria-hidden="true">-&gt;</span>
                          <span>Tab accept</span>
                          <span className="ac-flow-sep" aria-hidden="true">-&gt;</span>
                          <span>You run tests</span>
                        </div>
                      </div>
                      <div className="ac-flow-lane ac-flow-lane-agent">
                        <span className="ac-flow-tag">Agentic AI coding</span>
                        <div className="ac-flow-nodes">
                          <span>Goal + test command</span>
                          <span className="ac-flow-sep" aria-hidden="true">-&gt;</span>
                          <span>Read &amp; edit files</span>
                          <span className="ac-flow-sep" aria-hidden="true">-&gt;</span>
                          <span>Run tests &amp; iterate</span>
                          <span className="ac-flow-sep" aria-hidden="true">-&gt;</span>
                          <span>Verified diff</span>
                        </div>
                      </div>
                    <figcaption className="ac-caption">
                      Autocomplete assists one edit at a time; agentic AI coding closes the edit-and-test loop itself.
                    </figcaption>
                  </figure>
                  {secCompare.comparison ? (
                    <div className="ac-table-wrap">
                      <div className="ss-scroll" data-table="">
                        <table className="ac-table">
                          <caption>{secCompare.comparison.caption}</caption>
                          <thead>
                            <tr>
                              <th scope="col">{secCompare.comparison.headers[0]}</th>
                              <th scope="col">{secCompare.comparison.headers[1]}</th>
                              <th scope="col">{secCompare.comparison.headers[2]}</th>
                            </tr>
                          </thead>
                          <tbody>
                            {secCompare.comparison.rows.map((row) => (
                              <tr key={row.dimension}>
                                <th scope="row">{row.dimension}</th>
                                <td data-label={secCompare.comparison!.headers[1]}>{row.autocomplete}</td>
                                <td data-label={secCompare.comparison!.headers[2]}>{row.agentic}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  ) : null}
                </section>
              ) : null}

              {/* 4. One task worked end to end: fix a failing test */}
              {secExample ? (
                <section id={secExample.id} className="ss-section ac-section">
                  <h2>{secExample.heading}</h2>
                  {secExample.paragraphs?.map((p, i) => (
                    <p key={i}>
                      <RichText text={p} />
                    </p>
                  ))}
                  {secExample.example ? (
                    <div className="ac-example">
                      <figure className="ac-figure ac-code-figure">
                        <figcaption className="ac-fig-bar">
                          <span>1. Reproducible input &amp; failing test</span>
                          <span className="ac-badge">Vitest + TypeScript</span>
                        </figcaption>
                        <p className="ac-task-goal">
                          <strong>Goal:</strong> {secExample.example.taskSummary}
                        </p>
                        <div className="ac-code-pair">
                          <div className="ac-code-block">
                            <div className="ac-code-label">src/parser.ts (before)</div>
                            <pre>
                              <code>{secExample.example.inputCode}</code>
                            </pre>
                          </div>
                          <div className="ac-code-block">
                            <div className="ac-code-label">tests/parser.test.ts (failure)</div>
                            <pre>
                              <code>{secExample.example.failingTest}</code>
                            </pre>
                          </div>
                        </div>
                      </figure>

                      <figure className="ac-figure ac-prompt-figure">
                        <figcaption className="ac-fig-bar">
                          <span>2. Prompt handed to the agent</span>
                          <span className="ac-bar-actions">
                            <span className="ac-badge">Single instruction</span>
                            <CopyPromptButton text={secExample.example.prompt} />
                          </span>
                        </figcaption>
                        <blockquote className="ac-prompt-text">{secExample.example.prompt}</blockquote>
                      </figure>

                      <div className="ac-table-wrap">
                        <div className="ss-scroll" data-table="">
                          <table className="ac-table ac-trace-table">
                            <caption>3. Agent execution trace across two passes</caption>
                            <thead>
                              <tr>
                                <th scope="col">Pass</th>
                                <th scope="col">Agent action</th>
                                <th scope="col">Observed result</th>
                              </tr>
                            </thead>
                            <tbody>
                              {secExample.example.trace.map((row) => (
                                <tr key={row.pass}>
                                  <th scope="row">{row.pass}</th>
                                  <td data-label="Agent action">{row.action}</td>
                                  <td data-label="Observed result">{row.observation}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>

                      <figure className="ac-figure ac-code-figure">
                        <figcaption className="ac-fig-bar">
                          <span>4. Resulting git diff</span>
                          <span className="ac-badge ac-badge-pass">14/14 tests pass</span>
                        </figcaption>
                        <pre className="ac-diff">
                          <code>
                            {secExample.example.diff.split("\n").map((line, i) => renderDiffLine(line, i))}
                          </code>
                        </pre>
                      </figure>

                      <div className="ac-verify-box">
                        <h3>5. Verification checklist (before you commit)</h3>
                        <ol className="ac-verify-list">
                          {secExample.example.verification.map((item) => (
                            <li key={item.step}>
                              <strong>{item.step}:</strong> {item.check}
                            </li>
                          ))}
                        </ol>
                        <p className="ac-takeaway">{secExample.example.takeaway}</p>
                      </div>
                    </div>
                  ) : null}
                </section>
              ) : null}

              {/* 5. What it costs: dated free tiers and paid plans */}
              {secCosts ? (
                <section id={secCosts.id} className="ss-section ac-section">
                  <h2>{secCosts.heading}</h2>
                  {secCosts.paragraphs?.map((p, i) => (
                    <p key={i}>
                      <RichText text={p} />
                    </p>
                  ))}
                  <div className="ac-table-wrap">
                    <div className="ss-scroll" data-table="">
                      <table className="ac-table ac-cost-table">
                        <caption>
                          Sample vendor list prices across workflows (read {READ_DATE}, {READ_LABEL}; full {toolRows.length}-tool catalog on{" "}
                          <a href="/#tool">the live table</a>)
                        </caption>
                        <thead>
                          <tr>
                            <th scope="col">Tool</th>
                            <th scope="col">Runs in</th>
                            <th scope="col">Free tier</th>
                            <th scope="col">Published list pricing</th>
                            <th scope="col">Source</th>
                          </tr>
                        </thead>
                        <tbody>
                          {sampleCostRows.map((row) => (
                            <tr key={row.key}>
                              <th scope="row">
                                <strong>{row.name}</strong>
                                <span className="ac-vendor">{row.runs}</span>
                              </th>
                              <td data-label="Runs in">{row.runs}</td>
                              <td data-label="Free tier">
                                {row.free ? (
                                  <span className="ac-badge ac-badge-ok">Yes</span>
                                ) : (
                                  <span className="ac-badge ac-badge-muted">Paid only</span>
                                )}
                              </td>
                              <td data-label="Published pricing">{row.pricing}</td>
                              <td data-label="Source">
                                <a href={row.source} rel="noopener noreferrer" target="_blank">
                                  Vendor page
                                </a>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                  {secCosts.billingModels?.length ? (
                    <div className="ac-billing-grid">
                      {secCosts.billingModels.map((item) => (
                        <div key={item.model} className="ac-billing-item">
                          <h3>{item.model}</h3>
                          <p>{item.summary}</p>
                          <p className="ac-watch">
                            <strong>Watch for:</strong> {item.watchFor}
                          </p>
                        </div>
                      ))}
                    </div>
                  ) : null}
                </section>
              ) : null}

              {/* 6. Pick your first agent from the live table */}
              {secPick ? (
                <section id={secPick.id} className="ss-section ac-section">
                  <h2>{secPick.heading}</h2>
                  {secPick.paragraphs?.map((p, i) => (
                    <p key={i}>
                      <RichText text={p} />
                    </p>
                  ))}
                  {secPick.decisionMatrix?.length ? (
                    <div className="ac-table-wrap">
                      <div className="ss-scroll" data-table="">
                        <table className="ac-table">
                          <caption>Quick workflow filter guide for your first coding agent</caption>
                          <thead>
                            <tr>
                              <th scope="col">Your daily workflow</th>
                              <th scope="col">First filter on the home table</th>
                              <th scope="col">Recommended next check</th>
                            </tr>
                          </thead>
                          <tbody>
                            {secPick.decisionMatrix.map((row) => (
                              <tr key={row.workflow}>
                                <th scope="row">{row.workflow}</th>
                                <td data-label="First filter">{row.firstFilter}</td>
                                <td data-label="Next check">{row.nextStep}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  ) : null}
                </section>
              ) : null}

              {/* 7. Questions people ask */}
              {page.faq?.length ? (
                <section id="faq" className="ss-section ac-section ac-faq-section" aria-labelledby="ac-faq-h">
                  <h2 id="ac-faq-h">Questions people ask</h2>
                  <FaqList faq={page.faq} />
                </section>
              ) : null}
            </article>

            <nav className="site-legal-index" aria-label="On this page">
              <ul>
                {sections.map((s) => (
                  <li key={s.id}>
                    <a href={`#${s.id}`}>{s.heading}</a>
                  </li>
                ))}
                {page.faq?.length ? (
                  <li>
                    <a href="#faq">Questions people ask</a>
                  </li>
                ) : null}
              </ul>
            </nav>
          </div>

          <nav className="ac-bottom-cta ss-section" aria-label="Next tools">
            <div className="ac-bottom-inner">
              <div>
                <h2>Ready to choose your first agent?</h2>
                <p>
                  Filter all {toolRows.length} tools by workflow and free tier, or put two finalists side by side with prices read {READ_LABEL}.
                </p>
              </div>
              <div className="ac-bottom-actions">
                <a className="ac-btn-primary" href="/">
                  Open the 15-tool table
                </a>
                <a className="ac-btn-secondary" href="/compare/">
                  Compare two tools
                </a>
              </div>
            </div>
          </nav>
        </div>
      </main>
      <SiteFooter config={config} />
    </PageTop>
  );
}
