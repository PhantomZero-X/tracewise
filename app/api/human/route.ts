import { clientIp, json, PASS_COOKIE, signPass, verifyTurnstile } from "@/lib/guard";
import { turnstileEnabled } from "@/lib/site";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** POST /api/human {token}  verifies Cloudflare Turnstile and sets a 30-minute signed pass cookie. */
export async function POST(req: Request) {
  if (!turnstileEnabled()) return json({ ok: true, disabled: true });
  const ip = clientIp(req.headers);
  let token = "";
  try {
    token = String(((await req.json()) as { token?: string }).token || "");
  } catch {
    /* empty */
  }
  if (!token || !(await verifyTurnstile(token, ip))) return json({ ok: false }, 403);
  const secure = new URL(req.url).protocol === "https:" ? "; Secure" : "";
  return json({ ok: true }, 200, {
    "Set-Cookie": `${PASS_COOKIE}=${encodeURIComponent(signPass(ip))}; Path=/; HttpOnly; SameSite=Lax; Max-Age=1800${secure}`,
  });
}
