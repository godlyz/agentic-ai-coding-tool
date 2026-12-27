"use client";
// The comparer: the site's one tool. A search field and a "where it runs"
// select filter the verified table live on the visitor's own device — no
// wait, no server round trip, so the task is reported as an instant action
// (start + outcome in the handler, never on page load).
//
// Arrival shows the first three rows so the whole loop — fields, table,
// count, Clear filters and the primary button — closes inside one desktop
// screen; "Show all 5 tools" reveals the rest. An active filter always
// shows every match, and no match at all says so honestly.
import { useEffect, useMemo, useRef, useState } from "react";
import { formatMessage, type UiStrings } from "@/lib/ui-strings";
import { track } from "@/lib/shipsite-events";
import { longDate, shortDate } from "@/components/native/prose";

export type ComparerRow = {
  cells: string[];
  sourceUrl?: string;
  observedAt?: string;
  tags: string[];
};

const SURFACES: { id: string; key: keyof UiStrings }[] = [
  { id: "all", key: "surfaceAll" },
  { id: "desktop", key: "surfaceDesktop" },
  { id: "browser", key: "surfaceBrowser" },
  { id: "cli", key: "surfaceCli" },
  { id: "selfhosted", key: "surfaceSelfHosted" },
];

const ARRIVAL_ROWS = 3;

function normalize(value: string): string {
  return value.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

export default function ComparerTool({ columns, rows, lastCheckedAt, language, strings: t, cta }: {
  columns: string[];
  rows: ComparerRow[];
  lastCheckedAt: string;
  language: string;
  strings: UiStrings;
  cta: { label: string; href: string };
}) {
  const [query, setQuery] = useState("");
  const [surface, setSurface] = useState("all");
  const [expanded, setExpanded] = useState(false);

  const searchable = useMemo(
    () => rows.map((row) => normalize(row.cells.join(" ") + " " + (row.sourceUrl ?? ""))),
    [rows],
  );

  const matched = useMemo(() => {
    const needle = normalize(query.trim());
    return rows.filter((row, index) => {
      const textOk = needle === "" || searchable[index].includes(needle);
      const surfaceOk = surface === "all" || row.tags.includes(surface);
      return textOk && surfaceOk;
    });
  }, [rows, searchable, query, surface]);

  const filtered = query.trim() !== "" || surface !== "all";
  const visible = filtered ? matched : expanded ? matched : matched.slice(0, ARRIVAL_ROWS);
  const state = filtered ? (matched.length > 0 ? "success" : "empty") : "idle";

  const countText = filtered
    ? matched.length === 1
      ? t.countOne
      : formatMessage(t.countMany, { count: matched.length })
    : formatMessage(t.countArrival, { count: rows.length });

  // The filter is instant, so the kit's working→result transition never
  // happens. Report the run from the action itself, debounced so a burst of
  // keystrokes is one run, and never count the page load.
  const mounted = useRef(false);
  const lastRun = useRef("");
  useEffect(() => {
    const key = `${query}\u0000${surface}`;
    if (!mounted.current) {
      mounted.current = true;
      lastRun.current = key;
      return;
    }
    if (key === lastRun.current) return;
    lastRun.current = key;
    const timer = setTimeout(() => {
      track("task_start");
      track("task_complete");
    }, 450);
    return () => clearTimeout(timer);
  }, [query, surface]);

  const filterKey = `${normalize(query.trim())}|${surface}`;

  return (
    <section
      id="comparer"
      className="ss-tool"
      data-capability="comparer-dataset-query"
      data-operation="dataset-query"
      data-state={state}
    >
      <div className="ss-tool-body">
      <div className="ss-fields ss-tool-part">
        <div className="ss-field">
          <label className="ss-field-label" htmlFor="q">
            {t.searchLabel}
          </label>
          <input
            id="q"
            name="q"
            type="search"
            className="ss-search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t.searchPlaceholder}
            maxLength={80}
            autoComplete="off"
          />
        </div>
        <div className="ss-field">
          <label className="ss-field-label" htmlFor="run">
            {t.surfaceLabel}
          </label>
          <select id="run" name="run" className="ss-search" value={surface} onChange={(event) => setSurface(event.target.value)}>
            {SURFACES.map((option) => (
              <option key={option.id} value={option.id}>
                {t[option.key]}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="ss-tablewrap ss-tool-part" data-tool-output>
        <table className="ss-table ss-cmp-table">
          <caption>{formatMessage(t.tableCaption, { date: longDate(lastCheckedAt, language) })}</caption>
          <thead>
            <tr>
              {columns.map((column) => (
                <th key={column} scope="col">
                  {column}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visible.length === 0 ? (
              <tr className="ss-empty-row">
                <td colSpan={columns.length}>{t.noMatch}</td>
              </tr>
            ) : (
              visible.map((row) => (
                <tr key={`${filterKey}|${row.cells[0]}`}>
                  <td className="tool" data-label={columns[0]}>
                    <span className="toolhead">
                      <strong>{row.cells[0]}</strong>
                      {row.observedAt ? (
                        <span className="verified-chip">{formatMessage(t.verifiedChip, { date: shortDate(row.observedAt, language) })}</span>
                      ) : null}
                    </span>
                  </td>
                  {row.cells.slice(1).map((cell, cellIndex) => (
                    <td key={cellIndex} data-label={columns[cellIndex + 1]}>
                      {cell}
                      {row.sourceUrl && cellIndex === row.cells.length - 2 ? (
                        <>
                          {" · "}
                          <a className="src" href={row.sourceUrl} target="_blank" rel="noopener noreferrer">
                            {t.sourceLabel}
                          </a>
                        </>
                      ) : null}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="ss-tool-note">
        <span className="ss-count" aria-live="polite">
          {countText}
        </span>
        {filtered ? (
          <button
            className="ss-quiet"
            type="button"
            onClick={() => {
              setQuery("");
              setSurface("all");
            }}
          >
            {t.clearFilters}
          </button>
        ) : (
          <button className="ss-quiet" type="button" onClick={() => setExpanded((value) => !value)}>
            {expanded ? t.showFewer : formatMessage(t.showAll, { count: rows.length })}
          </button>
        )}
        <a className="ss-primary" href={cta.href}>
          {cta.label}
        </a>
      </div>
      </div>
    </section>
  );
}
