export const BROWSER_UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

export const BOT_UA = `${process.env.NEXT_PUBLIC_SITE_NAME || "Tracewise"}-OSINT/0.1 (+public-data lookups)`;

export type FetchTextResult = { status: number; body: string; ms: number; error?: string };

/** fetch with timeout, manual redirects, and a hard cap on how much body we read. */
export async function fetchText(
  url: string,
  init: RequestInit & { timeoutMs?: number; maxBytes?: number; parent?: AbortSignal } = {},
): Promise<FetchTextResult> {
  const t0 = Date.now();
  const { timeoutMs = 8000, maxBytes = 1_500_000, parent, ...rest } = init;
  const signals = [AbortSignal.timeout(timeoutMs)];
  if (parent) signals.push(parent);
  try {
    const res = await fetch(url, {
      redirect: "manual",
      cache: "no-store",
      ...rest,
      signal: AbortSignal.any(signals),
      headers: {
        "User-Agent": BROWSER_UA,
        Accept: "text/html,application/xhtml+xml,application/json;q=0.9,*/*;q=0.8",
        "Accept-Language": "en-US,en;q=0.9",
        ...(rest.headers as Record<string, string> | undefined),
      },
    });
    let body = "";
    if (res.body) {
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let total = 0;
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        total += value.byteLength;
        body += dec.decode(value, { stream: true });
        if (total > maxBytes) {
          await reader.cancel().catch(() => {});
          break;
        }
      }
    }
    return { status: res.status, body, ms: Date.now() - t0 };
  } catch (e) {
    const err = e as Error;
    const elapsed = Date.now() - t0;
    let name: string;
    if (err.name === "TimeoutError" || err.name === "AbortError" || (err.message === "terminated" && elapsed >= timeoutMs - 50)) name = "timeout";
    else if (err.message === "terminated") name = "connection closed";
    else name = err.message || "fetch_failed";
    return { status: 0, body: "", ms: Date.now() - t0, error: name };
  }
}

export async function fetchJson<T>(url: string, init: RequestInit & { timeoutMs?: number } = {}): Promise<{ status: number; data: T | null; error?: string }> {
  const { timeoutMs = 8000, ...rest } = init;
  try {
    const res = await fetch(url, {
      cache: "no-store",
      ...rest,
      signal: AbortSignal.timeout(timeoutMs),
      headers: { "User-Agent": BOT_UA, Accept: "application/json", ...(rest.headers as Record<string, string> | undefined) },
    });
    const text = await res.text();
    let data: T | null = null;
    try {
      data = JSON.parse(text) as T;
    } catch {
      data = null;
    }
    return { status: res.status, data };
  } catch (e) {
    return { status: 0, data: null, error: (e as Error).name === "TimeoutError" ? "timeout" : "fetch_failed" };
  }
}
