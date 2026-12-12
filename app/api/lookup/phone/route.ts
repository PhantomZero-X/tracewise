import { COST, gate, json } from "@/lib/guard";
import { phoneReport } from "@/lib/phone";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** GET /api/lookup/phone?p=<number>&cc=<ISO country>  JSON report. Offline parsing; nothing stored. */
export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const p = (sp.get("p") || "").trim();
  if (!p || p.length > 32) return json({ error: "invalid_phone" }, 400);
  const blocked = gate(req, COST.phone);
  if (blocked) return blocked;
  return json(phoneReport(p, sp.get("cc")?.toUpperCase() || undefined));
}
