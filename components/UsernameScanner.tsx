"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { catLabel, type EnrichCard, type ScanMeta, type SiteResult, type SiteStatus } from "@/lib/types";
import { CopyButton, ExportBar } from "./Export";
import { IconExternal } from "./Icons";
import { RelationGraph } from "./RelationGraph";

type Tab = "found" | "missing" | "unknown" | "error" | "all";

const TAB_LABEL: Record<Tab, string> = { found: "Found", missing: "Not found", unknown: "Unclear", error: "Errors", all: "All" };

declare global {
  interface Window {
    __twEnrich?: EnrichCard[];
  }
}

/** Receives server-rendered enrichment (streamed in a Suspense boundary) and hands it to the scanner. */
export function EnrichBridge({ cards }: { cards: EnrichCard[] }) {
  useEffect(() => {
    window.__twEnrich = cards;
    window.dispatchEvent(new Event("tw-enrich"));
  }, [cards]);
  return null;
}

export function UsernameScanner({ username, sensitive }: { username: string; sensitive: boolean }) {
  const [enrich, setEnrich] = useState<EnrichCard[]>([]);
  useEffect(() => {
    const on = () => setEnrich(window.__twEnrich || []);
    on();
    window.addEventListener("tw-enrich", on);
    return () => window.removeEventListener("tw-enrich", on);
  }, []);
  const [meta, setMeta] = useState<ScanMeta | null>(null);
  const [results, setResults] = useState<SiteResult[]>([]);
  const [state, setState] = useState<"connecting" | "running" | "done" | "error" | "limited">("connecting");
  const [doneInfo, setDoneInfo] = useState<{ ms: number; truncated: boolean } | null>(null);
  const [tab, setTab] = useState<Tab>("found");
  const [cat, setCat] = useState<string>("all");
  const [filter, setFilter] = useState("");
  const buf = useRef<SiteResult[]>([]);

  useEffect(() => {
    setResults([]);
    setMeta(null);
    setState("connecting");
    buf.current = [];
    const qs = new URLSearchParams({ u: username });
    if (sensitive) qs.set("sensitive", "1");
    const es = new EventSource(`/api/scan/username?${qs.toString()}`);
    // batch UI updates to keep rendering cheap while hundreds of results stream in
    const flush = setInterval(() => {
      if (buf.current.length) {
        const add = buf.current;
        buf.current = [];
        setResults((r) => r.concat(add));
      }
    }, 200);
    es.addEventListener("meta", (e) => {
      setMeta(JSON.parse((e as MessageEvent).data));
      setState("running");
    });
    es.addEventListener("result", (e) => buf.current.push(JSON.parse((e as MessageEvent).data)));
    es.addEventListener("done", (e) => {
      setDoneInfo(JSON.parse((e as MessageEvent).data));
      setState("done");
      es.close();
    });
    es.onerror = () => {
      es.close();
      setState((s) => (s === "connecting" ? "limited" : s === "done" ? s : "error"));
    };
    return () => {
      clearInterval(flush);
      es.close();
    };
  }, [username, sensitive]);

  // flush any remainder once finished
  useEffect(() => {
    if ((state === "done" || state === "error") && buf.current.length) {
      const add = buf.current;
      buf.current = [];
      setResults((r) => r.concat(add));
    }
  }, [state]);

  const counts = useMemo(() => {
    const c: Record<SiteStatus, number> = { found: 0, missing: 0, unknown: 0, error: 0 };
    for (const r of results) c[r.status]++;
    return c;
  }, [results]);

  const catCounts = useMemo(() => {
    const m = new Map<string, number>();
    for (const r of results) if (r.status === "found") m.set(r.cat, (m.get(r.cat) || 0) + 1);
    return m;
  }, [results]);

  const visible = useMemo(() => {
    const f = filter.trim().toLowerCase();
    return results
      .filter((r) => (tab === "all" || r.status === tab) && (cat === "all" || r.cat === cat) && (!f || r.name.toLowerCase().includes(f)))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [results, tab, cat, filter]);

  const found = useMemo(() => results.filter((r) => r.status === "found").sort((a, b) => a.cat.localeCompare(b.cat) || a.name.localeCompare(b.name)), [results]);
  const total = meta?.total || 0;
  const pct = total ? Math.round((results.length / total) * 100) : 0;
  const running = state === "running" || state === "connecting";

  const graphNodes = useMemo(
    () => [
      ...(enrich || []).map((c) => ({ id: `en-${c.source}`, label: c.source, group: "verified profile", href: c.url })),
      ...found.filter((r) => !(enrich || []).some((c) => c.source.toLowerCase() === r.name.toLowerCase())).map((r) => ({ id: r.name, label: r.name, group: catLabel(r.cat), href: r.url })),
    ],
    [found, enrich],
  );

  return (
    <>
      <div className="toolbar" style={{ justifyContent: "flex-end", marginTop: -8, marginBottom: 14 }}>
        <ExportBar
          filename={`username-${username}`}
          disabled={!results.length}
          getJson={() => ({ lookup: "username", query: username, generatedAt: new Date().toISOString(), complete: state === "done", profiles: enrich || [], sites: results })}
          getRows={() => results.map((r) => ({ site: r.name, category: catLabel(r.cat), status: r.status, url: r.url, http: r.http, ms: r.ms, note: r.note || "" }))}
        />
      </div>

      <div className="stats">
        <div className="stat">
          <div className="stat-k">Accounts found</div>
          <div className="stat-v" style={{ color: "var(--ok)" }}>{counts.found}</div>
        </div>
        <div className="stat">
          <div className="stat-k">Sites checked</div>
          <div className="stat-v">
            {results.length}
            <span style={{ color: "var(--faint)", fontSize: 15 }}> / {total || "…"}</span>
          </div>
        </div>
        <div className="stat">
          <div className="stat-k">Categories hit</div>
          <div className="stat-v">{catCounts.size}</div>
        </div>
        <div className="stat">
          <div className="stat-k">Unclear / errors</div>
          <div className="stat-v" style={{ color: "var(--muted)" }}>
            {counts.unknown + counts.error}
          </div>
        </div>
      </div>

      <div style={{ marginTop: 18 }}>
        <div className="progress" aria-label="Scan progress" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
          <i style={{ width: `${state === "done" ? 100 : pct}%` }} />
        </div>
        <div className="scan-status" aria-live="polite">
          <span>
            {running && <span className="live-dot" />}
            {state === "connecting" && "Connecting…"}
            {state === "running" && `Scanning ${total} sites live · ${pct}%`}
            {state === "done" && `Done in ${((doneInfo?.ms || 0) / 1000).toFixed(1)}s${doneInfo?.truncated ? " (time budget reached, some sites skipped)" : ""}`}
            {state === "error" && "Connection dropped. Partial results shown."}
            {state === "limited" && "Could not start the scan (rate limit or human check). Wait a minute and reload."}
          </span>
          <span className="mono">{counts.found} hits</span>
        </div>
      </div>

      <section className="section" style={{ paddingTop: 12 }}>
        <div className="section-head">
          <h2>Relation graph</h2>
          <p>Input at centre; verified profiles and detected accounts around it.</p>
        </div>
        <RelationGraph center={`@${username}`} nodes={graphNodes} />
      </section>

      <section className="section">
        <div className="section-head">
          <h2>Site results</h2>
          <p>Detection rules from WhatsMyName. Always open the profile to confirm it is the same person.</p>
        </div>
        <div className="filters">
          <div className="seg" role="group" aria-label="Status">
            {(["found", "missing", "unknown", "error", "all"] as Tab[]).map((t) => (
              <button key={t} type="button" aria-pressed={tab === t} onClick={() => setTab(t)}>
                {TAB_LABEL[t]}
                <span className="n">{t === "all" ? results.length : counts[t]}</span>
              </button>
            ))}
          </div>
          <input className="input" style={{ height: 34, fontSize: 13, maxWidth: 220 }} placeholder="Filter sites…" value={filter} onChange={(e) => setFilter(e.target.value)} aria-label="Filter sites" />
        </div>
        <div className="chips" style={{ marginBottom: 12 }}>
          <button type="button" className="chip" aria-pressed={cat === "all"} onClick={() => setCat("all")}>
            all categories
          </button>
          {(meta?.categories || []).map((c) => (
            <button key={c} type="button" className="chip" aria-pressed={cat === c} onClick={() => setCat(c)}>
              {catLabel(c)}
              {catCounts.get(c) ? ` · ${catCounts.get(c)}` : ""}
            </button>
          ))}
        </div>
        <div className="rows">
          {visible.length === 0 ? (
            <div className="empty">{running ? <><span className="spinner" /> Waiting for results…</> : "Nothing in this view."}</div>
          ) : (
            visible.map((r) => (
              <div className="row" key={r.name}>
                <span className={`st ${r.status}`} title={r.status} />
                <div style={{ minWidth: 0 }}>
                  <span className="nm">{r.name}</span>{" "}
                  <span className="badge" style={{ marginLeft: 4 }}>{catLabel(r.cat)}</span>
                  <a className="u" href={r.url} target="_blank" rel="noopener noreferrer nofollow">
                    {r.url}
                  </a>
                </div>
                <div className="meta">
                  {r.note && <span className="badge warn">{r.note}</span>}
                  <span className="badge http mono">{r.http || "-"} · {r.ms}ms</span>
                  <CopyButton text={r.url} label="Copy URL" />
                  <a className="icon-btn" href={r.url} target="_blank" rel="noopener noreferrer nofollow" aria-label={`Open ${r.name}`}>
                    <IconExternal size={13} />
                  </a>
                </div>
              </div>
            ))
          )}
        </div>
      </section>
    </>
  );
}
