import { createHmac, timingSafeEqual } from "node:crypto";
import { turnstileEnabled } from "./site";

/* ------------------------------------------------------------------ */
/* Client IP                                                           */
/* ------------------------------------------------------------------ */

export function clientIp(h: Headers): string {
  if (process.env.TRUST_PROXY !== "0") {
    const cf = h.get("cf-connecting-ip");
    if (cf) return cf.trim();
    const xr = h.get("x-real-ip");
    if (xr) return xr.trim();
    const xff = h.get("x-forwarded-for");
    if (xff) return xff.split(",")[0]!.trim();
  }
  return "local";
}

/* ------------------------------------------------------------------ */
/* In-memory token bucket (per instance; nothing persisted)            */
/* ------------------------------------------------------------------ */

type Bucket = { tokens: number; ts: number };
const g = globalThis as unknown as { __twBuckets?: Map<string, Bucket> };
const buckets = (g.__twBuckets ??= new Map<string, Bucket>());

const CAPACITY = () => Number(process.env.RATE_LIMIT_CAPACITY || 30);
const REFILL_PER_MS = () => Number(process.env.RATE_LIMIT_REFILL_PER_MIN || 6) / 60_000;

export const COST = { username: 5, email: 2, phone: 1, enrich: 1 } as const;

export type RateResult = { ok: boolean; remaining: number; retryAfterSec: number };

export function takeToken(ip: string, cost: number): RateResult {
  const now = Date.now();
  const cap = CAPACITY();
  const b = buckets.get(ip) ?? { tokens: cap, ts: now };
  b.tokens = Math.min(cap, b.tokens + (now - b.ts) * REFILL_PER_MS());
  b.ts = now;
  if (b.tokens < cost) {
    buckets.set(ip, b);
    const retry = Math.ceil((cost - b.tokens) / REFILL_PER_MS() / 1000);
    return { ok: false, remaining: Math.floor(b.tokens), retryAfterSec: retry };
  }
  b.tokens -= cost;
  buckets.set(ip, b);
  // opportunistic GC so the map cannot grow without bound
  if (buckets.size > 5000) {
    for (const [k, v] of buckets) if (now - v.ts > 30 * 60_000) buckets.delete(k);
  }
  return { ok: true, remaining: Math.floor(b.tokens), retryAfterSec: 0 };
}

/* ------------------------------------------------------------------ */
/* Optional Cloudflare Turnstile + signed pass cookie                  */
/* ------------------------------------------------------------------ */

export const PASS_COOKIE = "tw_pass";
const PASS_TTL_MS = 30 * 60_000;

function secret() {
  return process.env.SESSION_SECRET || process.env.TURNSTILE_SECRET_KEY || "dev-only";
}

export function signPass(ip: string): string {
  const exp = Date.now() + PASS_TTL_MS;
  const sig = createHmac("sha256", secret()).update(`${exp}.${ip}`).digest("base64url");
  return `${exp}.${sig}`;
}

export function verifyPass(value: string | undefined, ip: string): boolean {
  if (!turnstileEnabled()) return true;
  if (!value) return false;
  const [expStr, sig] = value.split(".");
  const exp = Number(expStr);
  if (!exp || !sig || exp < Date.now()) return false;
  const want = createHmac("sha256", secret()).update(`${exp}.${ip}`).digest();
  const got = Buffer.from(sig, "base64url");
  return got.length === want.length && timingSafeEqual(got, want);
}

export async function verifyTurnstile(token: string, ip: string): Promise<boolean> {
  const body = new URLSearchParams({ secret: process.env.TURNSTILE_SECRET_KEY || "", response: token });
  if (ip !== "local") body.set("remoteip", ip);
  try {
    const r = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body,
      signal: AbortSignal.timeout(8000),
    });
    const j = (await r.json()) as { success?: boolean };
    return Boolean(j.success);
  } catch {
    return false;
  }
}

export function readCookie(h: Headers, name: string): string | undefined {
  const raw = h.get("cookie");
  if (!raw) return undefined;
  for (const part of raw.split(";")) {
    const [k, ...v] = part.trim().split("=");
    if (k === name) return decodeURIComponent(v.join("="));
  }
  return undefined;
}

/* ------------------------------------------------------------------ */
/* Response helpers                                                    */
/* ------------------------------------------------------------------ */

export const PRIVATE_HEADERS: Record<string, string> = {
  "Cache-Control": "private, no-store, max-age=0",
  "X-Robots-Tag": "noindex, nofollow, noarchive",
  "Referrer-Policy": "no-referrer",
};

export function json(data: unknown, status = 200, extra: Record<string, string> = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", ...PRIVATE_HEADERS, ...extra },
  });
}

/** Shared gate for API routes: human check (optional) + rate limit. Returns a Response when blocked. */
export function gate(req: Request, cost: number): Response | null {
  const ip = clientIp(req.headers);
  if (!verifyPass(readCookie(req.headers, PASS_COOKIE), ip)) {
    return json({ error: "human_check_required" }, 403);
  }
  const r = takeToken(ip, cost);
  if (!r.ok) {
    return json({ error: "rate_limited", retryAfterSec: r.retryAfterSec }, 429, {
      "Retry-After": String(r.retryAfterSec),
    });
  }
  return null;
}
