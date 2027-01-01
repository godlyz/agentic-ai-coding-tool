"use client";

import { useMemo, useState } from "react";
import type { ToolRow } from "../../lib/prices";
import type { UiStrings } from "../../lib/ui-strings";
import { formatMessage } from "../../lib/ui-strings";
import { READ_LABEL } from "../../lib/prices";
import { Field, Fields, PrimaryAction } from "@/components/Layout";

export type ToolTableStrings = UiStrings;
export type ToolRowView = ToolRow & { freeText: string };

const RUNS = (t: UiStrings): Record<string, string> => ({ terminal: t.terminal, editor: t.editor, cloud: t.cloud, desktop: t.desktop });

export default function ToolTable({ rows, t, language }: { rows: ToolRowView[]; t: UiStrings; language: string }) {
  const [q, setQ] = useState("");
  const [runs, setRuns] = useState("all");
  const [free, setFree] = useState("any");
  const [applied, setApplied] = useState<{ q: string; runs: string; free: string } | null>(null);
  const [state, setState] = useState<"idle" | "working" | "success">("idle");
  const runOptions = useMemo(() => [...new Set(rows.map((r) => r.runs.toLowerCase()))].map((v) => [v, RUNS(t)[v] ?? v] as const), [rows, t]);
  const needle = q.trim().toLowerCase();
  const live = useMemo(() => rows.filter((r) => {
    if (applied) {
      if (applied.q && !r.name.toLowerCase().includes(applied.q.toLowerCase())) return false;
      if (applied.runs !== "all" && r.runs.toLowerCase() !== applied.runs) return false;
      if (applied.free === "yes" && !r.free) return false;
      if (applied.free === "no" && r.free) return false;
      return true;
    }
    return true;
  }), [rows, applied]);
  const shown = applied ? live : rows.filter((r) => (!needle || r.name.toLowerCase().includes(needle)) && (runs === "all" || r.runs.toLowerCase() === runs) && (free === "any" || (free === "yes") === r.free));
  const all = rows.length;
  const count = shown.length === all ? formatMessage(t.countAll, { n: all }) : shown.length === 0 ? t.countNone : formatMessage(t.countSome, { n: shown.length, total: all });
  const dirty = Boolean(q || runs !== "all" || free !== "any");
  const active = Boolean(applied) || dirty;

  function run() {
    setState("working");
    setApplied({ q: q.trim(), runs, free });
    window.setTimeout(() => setState("success"), 120);
  }
  function clear() {
    setQ(""); setRuns("all"); setFree("any"); setApplied(null); setState("idle");
  }

  return (
    <section id="tool" aria-label={t.toolLabel} className="tool-table" data-capability="filter-tool-table" data-operation="dataset-query" data-state={state} data-shipsite-manual-tasks="">
      <div className="tool-table-controls">
        <Fields columns={3}>
          <Field label={t.toolQ} htmlFor="tt-q">
            <input id="tt-q" name="q" data-input="q" data-tool-input="q" type="search" value={q} placeholder={t.toolQPlaceholder} onChange={(e) => { setQ(e.target.value); setApplied(null); setState("idle"); }} />
          </Field>
          <Field label={t.toolRuns} htmlFor="tt-runs">
            <select id="tt-runs" name="runs" data-input="runs" data-tool-input="runs" value={runs} onChange={(e) => { setRuns(e.target.value); setApplied(null); setState("idle"); }}>
              <option value="all">{t.anyRuns}</option>
              {runOptions.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </Field>
          <Field label={t.toolFree} htmlFor="tt-free">
            <select id="tt-free" name="free" data-input="free" data-tool-input="free" value={free} onChange={(e) => { setFree(e.target.value); setApplied(null); setState("idle"); }}>
              <option value="any">{t.anyFree}</option>
              <option value="yes">{t.freeOnly}</option>
              <option value="no">{t.paidOnly}</option>
            </select>
          </Field>
        </Fields>
        <div className="tool-table-actions">
          <PrimaryAction onClick={run} data-action="filter">{state === "working" ? t.working : t.filterAction}</PrimaryAction>
          {dirty ? <button type="button" className="site-linkbtn" onClick={clear}>{t.clearFilters}</button> : null}
        </div>
      </div>
      <div className="tool-table-result" data-tool-output="" data-result="" data-state={active ? "filtered" : "idle"} aria-live="polite">
        <p className="tool-count" data-count=""><span>{count}</span><span className="stamp">{formatMessage(t.readStamp, { date: READ_LABEL })}</span></p>
        <div className="ss-scroll">
          <table>
            <thead><tr><th scope="col">{t.colTool}</th><th scope="col">{t.colRuns}</th><th scope="col">{t.colPricing}</th><th scope="col">{t.colFree}</th></tr></thead>
            <tbody>
              {shown.map((r) => (
                <tr key={r.key} data-tool-row={r.key}>
                  <td data-label="">{r.name}</td><td data-label={t.colRuns}>{r.runs}</td><td data-label={t.colPricing}>{r.pricing}{r.source ? <> <a className="site-src" href={r.source} target="_blank" rel="noopener noreferrer">{t.vendorLink}</a></> : null}</td><td data-label={t.colFree}>{r.free ? t.yes : t.no}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {shown.length === 0 ? <p className="tool-empty">{t.countNone}</p> : null}
      </div>
    </section>
  );
}
