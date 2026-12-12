import wmn from "@/data/wmn-data.json";
import { fetchText } from "./fetcher";
import { SENSITIVE_CATS, type SiteResult, type SiteStatus } from "./types";

/*
 * Username presence detection using the WhatsMyName dataset
 * (https://github.com/WebBreacher/WhatsMyName, CC BY-SA 4.0, (C) Micah Hoffman).
 * Detection rules follow the dataset semantics:
 *   found   = HTTP status == e_code AND body contains e_string
 *   missing = HTTP status == m_code AND body contains m_string (either signal is enough when the other is absent)
 */

export type WmnSite = {
  name: string;
  uri_check: string;
  uri_pretty?: string;
  post_body?: string;
  headers?: Record<string, string>;
  e_code: number;
  e_string: string;
  m_code: number;
  m_string: string;
  cat: string;
  strip_bad_char?: string;
  valid?: boolean;
  protection?: string[];
};

const ALL = (wmn as unknown as { sites: WmnSite[] }).sites;

export function sites(opts: { sensitive: boolean }): WmnSite[] {
  return ALL.filter(
    (s) => s.valid !== false && s.cat !== "archived" && (opts.sensitive || !SENSITIVE_CATS.includes(s.cat)),
  );
}

export function categoriesOf(list: WmnSite[]) {
  return [...new Set(list.map((s) => s.cat))].sort();
}

export const DATASET_SIZE = ALL.length;

function fill(tpl: string, account: string, encode = true) {
  return tpl.split("{account}").join(encode ? encodeURIComponent(account) : account);
}

export function classify(site: WmnSite, status: number, body: string): SiteStatus {
  const eStr = site.e_string ?? "";
  const mStr = site.m_string ?? "";
  const hasE = eStr === "" || body.includes(eStr);
  const hasM = mStr !== "" && body.includes(mStr);
  if (status === site.e_code && hasE && !hasM) return "found";
  if (status === site.m_code && (mStr === "" || hasM)) return "missing";
  if (hasM) return "missing";
  if (status === site.m_code && site.m_code !== site.e_code) return "missing";
  return "unknown";
}

export async function checkSite(site: WmnSite, username: string, parent?: AbortSignal, timeoutMs = 8000): Promise<SiteResult> {
  let account = username;
  if (site.strip_bad_char) for (const ch of site.strip_bad_char) account = account.split(ch).join("");
  const url = fill(site.uri_check, account);
  const pretty = fill(site.uri_pretty || site.uri_check, account);
  const init: RequestInit & { timeoutMs: number; parent?: AbortSignal } = {
    timeoutMs,
    parent,
    headers: site.headers,
  };
  if (site.post_body) {
    init.method = "POST";
    init.body = fill(site.post_body, account, false);
  }
  const r = await fetchText(url, init);
  if (r.error) {
    return { name: site.name, cat: site.cat, url: pretty, status: "error", http: 0, ms: r.ms, note: r.error };
  }
  let status = classify(site, r.status, r.body);
  let note: string | undefined;
  if (status === "unknown" && [403, 429, 503].includes(r.status)) {
    status = "error";
    note = r.status === 429 ? "rate limited" : "blocked (bot protection)";
  }
  return { name: site.name, cat: site.cat, url: pretty, status, http: r.status, ms: r.ms, note };
}

/** Run tasks with a fixed concurrency limit, yielding results as they complete. */
export async function* pool<T, R>(items: T[], limit: number, fn: (t: T) => Promise<R>): AsyncGenerator<R> {
  const queue = items.slice();
  const running = new Set<Promise<{ p: Promise<unknown>; r: R }>>();
  const launch = () => {
    const item = queue.shift()!;
    const p: Promise<{ p: Promise<unknown>; r: R }> = fn(item).then((r) => ({ p, r }));
    running.add(p);
  };
  while (queue.length && running.size < limit) launch();
  while (running.size) {
    const { p, r } = await Promise.race(running);
    running.delete(p as Promise<{ p: Promise<unknown>; r: R }>);
    if (queue.length) launch();
    yield r;
  }
}
