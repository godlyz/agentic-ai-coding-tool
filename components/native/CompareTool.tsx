"use client";

import { useState } from "react";
import type { UiStrings } from "../../lib/ui-strings";
import { Field, Fields, PrimaryAction } from "@/components/Layout";
import { READ_LABEL } from "../../lib/prices";

export type CompareRow = { key: string; name: string; where: string; pricing: string; free: string; url?: string };

export default function CompareTool({ rows, t, toolHref }: { rows: CompareRow[]; t: UiStrings; toolHref: string }) {
  const [a, setA] = useState(rows[0]?.key ?? "");
  const [b, setB] = useState(rows[1]?.key ?? "");
  const [result, setResult] = useState<{ a: string; b: string } | null>(null);
  const [state, setState] = useState<"idle" | "error" | "success">("idle");
  const ready = Boolean(a && b);
  const same = Boolean(a && b && a === b);
  const rowA = result ? rows.find((r) => r.key === result.a) : undefined;
  const rowB = result ? rows.find((r) => r.key === result.b) : undefined;
  const lines: { label: string; a: string; b: string }[] = rowA && rowB
    ? [{ label: t.colRuns, a: rowA.where, b: rowB.where }, { label: t.colPricing, a: rowA.pricing, b: rowB.pricing }, { label: t.colFree, a: rowA.free, b: rowB.free }, { label: t.readOn, a: READ_LABEL, b: READ_LABEL }]
    : [];

  function run() {
    if (!a || !b) return;
    if (a === b) { const other = rows.find((r) => r.key !== a); if (!other) return; setB(other.key); setResult({ a, b: other.key }); setState("success"); return; }
    setResult({ a, b }); setState("success");
  }

  return (
    <section id="tool" aria-label={t.compareLabel} className="compare-tool" data-capability="compare-two" data-operation="dataset-query" data-state={state} data-error={state === "error" ? "same_tool" : undefined} data-shipsite-manual-tasks="">
      <div className="compare-inputs">
        <Fields columns={2}>
          <Field label={t.compareA} htmlFor="ct-a">
            <select id="ct-a" name="tool-a" data-input="tool-a" data-tool-input="tool-a" value={a} onChange={(e) => { setA(e.target.value); setResult(null); setState("idle"); }}>
              {rows.map((r) => <option key={r.key} value={r.key} disabled={r.key === b}>{r.name}</option>)}
            </select>
          </Field>
          <Field label={t.compareB} htmlFor="ct-b">
            <select id="ct-b" name="tool-b" data-input="tool-b" data-tool-input="tool-b" value={b} onChange={(e) => { setB(e.target.value); setResult(null); setState("idle"); }}>
              {rows.map((r) => <option key={r.key} value={r.key} disabled={r.key === a}>{r.name}</option>)}
            </select>
          </Field>
        </Fields>
        <div className="capability-actions"><PrimaryAction onClick={run} aria-disabled={!ready} data-action="compare" data-jtbd-action="compare" className="primary">
          {ready ? t.compareAction : t.compareHint}
        </PrimaryAction></div>
        {state === "error" ? <p className="site-error" role="alert" data-error-message="">{t.sameTool}</p> : null}
      </div>
      {rowA && rowB ? (
        <div className="compare-result" data-tool-output="" data-result="" data-state="success">
          <p className="compare-title">{t.compareResultLabel}</p>
          <div className="ss-scroll">
            <table className="compare-table">
              <thead><tr><th scope="col">{t.compareA}</th><th scope="col">{t.compareB}</th></tr></thead>
              <tbody>
                <tr className="compare-names"><th scope="row">{rowA.name}</th><th scope="row">{rowB.name}</th></tr>
                {lines.map((l) => (
                  <tr key={l.label} data-changed={l.a !== l.b ? "" : undefined}>
                    <td><span className="compare-label">{l.label}</span>{l.a}</td>
                    <td><span className="compare-label">{l.label}</span>{l.b}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="compare-links">
            {rowA.url ? <a href={rowA.url} target="_blank" rel="noopener noreferrer">{rowA.name}</a> : null}
            {rowB.url ? <a href={rowB.url} target="_blank" rel="noopener noreferrer">{rowB.name}</a> : null}
          </div>
        </div>
      ) : null}
      <p className="compare-sample">
        <button type="button" className="site-linkbtn" data-shipsite-sample="" onClick={() => {
          const ra = rows.find((r) => /claude code/i.test(r.name)) ?? rows[0];
          const rb = rows.find((r) => /^cursor/i.test(r.name)) ?? rows[1];
          if (!ra || !rb || ra === rb) return;
          setA(ra.key); setB(rb.key); setResult({ a: ra.key, b: rb.key }); setState("success");
        }}>{t.tryPair}: Claude Code / Cursor</button>
      </p>
    </section>
  );
}
