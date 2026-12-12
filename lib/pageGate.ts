import { headers } from "next/headers";
import type { Metadata } from "next";
import { clientIp, PASS_COOKIE, readCookie, takeToken, verifyPass } from "./guard";

export type PageGate = { ok: true } | { ok: false; reason: "human"; siteKey: string } | { ok: false; reason: "limited"; retryAfterSec: number };

/** Gate for SSR result pages: optional Turnstile pass + per-IP token bucket. */
export async function pageGate(cost: number): Promise<PageGate> {
  const h = await headers();
  const ip = clientIp(h);
  if (!verifyPass(readCookie(h, PASS_COOKIE), ip)) {
    return { ok: false, reason: "human", siteKey: process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || "" };
  }
  const r = takeToken(ip, cost);
  if (!r.ok) return { ok: false, reason: "limited", retryAfterSec: r.retryAfterSec };
  return { ok: true };
}

export const PRIVATE_METADATA: Metadata = {
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
  referrer: "no-referrer",
};
