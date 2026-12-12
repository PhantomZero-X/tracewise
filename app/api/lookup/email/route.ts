import { COST, gate, json } from "@/lib/guard";
import { emailReport } from "@/lib/email";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

/** GET /api/lookup/email?e=<address>  JSON report. Not logged, not stored. */
export async function GET(req: Request) {
  const e = (new URL(req.url).searchParams.get("e") || "").trim();
  if (!e || e.length > 254) return json({ error: "invalid_email" }, 400);
  const blocked = gate(req, COST.email);
  if (blocked) return blocked;
  return json(await emailReport(e));
}
