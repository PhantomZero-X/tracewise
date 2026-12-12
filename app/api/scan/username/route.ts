import { gate, PRIVATE_HEADERS, COST } from "@/lib/guard";
import { validUsername, type SiteResult } from "@/lib/types";
import { categoriesOf, checkSite, pool, sites } from "@/lib/wmn";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

/**
 * GET /api/scan/username?u=<name>&sensitive=0|1
 * Server-Sent Events stream:
 *   event: meta     {total, username, categories}
 *   event: result   SiteResult
 *   event: done     {checked, found, ms, truncated}
 * Nothing is logged or stored; results exist only in this response stream.
 */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const u = (url.searchParams.get("u") || "").trim().replace(/^@/, "");
  if (!validUsername(u)) {
    return new Response(JSON.stringify({ error: "invalid_username" }), { status: 400, headers: { "Content-Type": "application/json", ...PRIVATE_HEADERS } });
  }
  const blocked = gate(req, COST.username);
  if (blocked) return blocked;

  const list = sites({ sensitive: url.searchParams.get("sensitive") === "1" });
  const concurrency = Math.max(1, Math.min(50, Number(process.env.SCAN_CONCURRENCY || 20)));
  const timeoutMs = Math.max(2000, Math.min(20000, Number(process.env.SCAN_TIMEOUT_MS || 8000)));
  const budgetMs = Number(process.env.SCAN_BUDGET_MS || 240_000);
  const t0 = Date.now();
  const enc = new TextEncoder();
  const ctrl = new AbortController();
  req.signal.addEventListener("abort", () => ctrl.abort());

  const stream = new ReadableStream({
    async start(controller) {
      let closed = false;
      const send = (event: string, data: unknown) => {
        if (closed) return;
        try {
          controller.enqueue(enc.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`));
        } catch {
          closed = true;
        }
      };
      const hb = setInterval(() => {
        if (!closed) try { controller.enqueue(enc.encode(`: ping\n\n`)); } catch { closed = true; }
      }, 15000);

      send("meta", { total: list.length, username: u, categories: categoriesOf(list) });
      let checked = 0;
      let found = 0;
      let truncated = false;
      try {
        for await (const r of pool(list, concurrency, async (s): Promise<SiteResult> => {
          if (ctrl.signal.aborted || Date.now() - t0 > budgetMs) {
            truncated = !ctrl.signal.aborted;
            return { name: s.name, cat: s.cat, url: (s.uri_pretty || s.uri_check).split("{account}").join(u), status: "error", http: 0, ms: 0, note: "skipped (time budget)" };
          }
          return checkSite(s, u, ctrl.signal, timeoutMs);
        })) {
          if (ctrl.signal.aborted) break;
          checked++;
          if (r.status === "found") found++;
          send("result", r);
        }
      } finally {
        clearInterval(hb);
        send("done", { checked, found, ms: Date.now() - t0, truncated });
        closed = true;
        try { controller.close(); } catch { /* already closed */ }
      }
    },
    cancel() {
      ctrl.abort();
    },
  });

  return new Response(stream, {
    headers: {
      ...PRIVATE_HEADERS,
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "private, no-store, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
