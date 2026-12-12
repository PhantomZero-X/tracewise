"use client";

import { useState } from "react";
import { IconCopy, IconDownload, IconLink, IconPrint } from "./Icons";

function download(name: string, mime: string, content: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function csvCell(v: unknown) {
  const s = v == null ? "" : String(v);
  // neutralise spreadsheet formula injection
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

export function toCsv(rows: Record<string, unknown>[]) {
  if (!rows.length) return "";
  const cols = [...new Set(rows.flatMap((r) => Object.keys(r)))];
  return [cols.join(","), ...rows.map((r) => cols.map((c) => csvCell(r[c])).join(","))].join("\r\n");
}

export function useToast() {
  const [msg, setMsg] = useState("");
  const show = (m: string) => {
    setMsg(m);
    setTimeout(() => setMsg(""), 1600);
  };
  const node = msg ? (
    <div className="toast" role="status">
      {msg}
    </div>
  ) : null;
  return { show, node };
}

export async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement("textarea");
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    ta.remove();
    return ok;
  }
}

export function ExportBar({
  filename,
  getJson,
  getRows,
  disabled,
}: {
  filename: string;
  getJson: () => unknown;
  getRows: () => Record<string, unknown>[];
  disabled?: boolean;
}) {
  const t = useToast();
  return (
    <div className="toolbar">
      <button
        className="btn btn-ghost btn-sm"
        type="button"
        onClick={async () => t.show((await copyText(window.location.href)) ? "Link copied" : "Copy failed")}
      >
        <IconLink size={14} /> Copy link
      </button>
      <button className="btn btn-ghost btn-sm" type="button" disabled={disabled} onClick={() => download(`${filename}.json`, "application/json", JSON.stringify(getJson(), null, 2))}>
        <IconDownload size={14} /> JSON
      </button>
      <button className="btn btn-ghost btn-sm" type="button" disabled={disabled} onClick={() => download(`${filename}.csv`, "text/csv;charset=utf-8", "\uFEFF" + toCsv(getRows()))}>
        <IconDownload size={14} /> CSV
      </button>
      <button className="btn btn-ghost btn-sm" type="button" onClick={() => window.print()}>
        <IconPrint size={14} /> PDF
      </button>
      {t.node}
    </div>
  );
}

/** Export bar for server-rendered reports: data is embedded as JSON in the page. */
export function StaticExport({ filename, data, rows }: { filename: string; data: unknown; rows: Record<string, unknown>[] }) {
  return <ExportBar filename={filename} getJson={() => data} getRows={() => rows} />;
}

export function CopyButton({ text, label = "Copy" }: { text: string; label?: string }) {
  const t = useToast();
  return (
    <>
      <button className="icon-btn" type="button" aria-label={label} title={label} onClick={async () => t.show((await copyText(text)) ? "Copied" : "Copy failed")}>
        <IconCopy size={13} />
      </button>
      {t.node}
    </>
  );
}
